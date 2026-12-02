(() => {
  'use strict';

  const canvas = document.querySelector('.snowfall');
  const toggle = document.querySelector('.snow-toggle');
  const context = canvas?.getContext('2d');
  if (!context || !toggle) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const settings = {
    pixelsPerFlake: 7600,
    minFlakes: 38,
    maxFlakes: 170,
    maxPixelRatio: 2,
    maxFrameStep: 0.05,
    edgePadding: 24,
  };
  const random = (min, max) => min + Math.random() * (max - min);
  let width = 0;
  let height = 0;
  let flakes = [];
  let frameId = null;
  let previousTime = null;
  let elapsed = 0;
  let paused = false;

  // Paint the soft edges once; animation frames only move small cached images.
  const sprites = [0.55, 0.7, 0.85].map((opacity) => {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 48;
    const brush = sprite.getContext('2d');
    const gradient = brush.createRadialGradient(22, 20, 0, 24, 24, 22);
    gradient.addColorStop(0, `rgba(181, 199, 219, ${opacity})`);
    gradient.addColorStop(0.28, `rgba(201, 215, 231, ${opacity * 0.8})`);
    gradient.addColorStop(0.62, `rgba(216, 228, 241, ${opacity * 0.3})`);
    gradient.addColorStop(1, 'rgba(226, 235, 246, 0)');
    brush.fillStyle = gradient;
    brush.fillRect(0, 0, 48, 48);
    return sprite;
  });

  function makeFlake(seedAcrossScreen = false) {
    const depth = Math.random();
    return {
      x: random(-settings.edgePadding, width + settings.edgePadding),
      y: seedAcrossScreen ? random(0, height) : random(-40, -10),
      size: 3 + depth * depth * 12,
      speed: 14 + depth * 38,
      drift: random(-5, 5),
      sway: random(3, 10),
      frequency: random(0.45, 1.1),
      phase: random(0, Math.PI * 2),
      opacity: random(0.55, 0.9),
      depth,
      sprite: sprites[Math.min(2, Math.floor(depth * 3))],
    };
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    const quietWidth = Math.min(310, width * 0.36);
    for (const flake of flakes) {
      // Keep the central reading column calm without an obvious empty stripe.
      const distance = Math.abs(flake.x - width / 2);
      const visibility = 0.3 + 0.7 * Math.min(1, distance / quietWidth);
      context.globalAlpha = flake.opacity * visibility;
      context.drawImage(flake.sprite, flake.x - flake.size / 2,
        flake.y - flake.size / 2, flake.size, flake.size);
    }
    context.globalAlpha = 1;
  }

  function resize() {
    const oldWidth = width;
    const oldHeight = height;
    width = window.innerWidth;
    height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, settings.maxPixelRatio);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (oldWidth && oldHeight) {
      for (const flake of flakes) {
        flake.x *= width / oldWidth;
        flake.y *= height / oldHeight;
      }
    }
    const count = Math.max(settings.minFlakes,
      Math.min(settings.maxFlakes, Math.round(width * height / settings.pixelsPerFlake)));
    flakes = flakes.slice(0, count);
    while (flakes.length < count) flakes.push(makeFlake(true));
    if (!reducedMotion.matches) draw();
  }

  function animate(time) {
    const step = previousTime === null ? 0 :
      Math.min((time - previousTime) / 1000, settings.maxFrameStep);
    previousTime = time;
    elapsed += step;
    const wind = 6 + Math.sin(elapsed * 0.17) * 7 + Math.sin(elapsed * 0.047) * 4;
    for (const flake of flakes) {
      const sway = Math.sin(elapsed * flake.frequency + flake.phase) * flake.sway;
      flake.x += (wind * (0.4 + flake.depth) + flake.drift + sway) * step;
      flake.y += flake.speed * step;
      if (flake.y > height + settings.edgePadding) {
        Object.assign(flake, makeFlake());
      }
      if (flake.x > width + settings.edgePadding) flake.x = -settings.edgePadding;
      if (flake.x < -settings.edgePadding) flake.x = width + settings.edgePadding;
    }
    draw();
    frameId = window.requestAnimationFrame(animate);
  }

  function syncPlayback() {
    if (frameId !== null) window.cancelAnimationFrame(frameId);
    frameId = null;
    previousTime = null;
    toggle.hidden = reducedMotion.matches;
    toggle.textContent = paused ? 'Resume snow' : 'Pause snow';
    if (reducedMotion.matches) {
      context.clearRect(0, 0, width, height);
    } else if (!paused && !document.hidden) {
      frameId = window.requestAnimationFrame(animate);
    } else {
      draw();
    }
  }

  toggle.addEventListener('click', () => {
    paused = !paused;
    syncPlayback();
  });
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', syncPlayback);
  reducedMotion.addEventListener('change', syncPlayback);
  resize();
  syncPlayback();
})();
