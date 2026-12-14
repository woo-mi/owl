# Owl · Marketing V3

Live URL: https://woo-mi.github.io/owl/lean-out-ui/marketing-v3/

Independent copy of Marketing V2. After the forecast summary, Owl asks “Would you like to build a live app?” The scripted user answers “Yes”, then “Building your live app…” appears for three seconds before the existing live-app link and unfurling card appear. Typing a different response cancels the automatic Yes; a declined confirmation does not reveal the app.

The V1/V2/V3 selector, native animation, Pause/Resume/Replay, New Chat, layout, workspace, and original Figma link icon are retained. All activity is a local simulation. The card and link open the shared marketing video player.

Static HTML/CSS/JavaScript; no build step. Shared resources load from `../../animation-optimization/` and `../../reply-ux-pattern/`.

The forecast action plays `../marketing-assets/owl-marketing.mp4` as a full-page app preview without video controls. A short crossfade matches the chat-to-CRO-Cockpit transition in the full reference video. Back to Owl, Escape, or browser Back returns to the same conversation; Forward reopens the app. No native browser fullscreen switch is used.

The video loops automatically at its original 1920 × 1200 resolution. The shared MP4 is byte-identical to the supplied recording; it is not recompressed or transcoded.

Consecutive Owl text bubbles within a response share one timestamp, shown under the last bubble.
