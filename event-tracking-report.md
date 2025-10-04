# Event tracking report

This document lists all PostHog events that have been automatically added to your Next.js application.

## Events by File

### src/app/page.tsx

- **app-build-submitted**: Fired when a user submits a 'build' command via the terminal to generate an application.
- **window-spawned-manually**: Fired when a user executes the 'spawn' command to manually open a new window.

### src/app/demo/fallback/page.tsx

- **demo_fallback_close_preview_clicked**: User clicks the 'Close Preview' button on the demo fallback page.
- **demo_fallback_request_credits_clicked**: User clicks the 'Request Credits' button on the demo fallback page, opening a mailto link.

### src/components/prompt-input.tsx

- **prompt_submitted**: User submitted a prompt either by pressing Enter in the textarea or clicking the submit button.
- **model_selected**: User selected a different model from the dropdown menu.

### src/components/conversation.tsx

- **conversation_scrolled_to_bottom**: Fired when a user clicks the button to scroll to the bottom of the conversation view.

### src/components/actions.tsx

- **action-clicked**: Fired when a user clicks an action button, capturing its tooltip or label for context.

### src/components/terminal-window.tsx

- **window_maximized_by_double_click**: User double-clicked the window header to maximize or restore it.
- **window_control_clicked**: User clicked one of the window control buttons (minimize, maximize, close).

### src/components/window-manager.tsx

- **window_created**: Fired when a new window is created in the window manager.
- **window_split**: Fired when a user splits a window into horizontal or vertical panes.

### src/components/suggestion.tsx

- **suggestion_clicked**: Fired when a user clicks on a suggestion button.

### src/components/code-viewer.tsx

- **code_viewer_mode_changed**: Fired when the user clicks to change the code view mode between 'syntax' and 'raw'.
- **code_viewer_file_closed**: Fired when a user clicks the 'x' icon to close an open file tab.

### src/components/web-preview.tsx

- **web_preview_url_submitted**: Fired when a user submits a new URL in the web preview navigation bar by pressing Enter.
- **web_preview_console_toggled**: Fired when a user opens or closes the console panel in the web preview.


## Events still awaiting implementation
- (human: you can fill these in)
---

## Next Steps

1. Review the changes made to your files
2. Test that events are being captured correctly
3. Create insights and dashboards in PostHog
4. Make a list of events we missed above. Knock them out yourself, or give this file to an agent.

Learn more about what to measure with PostHog and why: https://posthog.com/docs/new-to-posthog/getting-hogpilled
