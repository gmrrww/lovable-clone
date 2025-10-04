import { PostHog } from 'posthog-node';

// Singleton PostHog client for server-side tracking
let posthogClient: PostHog | null = null;

export function getPostHogClient(): PostHog {
  if (!posthogClient) {
    posthogClient = new PostHog(
      process.env.NEXT_PUBLIC_POSTHOG_KEY!,
      {
        host: 'https://us.i.posthog.com',
        flushAt: 1, // Send events immediately for real-time tracking
        flushInterval: 0,
      }
    );
  }
  return posthogClient;
}

// Graceful shutdown
export async function shutdownPostHog() {
  if (posthogClient) {
    await posthogClient.shutdown();
  }
}
