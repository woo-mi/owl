# Lean-out UI · V3 · Muse style

Prototype URL: https://woo-mi.github.io/owl/lean-out-ui/v3/

Independent copy of [Lean-out UI v1](https://woo-mi.github.io/owl/lean-out-ui/v1/), created December 7, 2026. Preserves v1's original layout, sample conversation, playback, typing dots, bubble entrances, auto-scroll, composer, workspace, and customization.

The expanded Minimi header uses v2's complete progress treatment. Before each assistant message in the original demo, and when a new message is sent, it cycles through Working → Searching examples → Reviewing Notion → Searching official ... → Gathering Github ... at 1.5 seconds per step. The gray three-dot bubble stays visible throughout. Working has a spinner; search steps have a globe; Notion and GitHub use their logos. Icons are 16px. When the reply arrives, the dots disappear and the header returns to Active now with its 8px green dot.

The v2 follow-up “Thanks. Anything left to do on that pull request?” uses Working → Checking pull request → Checking CI results → Reviewing approvals. New messages still use v1's original report-based sample replies. The existing timeline, composer, and workspace remain available.

Pause freezes progress, dots, and the spinner; Resume continues the same stage. New cancels pending progress, Replay resets generated messages and restarts the original timeline, and switching views clears pending work. Reduced motion uses static indicators for sent messages and skips scripted autoplay, as before. These are simulated progress labels; no connected services are called.

Use Pause, Resume, and Replay to control the conversation animation. The bottom-right version selector lists V3 as “V3 · Muse style” alongside the other Lean-out UI versions.

This directory owns its prototype files and assets. Only the version selector is shared with v1 and v2 through `../lean-out-versions.js` and `../lean-out-versions.css`. Shared timeline and workspace code loads from `../../animation-optimization/` and `../../reply-ux-pattern/`.

Static HTML/CSS/JavaScript; no build step. Serve the repository over HTTP. This interaction prototype uses sample content without live AI, accounts, analytics, file upload, or microphone services.

The GitHub status logo uses [Primer Octicons](https://github.com/primer/octicons/blob/main/icons/mark-github-16.svg); its license is in `assets/github-octicons-LICENSE.txt`.
