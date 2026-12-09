# Lean-out UI · V5 · Grok style 2

Prototype URL: https://woo-mi.github.io/owl/lean-out-ui/v5/

Independent copy of the updated V4, created December 8, 2026. It preserves V4’s conversation, interactions, assets, layout, and workspace. The bottom-right selector links to all five independent versions; the default Lean-out UI route still opens V3.

The header shows an 8px green online dot before bold Minimi and an always-visible 2px chevron in #8e8e93. Working, search, and app progress labels use 14px text with no typing-dot bubble and clear when the reply arrives. Pause, Resume, Replay, and New retain V4’s behavior.

After the welcome message, the scripted conversation sends a research request, cycles through progress labels, and returns a reply, then follows up about a pull request. Editing the draft or starting a new conversation cancels automatic sending. All activity is a local simulation without external AI or integration requests.

Each version owns its files and assets. Shared navigation loads from `../lean-out-versions.js` and `../lean-out-versions.css`; shared workspace resources load from `../../animation-optimization/` and `../../reply-ux-pattern/`. Static HTML/CSS/JavaScript; no build step. Serve the repository over HTTP.
