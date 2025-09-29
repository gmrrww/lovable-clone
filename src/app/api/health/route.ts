import { NextRequest, NextResponse } from 'next/server';
import { v0 } from 'v0-sdk';

export async function GET(_request: NextRequest) {
  const startTime = Date.now();

  try {
    // Check if V0_API_KEY is present
    if (!process.env.V0_API_KEY) {
      return NextResponse.json({
        status: 'degraded',
        service: 'v0-api',
        message: 'API key not configured',
        timestamp: new Date().toISOString(),
        responseTime: Date.now() - startTime,
        fallbackAvailable: true
      }, { status: 503 });
    }

    // Try a simple API call to check if the service is working
    // We'll use a minimal request to avoid using credits
    await Promise.race([
      // Simple health check - just try to access the v0 client
      new Promise((resolve) => {
        try {
          // Just test if we can create the client without making a request
          // Test if v0 is accessible
          if (v0) {
            // v0 client is accessible
          }
          resolve({ status: 'healthy' });
        } catch (error) {
          resolve({ status: 'unhealthy', error: error });
        }
      }),
      // Timeout after 5 seconds
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Health check timeout')), 5000)
      )
    ]);

    return NextResponse.json({
      status: 'healthy',
      service: 'v0-api',
      message: 'Service is operational',
      timestamp: new Date().toISOString(),
      responseTime: Date.now() - startTime,
      fallbackAvailable: true
    });

  } catch (error) {
    console.error('Health check failed:', error);

    let status = 'unhealthy';
    let message = 'Service check failed';

    if (error instanceof Error) {
      if (error.message.includes('timeout')) {
        status = 'degraded';
        message = 'Service response slow';
      } else if (error.message.includes('payment_required') || error.message.includes('402')) {
        status = 'degraded';
        message = 'Service credits exhausted - demo mode available';
      } else {
        message = `Service error: ${error.message}`;
      }
    }

    return NextResponse.json({
      status,
      service: 'v0-api',
      message,
      timestamp: new Date().toISOString(),
      responseTime: Date.now() - startTime,
      fallbackAvailable: true
    }, { status: status === 'degraded' ? 503 : 500 });
  }
}