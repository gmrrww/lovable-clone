import { getPostHogClient } from './posthog-server';
import { randomUUID } from 'crypto';

// Generate unique IDs for traces and spans
export function generateTraceId(): string {
  return `trace_${randomUUID()}`;
}

export function generateSpanId(): string {
  return `span_${randomUUID()}`;
}

// Estimate token count from text (rough approximation: ~4 chars per token)
export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

// Bucket prompt length for easier analysis in PostHog
export function getPromptLengthBucket(tokens: number): string {
  if (tokens <= 100) return '0-100';
  if (tokens <= 500) return '101-500';
  if (tokens <= 1000) return '501-1000';
  if (tokens <= 2000) return '1001-2000';
  if (tokens <= 5000) return '2001-5000';
  return '5000+';
}

// V0 pricing: $1.50 per million input tokens, $7.50 per million output tokens
const V0_PRICING = {
  'v0-1.5-lg': {
    inputCostPer1kTokens: 0.0015,   // $1.50 per million = $0.0015 per 1k
    outputCostPer1kTokens: 0.0075,  // $7.50 per million = $0.0075 per 1k
  },
  'v0-1.5': {
    inputCostPer1kTokens: 0.0015,   // Same pricing for both models
    outputCostPer1kTokens: 0.0075,
  },
};

export function calculateV0Cost(
  inputTokens: number,
  outputTokens: number,
  model: string = 'v0-1.5-lg'
): number {
  const pricing = V0_PRICING[model as keyof typeof V0_PRICING] || V0_PRICING['v0-1.5-lg'];
  const inputCost = (inputTokens / 1000) * pricing.inputCostPer1kTokens;
  const outputCost = (outputTokens / 1000) * pricing.outputCostPer1kTokens;
  return inputCost + outputCost;
}

// Track AI generation event
export interface GenerationTrackingParams {
  distinctId: string;
  traceId: string;
  spanId: string;
  spanName?: string;
  parentId?: string;
  model: string;
  provider: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  totalCostUsd: number;
  isError: boolean;
  errorMessage?: string;
  httpStatus?: number;
  baseUrl?: string;
  requestUrl?: string;
  metadata?: Record<string, unknown>;
}

export function trackGeneration(params: GenerationTrackingParams) {
  const posthog = getPostHogClient();

  posthog.capture({
    distinctId: params.distinctId,
    event: '$ai_generation',
    properties: {
      $ai_trace_id: params.traceId,
      $ai_span_id: params.spanId,
      ...(params.spanName && { $ai_span_name: params.spanName }),
      ...(params.parentId && { $ai_parent_id: params.parentId }),
      $ai_model: params.model,
      $ai_provider: params.provider,
      $ai_input_tokens: params.inputTokens,
      $ai_output_tokens: params.outputTokens,
      $ai_latency: params.latencyMs / 1000, // Convert milliseconds to seconds per PostHog spec
      $ai_total_cost_usd: params.totalCostUsd,
      $ai_input_cost_usd: (params.inputTokens / 1000) * (V0_PRICING[params.model as keyof typeof V0_PRICING]?.inputCostPer1kTokens || 0.003),
      $ai_output_cost_usd: (params.outputTokens / 1000) * (V0_PRICING[params.model as keyof typeof V0_PRICING]?.outputCostPer1kTokens || 0.015),
      $ai_is_error: params.isError,
      ...(params.errorMessage && { $ai_error: params.errorMessage }),
      ...(params.httpStatus && { $ai_http_status: params.httpStatus }),
      ...(params.baseUrl && { $ai_base_url: params.baseUrl }),
      ...(params.requestUrl && { $ai_request_url: params.requestUrl }),
      ...params.metadata,
    },
  });
}

// Track AI span event
export interface SpanTrackingParams {
  distinctId: string;
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  spanName: string;
  inputState?: Record<string, unknown>;
  outputState?: Record<string, unknown>;
  latencyMs: number;
  isError: boolean;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
}

export function trackSpan(params: SpanTrackingParams) {
  const posthog = getPostHogClient();

  posthog.capture({
    distinctId: params.distinctId,
    event: '$ai_span',
    properties: {
      $ai_trace_id: params.traceId,
      $ai_span_id: params.spanId,
      ...(params.parentSpanId && { $ai_parent_span_id: params.parentSpanId }),
      $ai_span_name: params.spanName,
      ...(params.inputState !== undefined && { $ai_input_state: params.inputState }),
      ...(params.outputState !== undefined && { $ai_output_state: params.outputState }),
      $ai_latency: params.latencyMs / 1000, // Convert milliseconds to seconds per PostHog spec
      $ai_is_error: params.isError,
      ...(params.errorMessage && { $ai_error: params.errorMessage }),
      ...params.metadata,
    },
  });
}

// Track AI trace event
export interface TraceTrackingParams {
  distinctId: string;
  traceId: string;
  spanName?: string;
  inputState?: Record<string, unknown>;
  outputState?: Record<string, unknown>;
  latencyMs: number;
  isError: boolean;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
}

export function trackTrace(params: TraceTrackingParams) {
  const posthog = getPostHogClient();

  posthog.capture({
    distinctId: params.distinctId,
    event: '$ai_trace',
    properties: {
      $ai_trace_id: params.traceId,
      ...(params.spanName && { $ai_span_name: params.spanName }),
      ...(params.inputState !== undefined && { $ai_input_state: params.inputState }),
      ...(params.outputState !== undefined && { $ai_output_state: params.outputState }),
      $ai_latency: params.latencyMs / 1000, // Convert milliseconds to seconds per PostHog spec
      $ai_is_error: params.isError,
      ...(params.errorMessage && { $ai_error: params.errorMessage }),
      ...params.metadata,
    },
  });
}

// Helper to get or create a distinct ID from request headers
export function getDistinctId(request: Request, userId?: string): string {
  // Priority 1: Use provided user ID (from auth/session)
  if (userId) {
    return userId;
  }

  // Priority 2: Try to get from auth header (Bearer token, API key, etc.)
  const authHeader = request.headers.get('authorization');
  if (authHeader) {
    // Extract user ID from auth header if available
    // This is a placeholder - customize based on your auth implementation
    const match = authHeader.match(/user[_-]([a-zA-Z0-9]+)/i);
    if (match) {
      return match[1];
    }
  }

  // Priority 3: Try to get from PostHog cookie
  const cookieHeader = request.headers.get('cookie');
  if (cookieHeader) {
    const match = cookieHeader.match(/ph_distinct_id=([^;]+)/);
    if (match) {
      return decodeURIComponent(match[1]);
    }
  }

  // Priority 4: Try to get from custom session header
  const sessionId = request.headers.get('x-session-id');
  if (sessionId) {
    return `session_${sessionId}`;
  }

  // Fallback: Generate consistent anonymous ID from IP
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
             request.headers.get('x-real-ip') ||
             'anonymous';
  return `anon_${Buffer.from(ip).toString('base64').slice(0, 16)}`;
}

// Helper to identify and enrich user with person properties
export interface UserIdentifyParams {
  distinctId: string;
  email?: string;
  name?: string;
  plan?: string;
  signupDate?: string;
  customProperties?: Record<string, unknown>;
}

export function identifyUser(params: UserIdentifyParams) {
  const posthog = getPostHogClient();

  posthog.identify({
    distinctId: params.distinctId,
    properties: {
      ...(params.email && { email: params.email }),
      ...(params.name && { name: params.name }),
      ...(params.plan && { plan_tier: params.plan }),
      ...(params.signupDate && { signup_date: params.signupDate }),
      ...params.customProperties,
    },
  });
}

// Helper to set person properties (for enrichment)
export function setPersonProperties(
  distinctId: string,
  properties: Record<string, unknown>
) {
  const posthog = getPostHogClient();

  posthog.capture({
    distinctId,
    event: '$set',
    properties: {
      $set: properties,
    },
  });
}

// Enhanced error tracking with context
export interface ErrorTrackingParams {
  distinctId: string;
  traceId: string;
  errorType: string; // 'billing', 'timeout', 'rate_limit', 'network', 'api_error', 'unknown'
  errorMessage: string;
  statusCode: number;
  stack?: string;
  userMessage: string; // User-facing error message
  context?: {
    promptLength?: number;
    chatId?: string;
    retryAttempt?: number;
    latencyMs?: number;
    fallbackUsed?: boolean;
    [key: string]: unknown;
  };
}

export function trackError(params: ErrorTrackingParams) {
  const posthog = getPostHogClient();

  posthog.capture({
    distinctId: params.distinctId,
    event: 'ai_error_occurred',
    properties: {
      $ai_trace_id: params.traceId,
      error_type: params.errorType,
      error_message: params.errorMessage,
      error_stack: params.stack,
      status_code: params.statusCode,
      user_facing_message: params.userMessage,
      is_retryable: ['timeout', 'network', 'rate_limit'].includes(params.errorType),
      is_critical: ['billing', 'api_error'].includes(params.errorType),
      ...params.context,
    },
  });
}

// Categorize error type from error message
export function categorizeError(error: Error, statusCode: number): string {
  const message = error.message.toLowerCase();

  if (message.includes('payment_required') || message.includes('402') || statusCode === 402) {
    return 'billing';
  } else if (message.includes('rate limit') || statusCode === 429) {
    return 'rate_limit';
  } else if (message.includes('timed out') || message.includes('timeout') || statusCode === 504) {
    return 'timeout';
  } else if (message.includes('fetch failed') || message.includes('network') || statusCode === 503) {
    return 'network';
  } else if (message.includes('401') || message.includes('api key') || statusCode === 401) {
    return 'authentication';
  } else if (message.includes('400') || statusCode === 400) {
    return 'validation';
  } else {
    return 'api_error';
  }
}
