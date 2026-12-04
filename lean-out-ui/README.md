# Lean-out UI

Prototype URL: https://woo-mi.github.io/owl/lean-out-ui/

Duplicate of [Animation optimization · v3](https://woo-mi.github.io/owl/animation-optimization/after-3/), created December 4, 2026.

Preserves the original layout, conversation playback, bubble entrances, gentle auto-scroll with reader interruption, reduced-motion support, workspace, and customization. The original prototype remains unchanged.

Use **Pause** at the top right to freeze the prototype animation in place, including message reveals, typing dots, and automatic scrolling. **Resume** continues from the same point. **Replay** starts the animation again after it finishes. The composer retains its original send behavior, and the version selector is omitted.

This directory owns its prototype files and assets. Shared timeline adapters load from `../animation-optimization/`; shared timeline and workspace content loads from `../reply-ux-pattern/`.

Static HTML/CSS/JavaScript; no build step. Serve the repository over HTTP. This interaction prototype uses sample content without live AI, accounts, analytics, file upload, or microphone services.
