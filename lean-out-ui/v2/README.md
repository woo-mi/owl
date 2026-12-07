# Lean-out UI · v2

Prototype URL: https://woo-mi.github.io/owl/lean-out-ui/v2/

Independent copy of Lean-out UI v1, created December 7, 2026. It starts with one Owl welcome message: “Hi, I'm your Owl. Ask me to look something up, draft something, or keep an eye on something for you.” The greeting uses v1's typing dots, bubble entrance, Pause/Resume/Replay controls, and timestamp styling. A centered date label appears above the greeting in v1's format, such as ‘Mon, Dec 7, 2026’. Both the date and timestamp use the visitor's local date and time when the page opens. The original sample conversation and its unread threads are removed. The layout, composer, workspace, and customization remain available.

Use the bottom-right version selector to return to v1 at https://woo-mi.github.io/owl/lean-out-ui/.

The chat input starts empty. After the welcome animation finishes and a short reading pause, it shows this unsent draft: “Search my Notion for the Owls design doc and read its first section, check my latest open Github PR, and search the web for how other assistants show progress. Then one short line.” Typing, sending, or starting a new conversation cancels the pending prefill. Reloading restarts the sequence.

This directory owns its prototype files and assets. `welcome-conversation.js` initializes the greeting from `index.html`. The selector loads from `../lean-out-versions.js` and `../lean-out-versions.css`; shared workspace code and styles load from `../../animation-optimization/` and `../../reply-ux-pattern/`.

Static HTML/CSS/JavaScript; no build step. Serve the repository over HTTP. This interaction prototype uses sample content without live AI, accounts, analytics, file upload, or microphone services.
