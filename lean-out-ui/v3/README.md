# Lean-out UI · v3

Prototype URL: https://woo-mi.github.io/owl/lean-out-ui/v3/

Independent copy of [Lean-out UI v1](https://woo-mi.github.io/owl/lean-out-ui/), created December 7, 2026. Preserves v1's original layout, sample conversation, playback, typing dots, bubble entrances, auto-scroll, composer, workspace, and customization.

The expanded Minimi header shows an 8px green presence dot before “Active now,” matching v2.

Use Pause, Resume, and Replay to control the conversation animation. The bottom-right version selector switches between v1, v2, and v3.

This directory owns its prototype files and assets. Only the version selector is shared with v1 and v2 through `../lean-out-versions.js` and `../lean-out-versions.css`. Shared timeline and workspace code loads from `../../animation-optimization/` and `../../reply-ux-pattern/`.

Static HTML/CSS/JavaScript; no build step. Serve the repository over HTTP. This interaction prototype uses sample content without live AI, accounts, analytics, file upload, or microphone services.
