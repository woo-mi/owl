# Lean-out UI · Final

Prototype URL: https://woo-mi.github.io/owl/lean-out-ui/final/

Independent copy of V5. The version selector links to all six versions. The default route opens Final.

The header shows an 8px green online dot before bold Minimi and an always-visible 2px chevron in #8e8e93. The original three-dot bubble precedes each response. Search and app labels replace it during research. After the scripted follow-up reply, the GitHub progress row cycles through the pull request checks until the next send, replay, or reset.

After the welcome message, the scripted conversation sends a research request, cycles through progress labels, and returns a reply, then follows up about a pull request. Editing the draft or starting a new conversation cancels automatic sending. All activity is a local simulation without external AI or integration requests.

Each version owns its files and assets. Shared navigation loads from `../lean-out-versions.js` and `../lean-out-versions.css`; shared workspace resources load from `../../animation-optimization/` and `../../reply-ux-pattern/`. Static HTML/CSS/JavaScript; no build step. Serve the repository over HTTP.
