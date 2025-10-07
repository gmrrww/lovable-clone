import { NextRequest, NextResponse } from 'next/server';
import { v0 } from 'v0-sdk';
import {
  generateTraceId,
  generateSpanId,
  estimateTokens,
  calculateV0Cost,
  trackGeneration,
  trackSpan,
  trackTrace,
  getDistinctId,
  trackError,
  categorizeError,
  getPromptLengthBucket,
} from '@/lib/llm-tracking';

// Configure the runtime for longer timeouts
export const runtime = 'nodejs';
export const maxDuration = 300; // 5 minutes

// Timeout wrapper for API calls
const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Request timed out after ${ms}ms`)), ms)
    )
  ]);
};

// Retry wrapper with exponential backoff
const withRetry = async <T>(
  fn: () => Promise<T>, 
  maxRetries: number = 2,
  baseDelay: number = 1000
): Promise<T> => {
  let lastError: Error = new Error('Unknown error');
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      if (attempt === maxRetries) break;
      
      // Don't retry on certain errors
      if (lastError.message.includes('400') ||
          lastError.message.includes('401') ||
          lastError.message.includes('payment_required') ||
          lastError.message.includes('402')) {
        break; // Don't retry billing or auth errors
      }
      
      // Exponential backoff with jitter
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
};

export async function POST(request: NextRequest) {
  // Generate trace and span IDs for tracking
  const traceId = generateTraceId();
  const requestStartTime = Date.now();
  const distinctId = getDistinctId(request);

  // Extract request body (available in both success and error paths)
  let message = '';
  let chatId: string | undefined;
  let sessionId: string | undefined;

  try {
    const body = await request.json();
    message = body.message;
    chatId = body.chatId;
    sessionId = body.sessionId;

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 },
      );
    }

    // Estimate input tokens
    const inputTokens = estimateTokens(message);
    const retryCount = 0;
    const timeoutOccurred = false;
    let chat;

    // Create span for the V0 API call
    const apiCallSpanId = generateSpanId();
    const apiCallStartTime = Date.now();

    if (chatId) {
      // Continue existing chat with timeout and retry
      chat = await withRetry(() =>
        withTimeout(
          v0.chats.sendMessage({
            chatId: chatId as string,
            message,
          }),
          280000 // 4 minutes 40 seconds timeout
        )
      );
    } else {
      // Create new chat with enhanced configuration, timeout and retry
      chat = await withRetry(() =>
        withTimeout(
          v0.chats.create({
            message,
            modelConfiguration: {
              modelId: 'v0-1.5-lg', // Use the largest model for best results
              imageGenerations: true,
              thinking: true, // Enable reasoning display
            },
            system: 'You are an expert frontend developer. Create modern, responsive, and accessible React components using Tailwind CSS. Focus on clean design, proper TypeScript typing, and best practices.',
          }),
          280000 // 4 minutes 40 seconds timeout
        )
      );
    }

    const apiCallLatency = Date.now() - apiCallStartTime;

    // Type assertion for v0 SDK response with proper typing
    const chatResponse = chat as {
      id: string;
      demo?: string;
      latestVersion?: {
        demoUrl?: string;
        files?: Array<{
          name: string;
          content: string;
          locked: boolean;
        }>;
      };
      messages?: Array<{
        id: string;
        content: string;
        role: 'user' | 'assistant';
        type: string;
      }>;
    };

    // Extract demo URL and files from latest version
    const demoUrl = chatResponse.latestVersion?.demoUrl || chatResponse.demo || '';
    const files = chatResponse.latestVersion?.files || [];

    // Estimate output tokens based on response
    const outputContent = files.map(f => f.content).join('\n');
    const outputTokens = estimateTokens(outputContent);

    // Calculate cost
    const totalCost = calculateV0Cost(inputTokens, outputTokens, 'v0-1.5-lg');

    // Track the API call span
    trackSpan({
      distinctId,
      traceId,
      spanId: apiCallSpanId,
      spanName: chatId ? 'v0.chats.sendMessage' : 'v0.chats.create',
      inputState: {
        message,
        chatId: chatId || null,
        modelId: 'v0-1.5-lg',
      },
      outputState: {
        chatId: chatResponse.id,
        demoUrl,
        filesCount: files.length,
      },
      latencyMs: apiCallLatency,
      isError: false,
      metadata: {
        chat_id: chatResponse.id,
        has_demo: !!demoUrl,
        files_count: files.length,
        retry_count: retryCount,
        timeout_occurred: timeoutOccurred,
        ...(sessionId && { $session_id: sessionId }),
      },
    });

    // Track the generation event
    trackGeneration({
      distinctId,
      traceId,
      spanId: apiCallSpanId,
      spanName: chatId ? 'v0_send_message' : 'v0_create_chat',
      model: 'v0-1.5-lg',
      provider: 'v0',
      inputTokens,
      outputTokens,
      latencyMs: apiCallLatency,
      totalCostUsd: totalCost,
      isError: false,
      httpStatus: 200,
      baseUrl: 'https://api.v0.dev',
      metadata: {
        // PostHog LLM Analytics standard properties
        // Include full conversation history for continued chats
        $ai_input: chatResponse.messages
          ? chatResponse.messages
              .filter((m) => m.role === 'user' || m.role === 'assistant')
              .map((m) => ({
                role: m.role,
                content: m.content,
              }))
          : [
              {
                role: 'user',
                content: message,
              },
            ],
        $ai_output_choices: [
          {
            message: {
              role: 'assistant',
              content: outputContent,
              files: files.map((f) => ({
                name: f.name,
                content: f.content,
              })),
            },
            finish_reason: 'stop',
          },
        ],
        // Additional metadata
        chat_id: chatResponse.id,

        // Standard PostHog LLM property names for cost analysis
        prompt_length: inputTokens,                        // Token count (correlates with cost)
        prompt_length_chars: message.length,               // Character count (for reference)
        prompt_length_bucket: getPromptLengthBucket(inputTokens), // Bucketed for easier analysis

        // Legacy property (kept for backwards compatibility)
        message_length: message.length,

        files_generated: files.length,
        has_demo_url: !!demoUrl,
        is_continuation: !!chatId,
        ...(sessionId && { $session_id: sessionId }),
      },
    });

    // Track the overall trace
    const totalLatency = Date.now() - requestStartTime;
    trackTrace({
      distinctId,
      traceId,
      spanName: chatId ? 'chat_continuation' : 'chat_creation',
      inputState: {
        message,
        chatId: chatId || null,
      },
      outputState: {
        chatId: chatResponse.id,
        demoUrl,
        filesCount: files.length,
        success: true,
      },
      latencyMs: totalLatency,
      isError: false,
      metadata: {
        chat_id: chatResponse.id,
        operation: chatId ? 'send_message' : 'create_chat',
        total_cost_usd: totalCost,
        ...(sessionId && { $session_id: sessionId }),
      },
    });

    return NextResponse.json({
      id: chatResponse.id,
      demo: demoUrl,
      files: files,
    });
  } catch (error) {
    console.error('V0 API Error:', error);

    // Provide more detailed error information with graceful fallbacks
    let errorMessage = 'Failed to process request';
    let statusCode = 500;
    let fallbackAvailable = false;

    if (error instanceof Error) {
      if (error.message.includes('payment_required') || error.message.includes('402')) {
        errorMessage = 'Service temporarily unavailable due to billing limits. Concept preview available.';
        statusCode = 402;
        fallbackAvailable = true;
      } else if (error.message.includes('API key')) {
        errorMessage = 'Service configuration error. Concept preview available.';
        statusCode = 401;
        fallbackAvailable = true;
      } else if (error.message.includes('rate limit')) {
        errorMessage = 'Service temporarily busy. Please try again in a few minutes.';
        statusCode = 429;
      } else if (error.message.includes('timed out')) {
        errorMessage = 'Request took too long to complete. Please try a simpler prompt or try again later.';
        statusCode = 504;
      } else if (error.message.includes('Headers Timeout') || error.message.includes('UND_ERR_HEADERS_TIMEOUT')) {
        errorMessage = 'Connection timed out while waiting for server response. Please try again.';
        statusCode = 504;
      } else if (error.message.includes('fetch failed')) {
        errorMessage = 'Network error occurred. Please check your connection and try again.';
        statusCode = 503;
      } else {
        errorMessage = `Service error: ${error.message}`;
        fallbackAvailable = true;
      }
    }

    const totalLatency = Date.now() - requestStartTime;
    const errorType = error instanceof Error ? categorizeError(error, statusCode) : 'unknown';

    // Enhanced error tracking with rich context
    if (error instanceof Error) {
      trackError({
        distinctId,
        traceId,
        errorType,
        errorMessage: error.message,
        statusCode,
        stack: error.stack,
        userMessage: errorMessage,
        context: {
          latencyMs: totalLatency,
          fallbackUsed: fallbackAvailable,
          errorClass: error.constructor.name,
          ...(sessionId && { $session_id: sessionId }),
        },
      });
    }

    // Track error trace
    trackTrace({
      distinctId,
      traceId,
      spanName: 'chat_error',
      inputState: {
        message: message || 'unknown',
        chatId: chatId || null,
      },
      outputState: {
        error: errorMessage,
        statusCode,
        fallbackAvailable,
      },
      latencyMs: totalLatency,
      isError: true,
      errorMessage,
      metadata: {
        error_type: errorType,
        status_code: statusCode,
        fallback_available: fallbackAvailable,
        ...(sessionId && { $session_id: sessionId }),
      },
    });

    // For critical errors (billing, API key), provide a fallback response
    if (fallbackAvailable && (statusCode === 402 || statusCode === 401)) {
      return NextResponse.json({
        id: `demo-${Date.now()}`,
        demo: '/demo/fallback',
        isDemoMode: true,
        message: 'Your app concept has been received. Full generation requires service credits.'
      });
    }

    return NextResponse.json(
      {
        error: errorMessage,
        fallbackAvailable,
        isDemoMode: false
      },
      { status: statusCode },
    );
  }
}