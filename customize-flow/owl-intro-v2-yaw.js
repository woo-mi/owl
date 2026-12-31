(() => {
  'use strict';

  const scriptUrl = document.currentScript.src;
  const ASSETS = {
    face: new URL('assets/owl-soft-rounded-feathered-blue.png', scriptUrl).href,
    fur: new URL('assets/owl-soft-rounded-blank-blue.png', scriptUrl).href
  };
  const SURFACE = {
    centerX: 0.5,
    radiusX: 0.469,
    centerY: 0.5,
    depth: 0.68,
    cameraDistance: 5,
    sideDepth: 0.82,
    strips: 256,
    maxAngle: 42
  };
  let assets;

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Unable to load owl texture: ${src}`));
      image.src = src;
    });
  }
  function loadAssets() {
    assets ||= Promise.all([loadImage(ASSETS.face), loadImage(ASSETS.fur)]).then(([face, fur]) => {
      const features = document.createElement('canvas');
      features.width = face.naturalWidth;
      features.height = face.naturalHeight;
      const featureContext = features.getContext('2d', {willReadFrequently:true});
      featureContext.drawImage(face, 0, 0);
      const pixels = featureContext.getImageData(0, 0, features.width, features.height);
      for (let index = 0; index < pixels.data.length; index += 4) {
        if (!pixels.data[index + 3]) continue;
        // Separate the pale face and warm dark feathers from the saturated fur.
        const redToBlue = pixels.data[index] / Math.max(1, pixels.data[index + 2]);
        const blend = Math.max(0, Math.min(1, (redToBlue - 0.26) / 0.21));
        pixels.data[index + 3] *= blend * blend * (3 - 2 * blend);
        // Keep the dark eyebrow plumes, but exclude bright fur highlights on
        // the crown that would otherwise leave a second, moving head outline.
        const y = Math.floor(index / 4 / features.width);
        if (y < features.height * 0.25) {
          const brightness = Math.max(pixels.data[index], pixels.data[index + 1], pixels.data[index + 2]);
          pixels.data[index + 3] *= Math.max(0, Math.min(1, (210 - brightness) / 40));
        }
      }
      featureContext.putImageData(pixels, 0, 0);
      return [face, fur, features];
    }).catch(error => {
      assets = null;
      throw error;
    });
    return assets;
  }

  window.OwlIntroYaw = {
    create(container, {width = 225, height = 212.5} = {}) {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const fallback = container.querySelector('img');
      const fallbackVisibility = fallback?.style.visibility || '';
      const originalPosition = container.style.position;
      const needsPosition = getComputedStyle(container).position === 'static';
      if (needsPosition) container.style.position = 'relative';
      const canvas = document.createElement('canvas');
      canvas.className = 'owl-intro-yaw-canvas';
      canvas.width = Math.ceil(width * ratio);
      canvas.height = Math.ceil(height * ratio);
      canvas.style.cssText = 'position:absolute;inset:0;display:block;width:100%;height:100%;background:transparent;visibility:hidden;pointer-events:none;';
      canvas.setAttribute('aria-hidden', 'true');
      const layer = document.createElement('canvas');
      // Match the fallback image's object-fit: contain rectangle exactly.
      layer.width = layer.height = Math.min(canvas.width, canvas.height);
      const context = canvas.getContext('2d');
      const faceContext = layer.getContext('2d');
      container.append(canvas);
      let textures = null;
      let angle = 0;
      let renderedAngle = null;
      let destroyed = false;

      function render() {
        if (!textures || destroyed || renderedAngle === angle) return;
        const [original, fur, face] = textures;
        const targetWidth = layer.width;
        const targetHeight = layer.height;
        const radians = angle * Math.PI / 180;
        const sine = Math.sin(radians);
        const cosine = Math.cos(radians);
        const silhouetteScale = Math.sqrt(cosine * cosine + SURFACE.sideDepth ** 2 * sine * sine);
        const silhouetteWidth = targetWidth * silhouetteScale;
        const silhouetteLeft = (targetWidth - silhouetteWidth) / 2;
        context.clearRect(0, 0, canvas.width, canvas.height);
        faceContext.clearRect(0, 0, targetWidth, targetHeight);
        context.save();
        context.translate((canvas.width - targetWidth) / 2, (canvas.height - targetHeight) / 2);
        context.globalCompositeOperation = 'source-over';
        if (Math.abs(angle) < 0.001) {
          context.drawImage(original, 0, 0, targetWidth, targetHeight);
          context.restore();
          renderedAngle = angle;
          return;
        }
        context.drawImage(fur, silhouetteLeft, 0, silhouetteWidth, targetHeight);

        // The silhouette stays centered. Its side fur becomes visible as the
        // curved front rotates; face landmarks are projected independently.
        if (Math.abs(sine) > 0.001) {
          const shade = context.createLinearGradient(0, 0, targetWidth, 0);
          const amount = Math.abs(sine) * 0.24;
          shade.addColorStop(0, `rgba(8, 39, 83, ${sine > 0 ? amount : 0})`);
          shade.addColorStop(0.5, 'rgba(8, 39, 83, 0)');
          shade.addColorStop(1, `rgba(8, 39, 83, ${sine < 0 ? amount : 0})`);
          context.globalCompositeOperation = 'source-atop';
          context.fillStyle = shade;
          context.fillRect(0, 0, targetWidth, targetHeight);
          context.globalCompositeOperation = 'source-over';
        }

        const sourceCenter = face.width * SURFACE.centerX;
        const sourceRadius = face.width * SURFACE.radiusX;
        const targetCenter = targetWidth * SURFACE.centerX;
        const targetRadius = targetWidth * SURFACE.radiusX;
        const stripWidth = sourceRadius * 2 / SURFACE.strips;
        const project = x => {
          const surfaceDepth = SURFACE.depth * Math.sqrt(Math.max(0, 1 - x * x));
          const rotatedX = x * cosine + surfaceDepth * sine;
          const rotatedDepth = surfaceDepth * cosine - x * sine;
          const perspective = (SURFACE.cameraDistance - surfaceDepth) / (SURFACE.cameraDistance - rotatedDepth);
          return {
            x: targetCenter + rotatedX * targetRadius,
            scale: perspective
          };
        };
        faceContext.globalCompositeOperation = 'source-over';
        for (let strip = 0; strip < SURFACE.strips; strip++) {
          const x0 = -1 + 2 * strip / SURFACE.strips;
          const x1 = -1 + 2 * (strip + 1) / SURFACE.strips;
          const left = project(x0);
          const right = project(x1);
          // Back-facing strips beyond the curved silhouette are occluded.
          if (right.x <= left.x) continue;
          const scale = project((x0 + x1) / 2).scale;
          const projectedHeight = targetHeight * scale;
          const top = targetHeight * SURFACE.centerY * (1 - scale);
          faceContext.drawImage(
            face, sourceCenter + x0 * sourceRadius, 0, stripWidth, face.height,
            left.x, top, right.x - left.x + 0.5, projectedHeight
          );
        }
        context.drawImage(layer, 0, 0);
        context.restore();
        renderedAngle = angle;
      }

      const controller = {
        canvas,
        ready: null,
        setAngle(degrees) {
          if (destroyed) return;
          const next = Number(degrees);
          angle = Number.isFinite(next) ? Math.max(-SURFACE.maxAngle, Math.min(SURFACE.maxAngle, next)) : 0;
          render();
        },
        destroy() {
          destroyed = true;
          textures = null;
          canvas.remove();
          if (fallback) fallback.style.visibility = fallbackVisibility;
          if (needsPosition) container.style.position = originalPosition;
          canvas.width = canvas.height = layer.width = layer.height = 0;
        }
      };
      controller.ready = loadAssets().then(images => {
        if (!destroyed) {
          textures = images;
          render();
          canvas.style.visibility = 'visible';
          if (fallback) fallback.style.visibility = 'hidden';
        }
        return controller;
      });
      return controller;
    }
  };
})();
