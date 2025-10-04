import posthog from "posthog-js"

posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
  api_host: "/ingest",
  ui_host: "https://us.posthog.com",
  defaults: '2025-05-24',
  capture_exceptions: true,
  debug: process.env.NODE_ENV === "development",

  // Session replay configuration
  session_recording: {
    recordCrossOriginIframes: true,
    maskAllInputs: false,
    maskTextSelector: '[data-private]', // Mask elements with data-private attribute
  },

  // Enable console log capture for debugging
  enable_recording_console_log: true,
})
