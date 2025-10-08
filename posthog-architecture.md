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
        V0SDK[V0 SDK]

        API -->|LLM Events| LLMTracking
        LLMTracking -->|Track| PHServer
        API -->|Generate Code| V0SDK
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

    API->>API: Call V0 SDK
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

## Event Taxonomy

### Client-Side Events (12+ UI Events)

| Event Name | Trigger | Location | Properties |
|------------|---------|----------|------------|
| `app-build-submitted` | User submits build command | `page.tsx:186` | message, sessionId |
| `window-spawned-manually` | User runs spawn command | `page.tsx:188` | - |
| `prompt_submitted` | Enter key or submit click | `prompt-input.tsx` | prompt, modelId |
| `model_selected` | Model dropdown change | `prompt-input.tsx` | modelId |
| `window_created` | New window opens | `window-manager.tsx` | windowId, type |
| `window_split` | Split pane action | `window-manager.tsx` | direction, windowId |
| `window_maximized_by_double_click` | Header double-click | `terminal-window.tsx` | windowId |
| `window_control_clicked` | Min/max/close button | `terminal-window.tsx` | action, windowId |
| `action-clicked` | Action button click | `actions.tsx` | action |
| `suggestion_clicked` | Suggestion selected | `suggestion.tsx` | suggestionText |
| `code_viewer_mode_changed` | Toggle syntax/raw | `code-viewer.tsx` | mode |
| `code_viewer_file_closed` | Close file tab | `code-viewer.tsx` | fileName |
| `web_preview_url_submitted` | Navigate to URL | `web-preview.tsx` | url |
| `web_preview_console_toggled` | Open/close console | `web-preview.tsx` | isOpen |
| `conversation_scrolled_to_bottom` | Scroll button click | `conversation.tsx` | - |
| `demo_fallback_*` | Demo page interactions | `demo/fallback/page.tsx` | action |

### Server-Side LLM Events

#### 1. `$ai_generation` - LLM API Calls
**Location**: `route.ts:189-248`

```typescript
{
  // Standard PostHog LLM Properties
  $ai_trace_id: string,           // Links to trace
  $ai_span_id: string,            // Unique span ID
  $ai_span_name: string,          // 'v0_create_chat' | 'v0_send_message'
  $ai_model: 'v0-1.5-lg',
  $ai_provider: 'v0',
  $ai_input_tokens: number,       // Estimated
  $ai_output_tokens: number,      // Estimated
  $ai_latency: number,            // Seconds (converted from ms)
  $ai_total_cost_usd: number,     // Calculated
  $ai_input_cost_usd: number,
  $ai_output_cost_usd: number,
  $ai_http_status: 200,
  $ai_base_url: 'https://api.v0.dev',

  // Conversation Context
  $ai_input: Array<{role, content}>, // Full chat history
  $ai_output_choices: Array<{       // Generated output
    message: {
      role: 'assistant',
      content: string,
      files: Array<{name, content}>
    },
    finish_reason: 'stop'
  }>,

  // Custom Metadata
  chat_id: string,
  prompt_length: number,                    // Token count
  prompt_length_bucket: string,             // '0-100' | '101-500' | etc
  files_generated: number,
  has_demo_url: boolean,
  is_continuation: boolean,
  $session_id: string                       // Links to frontend session
}
```

#### 2. `$ai_span` - API Call Spans
**Location**: `route.ts:161-186`

```typescript
{
  $ai_trace_id: string,
  $ai_span_id: string,
  $ai_span_name: 'v0.chats.create' | 'v0.chats.sendMessage',
  $ai_latency: number,
  $ai_is_error: false,

  // Input/Output States
  inputState: {
    message: string,
    chatId: string | null,
    modelId: 'v0-1.5-lg'
  },
  outputState: {
    chatId: string,
    demoUrl: string,
    filesCount: number
  },

  // Metadata
  chat_id: string,
  has_demo: boolean,
  files_count: number,
  retry_count: number,
  timeout_occurred: boolean,
  $session_id: string
}
```

#### 3. `$ai_trace` - Request Traces
**Location**: `route.ts:252-274`

```typescript
{
  $ai_trace_id: string,
  $ai_span_name: 'chat_creation' | 'chat_continuation' | 'chat_error',
  $ai_latency: number,
  $ai_is_error: boolean,

  inputState: {
    message: string,
    chatId: string | null
  },
  outputState: {
    chatId: string,
    demoUrl: string,
    filesCount: number,
    success: boolean
  },

  // Metadata
  chat_id: string,
  operation: 'create_chat' | 'send_message',
  total_cost_usd: number,
  $session_id: string
}
```

#### 4. `ai_error_occurred` - Enhanced Error Tracking
**Location**: `route.ts:271-289`, `llm-tracking.ts:271-289`

```typescript
{
  $ai_trace_id: string,
  error_type: 'billing' | 'rate_limit' | 'timeout' | 'network' | 'authentication' | 'validation' | 'api_error',
  error_message: string,
  error_stack: string,
  status_code: number,
  user_facing_message: string,
  is_retryable: boolean,
  is_critical: boolean,

  // Context
  latencyMs: number,
  fallbackUsed: boolean,
  errorClass: string,
  $session_id: string
}
```

## Technical Implementation Details

### 1. Client-Side Setup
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
    maskTextSelector: '[data-private]'
  },

  enable_recording_console_log: true  // Capture console for debugging
})
```

### 2. Server-Side Setup
**File**: `posthog-server.ts:6-18`

```typescript
const posthogClient = new PostHog(POSTHOG_KEY, {
  host: 'https://us.i.posthog.com',
  flushAt: 1,          // Immediate send for real-time tracking
  flushInterval: 0
})
```

### 3. Proxy Configuration
**File**: `next.config.ts:5-16`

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

**Benefits**:
- Prevents ad-blocker interference
- First-party cookie domain
- Better data collection reliability
- CORS handling

### 4. Session Linking
**Frontend** (`posthog-client.ts:7-10`):
```typescript
export function getSessionId(): string | null {
  return posthog.get_session_id();
}
```

**Backend** (`route.ts:79`):
```typescript
sessionId = body.sessionId;  // Received from frontend
// ...
metadata: {
  $session_id: sessionId  // Links backend events to session replay
}
```

### 5. Cost Tracking Implementation

**Token Estimation** (`llm-tracking.ts:14-16`):
```typescript
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);  // ~4 chars per token
}
```

**Cost Calculation** (`llm-tracking.ts:42-51`):
```typescript
// V0 pricing: $1.50 per million input, $7.50 per million output
const V0_PRICING = {
  'v0-1.5-lg': {
    inputCostPer1kTokens: 0.0015,   // $1.50 per million = $0.0015 per 1k
    outputCostPer1kTokens: 0.0075   // $7.50 per million = $0.0075 per 1k
  }
};

function calculateV0Cost(inputTokens, outputTokens, model) {
  const inputCost = (inputTokens / 1000) * pricing.inputCostPer1kTokens;
  const outputCost = (outputTokens / 1000) * pricing.outputCostPer1kTokens;
  return inputCost + outputCost;
}
```

**Prompt Length Bucketing** (`llm-tracking.ts:20-27`):
```typescript
function getPromptLengthBucket(tokens: number): string {
  if (tokens <= 100) return '0-100';
  if (tokens <= 500) return '101-500';
  if (tokens <= 1000) return '501-1000';
  if (tokens <= 2000) return '1001-2000';
  if (tokens <= 5000) return '2001-5000';
  return '5000+';
}
```

### 6. Error Categorization

**File**: `llm-tracking.ts:292-310`

```typescript
function categorizeError(error: Error, statusCode: number): string {
  const message = error.message.toLowerCase();

  if (message.includes('payment_required') || statusCode === 402)
    return 'billing';
  else if (message.includes('rate limit') || statusCode === 429)
    return 'rate_limit';
  else if (message.includes('timeout') || statusCode === 504)
    return 'timeout';
  else if (message.includes('network') || statusCode === 503)
    return 'network';
  else if (message.includes('api key') || statusCode === 401)
    return 'authentication';
  else if (statusCode === 400)
    return 'validation';
  else
    return 'api_error';
}
```

### 7. Retry Logic with Exponential Backoff

**File**: `route.ts:32-62`

```typescript
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 2,
  baseDelay: number = 1000
): Promise<T> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      // Don't retry on certain errors
      if (error.message.includes('400') ||
          error.message.includes('401') ||
          error.message.includes('payment_required')) {
        break; // Don't retry billing or auth errors
      }

      if (attempt === maxRetries) break;

      // Exponential backoff with jitter
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}
```

### 8. Distinct ID Resolution

**File**: `llm-tracking.ts:172-209`

Priority order:
1. **User ID** from authentication/session
2. **Auth Header** extraction (`user_<id>` pattern)
3. **PostHog Cookie** (`ph_distinct_id`)
4. **Custom Session Header** (`x-session-id`)
5. **Fallback**: Hash of IP address

```typescript
function getDistinctId(request: Request, userId?: string): string {
  if (userId) return userId;

  // Extract from authorization header
  const authHeader = request.headers.get('authorization');
  if (authHeader) {
    const match = authHeader.match(/user[_-]([a-zA-Z0-9]+)/i);
    if (match) return match[1];
  }

  // Extract from PostHog cookie
  const cookieHeader = request.headers.get('cookie');
  if (cookieHeader) {
    const match = cookieHeader.match(/ph_distinct_id=([^;]+)/);
    if (match) return decodeURIComponent(match[1]);
  }

  // Fallback to IP-based anonymous ID
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'anonymous';
  return `anon_${Buffer.from(ip).toString('base64').slice(0, 16)}`;
}
```

## Key Analytics Capabilities

### 1. LLM Observability
- ✅ Full trace/span hierarchy
- ✅ Cost tracking per request
- ✅ Token usage monitoring
- ✅ Latency analysis
- ✅ Error rate by category
- ✅ Conversation context preservation

### 2. Session Replay Integration
- ✅ Link backend LLM events to frontend sessions
- ✅ See exact UI state during API calls
- ✅ Console log capture
- ✅ Error reproduction

### 3. User Journey Analysis
- ✅ UI interaction patterns
- ✅ Feature usage tracking
- ✅ Conversion funnels
- ✅ Prompt patterns

### 4. Cost Optimization Insights
- ✅ Cost by prompt length bucket
- ✅ Token efficiency tracking
- ✅ Model performance comparison
- ✅ Retry/timeout impact on costs

## PostHog Dashboards & Queries

### Suggested Insights

1. **LLM Cost Dashboard**
   - Total daily cost trend
   - Average cost per request
   - Cost by prompt length bucket
   - Top 10 most expensive requests

2. **LLM Performance**
   - Average latency by operation
   - P95/P99 latency
   - Timeout rate
   - Retry rate
   - Success rate

3. **Error Analysis**
   - Error rate by category
   - Most common error messages
   - Time to resolution
   - Fallback usage rate

4. **User Engagement**
   - DAU/WAU/MAU
   - Feature adoption (window splitting, code viewer, etc.)
   - Session duration
   - Prompts per session

5. **Conversion Funnel**
   - Landing → First prompt → Build submitted → Success
   - Drop-off analysis
   - Time between steps

## Tech Stack Summary

| Component | Technology | Version |
|-----------|-----------|---------|
| Frontend Framework | Next.js | 15.5.2 |
| Build Tool | Turbopack | Built-in |
| Client Analytics | posthog-js | 1.269.1 |
| Server Analytics | posthog-node | 5.9.2 |
| LLM Provider | V0 SDK | 0.10.0 |
| Language | TypeScript | 5.x |
| PostHog Instance | US Cloud | Project 118156 |

## Files Overview

```
src/
├── lib/
│   ├── posthog-server.ts       # Server-side PostHog singleton
│   ├── posthog-client.ts       # Client helper functions
│   └── llm-tracking.ts         # LLM tracking utilities (311 lines)
├── app/
│   ├── api/chat/route.ts       # Main API with full instrumentation
│   └── page.tsx                # Main UI with event tracking
├── components/
│   ├── terminal-window.tsx     # Window interaction events
│   ├── window-manager.tsx      # Window lifecycle events
│   ├── prompt-input.tsx        # Input & model selection events
│   ├── conversation.tsx        # Conversation events
│   ├── actions.tsx             # Action button events
│   ├── suggestion.tsx          # Suggestion click events
│   ├── code-viewer.tsx         # Code viewer events
│   └── web-preview.tsx         # Preview navigation events
├── instrumentation-client.ts   # PostHog client initialization
├── next.config.ts              # Proxy configuration
└── event-tracking-report.md    # Event documentation

Total: ~15 files instrumented with PostHog
```

## Interview Talking Points

### 1. **Why PostHog?**
- Unified platform: Product analytics + Session replay + LLM observability
- Self-serve insights without complex integrations
- Privacy-first (can self-host if needed)
- Purpose-built LLM analytics features

### 2. **Implementation Decisions**

**Proxy Setup**:
- Prevents ad-blocker interference (15-40% data loss otherwise)
- First-party cookies for better tracking
- Simple Next.js configuration

**Dual-SDK Approach**:
- Client (`posthog-js`): UI events, session replay
- Server (`posthog-node`): LLM analytics, sensitive data
- Linked via `$session_id` for unified view

**Custom Event Schema**:
- Following PostHog LLM conventions (`$ai_*` properties)
- Extended with domain-specific metadata
- Bucketed properties for easier querying

### 3. **Technical Challenges Solved**

**Challenge**: Link backend LLM calls to frontend user sessions
**Solution**: Pass `sessionId` from client to server, include in all events

**Challenge**: Estimate costs for proprietary V0 model
**Solution**: Token estimation heuristic + configurable pricing table

**Challenge**: Categorize errors for actionable insights
**Solution**: Pattern matching + status code analysis with retry logic

**Challenge**: Preserve full conversation context
**Solution**: Include entire message history in `$ai_input` property

### 4. **Results & Impact**
- Full visibility into LLM usage patterns
- Cost attribution per user/session
- Error debugging with session replay
- Data-driven optimization (e.g., prompt length impact on cost)
- Timeout detection led to retry implementation

### 5. **Future Enhancements**
- [ ] A/B test different system prompts
- [ ] Feature flags for model selection
- [ ] Cohort analysis (power users vs casual)
- [ ] Feedback loop (capture user ratings)
- [ ] Token usage alerts/budgets
