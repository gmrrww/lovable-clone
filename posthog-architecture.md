# PostHog Instrumentation Architecture

## Overview Diagram

```mermaid
graph TB
    subgraph "Client-Side (Browser)"
        UI[React UI Components]
        PHClient[posthog-js Client]
        SessionReplay[Session Replay]

        UI -->|User Interactions| PHClient
        PHClient -->|Records| SessionReplay
    end

    subgraph "Next.js Middleware Layer"
        Proxy["/ingest Proxy<br/>next.config.ts"]

        PHClient -->|Events via Proxy| Proxy
    end

    subgraph "Server-Side (Node.js)"
        API["/api/chat<br/>Route Handler"]
        PHServer[posthog-node Client]
        LLMTracking[LLM Tracking Library]

        API -->|LLM Events| LLMTracking
        LLMTracking -->|Track| PHServer
    end

    subgraph "PostHog Cloud"
        Ingestion[US Ingestion<br/>us.i.posthog.com]
        Analytics[Analytics Engine]
        LLMObs[LLM Observability]
        Replays[Session Replays]

        Proxy -->|HTTPS| Ingestion
        PHServer -->|Direct| Ingestion
        Ingestion --> Analytics
        Ingestion --> LLMObs
        Ingestion --> Replays
    end

    style PHClient fill:#f9f,stroke:#333,stroke-width:2px
    style PHServer fill:#9ff,stroke:#333,stroke-width:2px
    style LLMTracking fill:#ff9,stroke:#333,stroke-width:2px
    style Replays fill:#9f9,stroke:#333,stroke-width:2px
```

## Data Flow Architecture

```mermaid
sequenceDiagram
    participant User
    participant UI as React UI
    participant Client as posthog-js
    participant Proxy as Next.js Proxy
    participant API as /api/chat
    participant LLM as LLM Tracking
    participant Server as posthog-node
    participant PostHog as PostHog Cloud

    User->>UI: Click Button
    UI->>Client: capture('button_clicked')
    Client->>Proxy: Event + Session ID
    Proxy->>PostHog: Forward Event

    User->>UI: Submit Prompt
    UI->>API: POST /api/chat

    Note over API,LLM: Generate Trace & Span IDs
    API->>API: generateTraceId()
    API->>API: getDistinctId(request)

    API->>LLM: Track Span Start
    LLM->>Server: $ai_span event
    Server->>PostHog: LLM Event

    API->>API: Call LLM API
    Note over API: Measure latency<br/>Estimate tokens<br/>Calculate cost

    API->>LLM: Track Generation
    LLM->>Server: $ai_generation event
    Server->>PostHog: Cost & Token Data

    API->>LLM: Track Trace
    LLM->>Server: $ai_trace event
    Server->>PostHog: Complete Trace

    API->>UI: Return Response
    UI->>Client: capture('generation_complete')
    Client->>PostHog: Success Event
```

---

## PostHog Implementation

### Overview
- **Client SDK**: posthog-js v1.269.1 for UI events and session replay
- **Server SDK**: posthog-node v5.9.2 for LLM analytics
- **Project**: PostHog US Cloud, Project ID 118156
- **Events**: 16+ client-side events, 4 server-side LLM event types
- **Key Feature**: Session linking between frontend and backend events

### 1. Client-Side Setup (posthog-js)

**File**: `instrumentation-client.ts`

```typescript
posthog.init(POSTHOG_KEY, {
  api_host: "/ingest",              // Proxied through Next.js
  ui_host: "https://us.posthog.com",
  defaults: '2025-05-24',           // Feature defaults version
  capture_exceptions: true,
  debug: NODE_ENV === "development",

  session_recording: {
    recordCrossOriginIframes: true,
    maskAllInputs: false,
    maskTextSelector: '[data-private]'  // Mask elements with data-private attribute
  },

  enable_recording_console_log: true  // Capture console for debugging
})
```

**Key Features**:
- Session replay captures UI interactions, console logs
- Automatic session ID generation for linking
- Privacy controls via `maskTextSelector`

### 2. Server-Side Setup (posthog-node)

**File**: `posthog-server.ts`

```typescript
const posthogClient = new PostHog(POSTHOG_KEY, {
  host: 'https://us.i.posthog.com',
  flushAt: 1,          // Immediate send for real-time tracking
  flushInterval: 0
})
```

**Key Features**:
- Singleton pattern to avoid multiple instances
- Real-time event delivery with `flushAt: 1`
- Direct connection to PostHog ingestion endpoint

### 3. Proxy Configuration

**File**: `next.config.ts`

```typescript
async rewrites() {
  return [
    {
      source: "/ingest/static/:path*",
      destination: "https://us-assets.i.posthog.com/static/:path*"
    },
    {
      source: "/ingest/:path*",
      destination: "https://us.i.posthog.com/:path*"
    }
  ]
}
```

**Why Critical**:
- Prevents ad-blocker interference (15-40% data loss without proxy)
- First-party cookies for better tracking reliability
- CORS handling
- Recommended PostHog best practice for production

### 4. Session Linking

**Frontend** (`posthog-client.ts`):
```typescript
export function getSessionId(): string | null {
  return posthog.get_session_id();
}
```

**Backend** (`route.ts`):
```typescript
sessionId = body.sessionId;  // Received from frontend

// Include in all backend events
metadata: {
  $session_id: sessionId  // Links backend events to session replay
}
```

**Why Powerful**:
- Click any backend LLM event in PostHog → watch session replay
- See exact UI state during API calls
- Unified debugging experience across frontend and backend

### 5. PostHog LLM Events

Using PostHog's LLM Observability conventions:

**`$ai_generation`** - LLM API calls with cost/token tracking
- Standard properties: `$ai_model`, `$ai_provider`, `$ai_input_tokens`, `$ai_output_tokens`, `$ai_total_cost_usd`
- Custom metadata: `prompt_length_bucket`, `files_generated`, `$session_id`

**`$ai_span`** - Individual operations within request
- Properties: `$ai_span_id`, `$ai_span_name`, `$ai_latency`
- Useful for debugging bottlenecks

**`$ai_trace`** - High-level request summary
- Properties: `$ai_trace_id`, `$ai_latency`, `$ai_is_error`
- Links multiple spans together

**`ai_error_occurred`** - Custom error events
- Categorized: billing, timeout, rate_limit, network, etc.
- Properties: `error_type`, `is_retryable`, `is_critical`

---

## Why PostHog?

### Unified Platform
- **Product Analytics** + **Session Replay** + **LLM Observability** in one tool
- No need for Mixpanel + LogRocket + custom LLM tracking
- Unified view of user behavior and LLM performance

### LLM Analytics Built-In
- Native `$ai_*` event conventions
- Purpose-built dashboards for cost, latency, errors
- Automatic aggregation of LLM metrics

### Privacy & Compliance
- Open-source (can self-host)
- GDPR-compliant by default
- Configurable data masking and retention

### Developer Experience
- Self-serve (no sales calls)
- Generous free tier (1M events/month)
- Excellent documentation and community

---

## Key Implementation Decisions

### Dual-SDK Approach
- **posthog-js**: UI events, session replay, auto-capture
- **posthog-node**: Server-side LLM tracking, sensitive data
- Linked via `$session_id` for unified debugging

### Proxy Setup
- Critical for production reliability
- Bypasses ad-blockers that block `posthog.com`
- Simple Next.js configuration

### Following PostHog Conventions
- Used `$ai_*` properties for LLM events
- Integrates with PostHog's LLM Observability dashboards out-of-the-box
- No custom schema needed

### Session Linking
- Pass session ID from client to server
- Include `$session_id` in all backend events
- PostHog automatically links events for replay correlation

---

## Results & Capabilities

### What We Can Track
- **UI Interactions**: 16+ custom events (prompts, window actions, code viewer, etc.)
- **LLM Performance**: Latency, token usage, cost per request
- **Error Monitoring**: Categorized errors with context
- **User Journeys**: Session replay + event stream = full visibility

### What PostHog Enables
- **Cost Analysis**: Track LLM spend per user, per day, by prompt length
- **Performance Monitoring**: P95/P99 latency, timeout rates
- **Error Debugging**: Watch session replay when error occurred
- **User Insights**: Feature adoption, conversion funnels, engagement patterns

### Real-Time Dashboards
- LLM cost trends
- Error rates by category
- User engagement metrics
- Session replay highlights
