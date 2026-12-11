# Connect apps

Prototype URL: https://woo-mi.github.io/owl/ui-optimization/connect-apps/

Independent copy of https://woo-mi.github.io/owl/lean-out-ui/v5/, created December 10, 2026. It preserves V5’s conversation, interactions, assets, layout, and workspace. The bottom-right selector links back to the UI optimization prototypes: **third-party**, **clarification**, **multi-select Q**, **Data connect modal**, and **Connect apps**.

The header shows an 8px green online dot before bold Minimi and an always-visible 2px chevron in #8e8e93. Each response starts with the typing-dot bubble. Search and app progress then replace the dots with 14px text in the same 32px-high, vertically centered row; all progress clears when the reply arrives. Pause, Resume, Replay, and New retain V5’s behavior.

After the welcome message, the scripted conversation sends a research request, cycles through progress labels, and returns a reply, then follows up about a pull request. Editing the draft or starting a new conversation cancels automatic sending. All activity is a local simulation without external AI or integration requests.

This snapshot owns its prototype files, assets, and UI-version navigation. Shared workspace resources load from `../../animation-optimization/` and `../../reply-ux-pattern/`. The original V5 body attributes remain to preserve its layout rules; `data-ui-prototype-version="connect-apps"` identifies the current navigation choice. Static HTML/CSS/JavaScript; no build step. Serve the repository over HTTP.
