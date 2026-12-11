# Connect apps

Prototype URL: https://woo-mi.github.io/owl/ui-optimization/connect-apps/

Independent copy of https://woo-mi.github.io/owl/lean-out-ui/v5/, created December 10, 2026. It preserves V5’s interactions, assets, layout, and workspace, and starts with an empty chat. The bottom-right selector links back to the UI optimization prototypes: **third-party**, **clarification**, **multi-select Q**, **Data connect modal**, and **Connect apps**.

The header shows an 8px green online dot before bold Minimi and an always-visible 2px chevron in #8e8e93. Manual messages retain V5’s simulated response behavior. New clears the conversation.

The sample welcome, date/time, prefilled research request, and automatic conversation playback are removed. Loading, reloading, and starting a new conversation leave the chat empty until the user writes a message. All activity is a local simulation without external AI or integration requests.

This snapshot owns its prototype files, assets, and UI-version navigation. Shared workspace resources load from `../../animation-optimization/` and `../../reply-ux-pattern/`. The original V5 body attributes remain to preserve its layout rules; `data-ui-prototype-version="connect-apps"` identifies the current navigation choice. Static HTML/CSS/JavaScript; no build step. Serve the repository over HTTP.
