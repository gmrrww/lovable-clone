import { NextRequest, NextResponse } from 'next/server';
import { v0 } from 'v0-sdk';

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
  try {
    const { message, chatId } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 },
      );
    }

    let chat;

    if (chatId) {
      // Continue existing chat with timeout and retry
      chat = await withRetry(() => 
        withTimeout(
          v0.chats.sendMessage({
            chatId: chatId,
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
    };

    // Extract demo URL and files from latest version
    const demoUrl = chatResponse.latestVersion?.demoUrl || chatResponse.demo || '';
    const files = chatResponse.latestVersion?.files || [];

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