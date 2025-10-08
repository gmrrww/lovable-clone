# PostHog Interview - Presenter Notes (15-Minute Focus)

## Quick Reference Numbers (MEMORIZE)

### PostHog Implementation Stats
- **posthog-js v1.269.1** (client SDK)
- **posthog-node v5.9.2** (server SDK)
- **Project ID: 118156** (PostHog US Cloud)
- **16+** client-side events tracked
- **4** server-side LLM event types (`$ai_generation`, `$ai_span`, `$ai_trace`, `ai_error_occurred`)
- **flushAt: 1** - immediate event delivery (real-time)

### PostHog Features Used
- **Dual SDK Architecture** (posthog-js + posthog-node)
- **Session Replay** with console log capture
- **LLM Observability** using `$ai_*` conventions
- **Proxy Setup** via Next.js rewrites (`/ingest`)
- **Session Linking** using `$session_id` property

---

## OPENING (60 seconds)

### Key Message
"I implemented PostHog's dual-SDK architecture for full-stack observability—posthog-js for UI events and session replay, posthog-node for LLM analytics—with session linking for unified debugging."

### Opening Statement (Memorize)
> "I'd like to walk you through my PostHog implementation in a Next.js app. I'm using PostHog's dual-SDK approach: posthog-js on the client for UI events and session replay, and posthog-node on the server for LLM analytics. The key innovation is session linking—I pass the session ID from frontend to backend so I can click on any backend LLM event in PostHog and watch the exact user interaction in session replay. I also implemented PostHog's recommended proxy setup to bypass ad-blockers, and I'm following PostHog's LLM conventions for native dashboard support."

### What to Emphasize
- **PostHog's dual-SDK pattern** correctly implemented
- **Session linking** for unified debugging (frontend ↔ backend)
- **Proxy setup** following PostHog best practices
- **LLM Observability** using `$ai_*` event conventions

### Transition
"Let me show you the architecture, starting with PostHog's three-layer setup."

---

## SECTION 1: PostHog Architecture Overview

### Key Message
"PostHog uses a three-layer architecture: posthog-js client in browser, Next.js proxy to bypass ad-blockers, and posthog-node server for backend events—all sending to PostHog Cloud."

### Talking Points (Walk Through Diagram)

**1. Client Layer (posthog-js)**
- "React UI fires events to posthog-js SDK"
- "PostHog Session Replay captures interactions, console logs, UI state"
- "Auto-generates session ID for linking"

**2. Proxy Layer (CRITICAL)**
- "Events route through `/ingest` proxy in Next.js config"
- "This is PostHog's recommended pattern—prevents ad-blockers from blocking posthog.com"
- "Without proxy: lose 15-40% of users to ad-blockers"
- "Also provides first-party cookies for GDPR compliance"

**3. Server Layer (posthog-node)**
- "posthog-node SDK tracks backend LLM events"
- "Configured `flushAt: 1` for real-time delivery"
- "Uses PostHog's `$ai_*` event conventions"

**4. PostHog Cloud**
- "All events flow to PostHog US ingestion (us.i.posthog.com)"
- "PostHog processes into Analytics, LLM Observability, Session Replays"

### Deep Dive - PostHog-Specific

**Why Dual SDK?**
- posthog-js: Browser APIs (session replay, auto-capture, localStorage)
- posthog-node: Server-optimized (queueing, works in Node.js runtime)
- Both send to same PostHog project, unified by distinct ID

**Why Proxy?**
- PostHog docs recommend reverse proxy for production
- Ad-blockers target `posthog.com` domain specifically
- Proxy makes PostHog appear as first-party (your domain)
- PostHog ingestion API designed to work behind proxies

**Session Linking**
- PostHog's `posthog.get_session_id()` retrieves current session
- Pass to backend, include as `$session_id` property
- PostHog automatically correlates events with same session
- **Killer feature**: Click event → "Watch Recording" → see exact UI moment

### Potential Questions

**Q: Why use both PostHog SDKs?**
A: "PostHog designed them for different environments. posthog-js has browser-specific features like session replay that don't work in Node.js. posthog-node has server-optimized batching and queueing. PostHog expects full-stack apps to use both, linked by distinct ID."

**Q: What if PostHog proxy goes down?**
A: "It's a Next.js rewrite rule, so it's as reliable as the app itself. PostHog SDKs have built-in retry logic—if ingestion is temporarily down, events queue and retry. For redundancy, we could configure fallback to direct PostHog ingestion."

**Q: How does PostHog handle GDPR?**
A: "PostHog is GDPR-compliant with several controls: (1) `maskTextSelector` hides sensitive fields in session replay, (2) IP anonymization options, (3) self-hosting for full data control, (4) respects DNT headers, (5) provides opt-out APIs. We're using `maskTextSelector: '[data-private]'` for selective masking."

---

## SECTION 2: Data Flow Sequence

### Key Message
"Every user action flows: UI → posthog-js → Proxy → PostHog. Every LLM call generates 3 events: span, generation, trace—all linked by trace ID and session ID."

### Talking Points (Walk Through Sequence Diagram)

**User Clicks Button**
- UI captures click → posthog-js sends event through proxy
- Event includes PostHog auto-generated session ID

**User Submits Prompt (Main Flow)**
- Frontend POST to `/api/chat` with sessionId in body
- Backend generates trace ID and span ID (UUIDs)
- Backend extracts distinct ID (from PostHog cookie or fallback)

**LLM Call Instrumentation**
- **Before**: Send `$ai_span` event (operation started)
- **During**: Measure latency, estimate tokens, calculate cost
- **After**: Send `$ai_generation` with cost/token data
- **Finally**: Send `$ai_trace` for complete request summary

**Return to Frontend**
- API returns response
- UI captures success event
- Session replay shows entire interaction

### Deep Dive - Trace/Span

**What's the Difference?**
- **Trace** = complete user request (one LLM generation)
- **Span** = individual operation within trace (API call, DB query)
- **Generation** = LLM-specific data (tokens, cost, model)
- All linked via `$ai_trace_id` for PostHog correlation

**Why Three Event Types?**
- PostHog's LLM Observability expects this structure
- `$ai_span`: Granular timing (find bottlenecks)
- `$ai_generation`: Cost/token tracking (built-in dashboards)
- `$ai_trace`: High-level success/failure (SLO tracking)

---

## SECTION 3: PostHog Setup & Configuration

### 1. Client Setup (posthog-js)

**Key Config** (`instrumentation-client.ts`):
```typescript
posthog.init(POSTHOG_KEY, {
  api_host: "/ingest",              // Proxy (critical!)
  ui_host: "https://us.posthog.com",
  defaults: '2025-05-24',           // Lock feature defaults
  capture_exceptions: true,

  session_recording: {
    recordCrossOriginIframes: true,
    maskAllInputs: false,
    maskTextSelector: '[data-private]'
  },

  enable_recording_console_log: true
})
```

**Talking Points**:
- `api_host: "/ingest"` routes through proxy (ad-blocker bypass)
- Session replay configured to capture console logs
- Privacy via `maskTextSelector` for sensitive fields
- Debug mode enabled in development

### 2. Server Setup (posthog-node)

**Key Config** (`posthog-server.ts`):
```typescript
const posthogClient = new PostHog(POSTHOG_KEY, {
  host: 'https://us.i.posthog.com',
  flushAt: 1,          // Send immediately
  flushInterval: 0
})
```

**Talking Points**:
- Singleton pattern (one PostHog instance, reuse across requests)
- `flushAt: 1` sends events immediately (real-time tracking)
- Trade-off: more network requests vs. real-time visibility
- Important for serverless (container might shut down before batch flush)

### 3. Proxy Configuration (CRITICAL)

**File**: `next.config.ts`

```typescript
async rewrites() {
  return [
    { source: "/ingest/static/:path*",
      destination: "https://us-assets.i.posthog.com/static/:path*" },
    { source: "/ingest/:path*",
      destination: "https://us.i.posthog.com/:path*" }
  ]
}
```

**Why This Matters**:
- Ad-blockers block `posthog.com` → lose 15-40% of data
- Proxy makes PostHog appear as your domain → bypasses blockers
- Two rewrites: one for assets, one for API
- Simple Next.js config, huge impact

### 4. Session Linking

**Frontend**:
```typescript
export function getSessionId(): string | null {
  return posthog.get_session_id();
}
```

**Backend**:
```typescript
sessionId = body.sessionId;  // From frontend
metadata: {
  $session_id: sessionId     // Include in all events
}
```

**The Payoff**:
- PostHog links all events with same session ID
- Click LLM event → "Watch Recording" → see UI state
- Debugging: "User said it failed" → watch replay → see actual error

---

## SECTION 4: PostHog LLM Events

### Brief Overview

**`$ai_generation`** (Main Event)
- LLM API calls with cost/token tracking
- Properties: `$ai_model`, `$ai_provider`, `$ai_input_tokens`, `$ai_output_tokens`, `$ai_total_cost_usd`
- Custom: `prompt_length_bucket`, `$session_id`

**`$ai_span`** (Operations)
- Individual operations within request
- Properties: `$ai_span_id`, `$ai_span_name`, `$ai_latency`

**`$ai_trace`** (Summary)
- High-level request overview
- Properties: `$ai_trace_id`, `$ai_latency`, `$ai_is_error`

**`ai_error_occurred`** (Custom)
- Categorized errors (billing, timeout, rate_limit, etc.)
- Properties: `error_type`, `is_retryable`, `is_critical`

### Why Follow PostHog Conventions?
- PostHog has purpose-built LLM Observability dashboards
- Automatic cost tracking, token charts, latency analysis
- Works out of the box without custom queries
- Future-proof: PostHog adds LLM features, you benefit automatically

---

## SECTION 5: Why PostHog?

### Unified Platform
- Product Analytics + Session Replay + LLM Observability
- vs. Mixpanel + LogRocket + custom LLM tracking
- Unified view of user behavior and LLM performance

### LLM Analytics Built-In
- Native `$ai_*` event support
- Purpose-built dashboards (cost, latency, errors)
- Industry standard conventions

### Privacy & Compliance
- Open-source (can self-host)
- GDPR-compliant by default
- Configurable masking and retention

### Developer Experience
- Self-serve (no sales calls)
- Free tier: 1M events/month
- Excellent docs and community

### PostHog vs. Alternatives

**Mixpanel**: Great analytics, no session replay, no LLM features
**LogRocket**: Great replay, weak analytics, no LLM features
**Datadog**: Enterprise-grade, expensive, complex setup
**Custom (Prometheus + Grafana)**: Full control, weeks of work

**PostHog**: All-in-one, 1-day setup, LLM features built-in

---

## SECTION 6: Closing Strong

### Final Summary (30 seconds)
> "To recap: I implemented PostHog's dual-SDK architecture—posthog-js for client-side events and session replay, posthog-node for server-side LLM tracking. I'm tracking 16+ UI events and using PostHog's `$ai_*` conventions for LLM observability. Key features: session linking for unified debugging, proxy setup to bypass ad-blockers, real-time delivery with `flushAt: 1`, and structured error categorization for PostHog alerts. The result is full visibility using PostHog's unified platform—analytics, session replay, and LLM observability in one tool."

### If They Ask: "Why should we hire you?"
> "I deeply understand PostHog's architecture and best practices. This implementation shows I can use PostHog's dual-SDK pattern correctly, implement the recommended proxy setup, follow LLM event conventions for native dashboard support, and leverage session linking for unified debugging. I understand why these patterns matter—ad-blocker bypass, GDPR compliance, developer experience—and can help customers implement PostHog successfully."

### Questions for Them
1. "How does PostHog's product team prioritize new LLM observability features?"
2. "What's the most common mistake you see engineers make when implementing PostHog?"
3. "How do you handle customers sending 10M+ LLM events/day? Any scaling considerations?"
4. "What's PostHog's vision for LLM analytics in the next year?"
5. "How does PostHog balance being developer-focused vs. accessible to non-technical stakeholders?"

---

## COMMON PITFALLS TO AVOID

### Things NOT to Say

❌ "I just followed the PostHog docs"
→ Instead: "I implemented PostHog's recommended patterns and extended them for LLM observability"

❌ "I only used basic PostHog features"
→ Instead: "I leveraged PostHog's dual SDK, session linking, LLM conventions, and proxy setup"

❌ "I'm not sure why PostHog recommends X"
→ Instead: "PostHog recommends X because of Y benefit (e.g., proxy for ad-blocker bypass)"

❌ "PostHog was just one option, any tool would work"
→ Instead: "PostHog's unified platform (analytics + replay + LLM) was perfect for this use case"

### Things TO Emphasize

✅ **PostHog Best Practices**
- Dual SDK architecture (posthog-js + posthog-node)
- Proxy setup following PostHog docs
- `$ai_*` event conventions for LLM tracking
- Session linking using `$session_id`

✅ **PostHog Features You Leveraged**
- Session Replay with console logging
- LLM Observability dashboards (auto cost tracking)
- Real-time tracking (`flushAt: 1`)
- Event-based alerting

✅ **Why PostHog Over Alternatives**
- Unified platform (not 3 tools)
- Open-source and self-hostable
- Purpose-built LLM analytics
- Developer-friendly

✅ **PostHog Expertise**
- Understanding architecture (ingestion, processing, dashboards)
- Privacy controls (masking, DNT, self-hosting)
- SDK APIs and conventions

---

## DIFFICULT QUESTIONS & ANSWERS

### Q: "What if you didn't have PostHog—how would you build this?"

**Answer:**
"I'd use Prometheus for metrics, Loki for logs, Grafana for visualization. For session replay, LogRocket or custom rrweb solution. For LLM tracking, custom schema in time-series DB. Total setup: 2-3 weeks vs. PostHog's 1 day. Trade-off: full control vs. speed. PostHog's unified platform was the right choice for getting comprehensive observability quickly."

### Q: "How do you validate your PostHog implementation is correct?"

**Answer:**
"Three-layer validation: (1) PostHog debug mode in browser console shows events firing real-time, (2) PostHog Live Events UI confirms server events arrive with correct properties, (3) Manual verification—I computed cost for sample requests and verified against PostHog dashboards. For session linking, I clicked an LLM event and confirmed it opened the correct session replay."

### Q: "Why didn't you use OpenTelemetry for tracing?"

**Answer:**
"Great question. PostHog actually supports OpenTelemetry ingestion. I chose PostHog's native `$ai_*` conventions because: (1) They integrate directly with PostHog's LLM dashboards without config, (2) Simpler—no separate OTEL collector, (3) PostHog SDKs handle retry/batching automatically. For complex microservices, I'd use OTEL and export to PostHog. For this use case, PostHog's native approach was the right trade-off."

### Q: "How do you handle PII and sensitive data with PostHog?"

**Answer:**
"PostHog provides several privacy controls: (1) `maskTextSelector: '[data-private]'` masks sensitive fields in session replay, (2) Session IDs and distinct IDs are UUIDs, not PII, (3) PostHog respects DNT headers by default. For compliance, PostHog offers IP anonymization, self-hosting for full data control, and EU hosting options. PostHog is GDPR-compliant out of the box."

### Q: "What's your testing strategy for PostHog instrumentation?"

**Answer:**
"Multi-layer approach: (1) PostHog debug mode in development to see events as they fire, (2) PostHog Live Events UI to verify properties, (3) Unit tests using PostHog's TestClient for posthog-node, (4) Integration tests verifying events are sent, (5) Production monitoring—PostHog alerts for event volume drops indicate broken tracking."

---

## FINAL PRE-INTERVIEW CHECKLIST

### Technical Review
- [ ] Can explain PostHog's dual-SDK architecture
- [ ] Can explain why proxy is critical (ad-blocker bypass)
- [ ] Can explain session linking implementation
- [ ] Can explain PostHog's `$ai_*` event conventions
- [ ] Know all reference numbers (SDK versions, project ID, event counts)

### Strategic Review
- [ ] Can articulate why PostHog vs. alternatives
- [ ] Can explain PostHog's unified platform value
- [ ] Can discuss PostHog's privacy controls
- [ ] Can explain PostHog best practices followed

### Presentation
- [ ] Practiced opening statement (60 sec)
- [ ] Practiced final summary (30 sec)
- [ ] Ready for difficult questions
- [ ] Have posthog-architecture.md open for reference
- [ ] Have code open (instrumentation-client.ts, posthog-server.ts, next.config.ts)

---

## YOU GOT THIS! 🚀

**Remember**: You built a production-grade PostHog implementation following best practices. You understand PostHog's architecture, features, and value proposition. Show them you can both implement PostHog and help customers succeed with it.

**Key Strengths**:
- ✅ Dual-SDK architecture correctly implemented
- ✅ Proxy setup for production reliability
- ✅ Session linking for unified debugging
- ✅ LLM conventions for native dashboard support
- ✅ Real-time tracking with `flushAt: 1`

**Be Confident. Be PostHog-Focused. Be You.**
