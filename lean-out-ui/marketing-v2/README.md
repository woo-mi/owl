# Owl · Marketing V2

Live URL: https://woo-mi.github.io/owl/lean-out-ui/marketing-v2/

Independent copy of the marketing prototype, created December 13, 2026. It retains Maya’s forecast conversation, playback timing, motion, layout, and workspace. The Forecast Tracker uses the compact unfurling card from Animation Optimization After 3, with the Build forecast tracker button removed. The card opens the shared marketing video player.

Original marketing version: https://woo-mi.github.io/owl/lean-out-ui/marketing/

All activity is a local simulation. Static HTML/CSS/JavaScript; no build step. Serve the repository over HTTP. Shared workspace and timeline card styles load from `../../animation-optimization/` and `../../reply-ux-pattern/`.

The bottom-right version selector switches between V1 (original card with build button) and V2 (compact unfurling card).

The “Forecast track live app” link above the card uses the link icon from the shared Central Icon System Figma library. It and the card open the shared marketing video player.

The forecast action plays `../marketing-assets/owl-marketing.mp4` as a borderless fullscreen app preview without video controls. If native fullscreen is unavailable, it fills the browser viewport. Back to Owl or Escape returns to the conversation and resets playback.

The video loops automatically at its original 1920 × 1200 resolution. The shared MP4 is byte-identical to the supplied recording; it is not recompressed or transcoded.
