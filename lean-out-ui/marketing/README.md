# Owl · Marketing

Live URL: https://woo-mi.github.io/owl/lean-out-ui/marketing/

An independent copy of Lean-out UI V5, created December 13, 2026 for marketing. It preserves V5’s animations, interactions, assets, layout, and workspace, with a selector for the marketing V1 and V2 versions. The marketing conversation uses Maya’s forecast scenario and Forecast Tracker card from the supplied reference image.

The original V5 remains at https://woo-mi.github.io/owl/lean-out-ui/v5/.

All activity is a local simulation without external AI or integration requests. Static HTML/CSS/JavaScript; no build step. Serve the repository over HTTP.

The copy owns its files and assets. Shared workspace resources load from `../../animation-optimization/` and `../../reply-ux-pattern/`. The internal `version-control.js` initialization remains to preserve the copied view state; its controls are detached and are not displayed.

The bottom-right version selector switches between V1 (original card with build button) and V2 (compact unfurling card).

The forecast action plays `../marketing-assets/owl-marketing.mp4` as a borderless fullscreen app preview without video controls. If native fullscreen is unavailable, it fills the browser viewport. Back to Owl or Escape returns to the conversation and resets playback.

The video loops automatically at its original 1920 × 1200 resolution. The shared MP4 is byte-identical to the supplied recording; it is not recompressed or transcoded.
