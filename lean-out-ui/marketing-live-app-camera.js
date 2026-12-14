/* Reference camera: full-v2.mp4 24.5–28.5 seconds.
 *  0ms   zoom to the forecast KPIs and bridge (1 second)
 * 3000ms runtime requests the return to the full app (1 second)
 * Manual interaction or closing the app resets the camera immediately.
 */
(() => {
  'use strict';
  const CAMERA = { scale: 1.56, duration: 1000, referenceWidth: 1920, referenceHeight: 1200, leftInset: 40, topInset: 22, easing: 'cubic-bezier(0.42, 0, 0.58, 1)' };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const motions = new WeakMap();

  document.addEventListener('cro:camera', event => {
    const root = event.target.closest('.cro-app');
    if (!root) return;
    const phase = event.detail?.phase;
    const from = getComputedStyle(root).transform;
    motions.get(root)?.cancel();
    motions.delete(root);
    root.style.transformOrigin = '0 0';
    if (phase === 'reset' || reducedMotion.matches || root.clientWidth < 760) {
      root.style.transform = 'none';
      return;
    }
    let to = 'none';
    if (phase === 'in') {
      root.style.transform = 'none';
      const grid = root.querySelector('.cro-kpi-grid');
      if (!grid) return;
      const frame = root.getBoundingClientRect();
      const bounds = grid.getBoundingClientRect();
      const unit = Math.min(root.clientWidth / CAMERA.referenceWidth, root.clientHeight / CAMERA.referenceHeight);
      const desiredX = (bounds.left - frame.left - CAMERA.leftInset * unit) * CAMERA.scale;
      const desiredY = (bounds.top - frame.top - CAMERA.topInset * unit) * CAMERA.scale;
      const x = -Math.max(0, Math.min(desiredX, root.clientWidth * (CAMERA.scale - 1)));
      const y = -Math.max(0, Math.min(desiredY, root.clientHeight * (CAMERA.scale - 1)));
      to = `matrix(${CAMERA.scale}, 0, 0, ${CAMERA.scale}, ${x}, ${y})`;
    }
    root.style.transform = to;
    const motion = root.animate([{ transform: from }, { transform: to }], { duration: CAMERA.duration, easing: CAMERA.easing });
    motions.set(root, motion);
    motion.finished.then(() => { if (motions.get(root) === motion) motions.delete(root); }).catch(() => {});
  }, true);
})();
