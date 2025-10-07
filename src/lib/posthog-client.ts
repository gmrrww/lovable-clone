import posthog from 'posthog-js';

/**
 * Get the current PostHog session ID
 * This is used to link backend events to frontend session replays
 */
export function getSessionId(): string | null {
  if (typeof window === 'undefined') return null;
  return posthog.get_session_id();
}

/**
 * Get the current PostHog distinct ID
 */
export function getDistinctId(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  return posthog.get_distinct_id();
}

/**
 * Get the current PostHog replay URL for the active session
 */
export function getSessionReplayUrl(): string | null {
  const sessionId = getSessionId();
  if (!sessionId) return null;

  // Construct the session replay URL
  // Replace with your actual PostHog project ID if different
  return `https://us.posthog.com/project/118156/replay/${sessionId}`;
}

/**
 * Capture a custom event with session context
 */
export function captureWithSession(
  eventName: string,
  properties?: Record<string, unknown>
) {
  posthog.capture(eventName, {
    $session_id: getSessionId(),
    ...properties,
  });
}
