/* Shared video destination for the three marketing prototypes. */
(() => {
  'use strict';

  const videoUrl = new URL('marketing-assets/owl-marketing.mp4', document.currentScript.src).href;
  let dialog;
  let video;

  function createPlayer() {
    dialog = document.createElement('dialog');
    dialog.className = 'marketing-video-dialog';
    dialog.setAttribute('aria-labelledby', 'marketing-video-title');
    dialog.innerHTML = `
      <div class="marketing-video-header">
        <h2 id="marketing-video-title">Forecast Tracker</h2>
        <button class="marketing-video-close" type="button" aria-label="Close video" autofocus>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
      </div>
      <video class="marketing-video-player" controls playsinline preload="metadata" aria-label="Owl Forecast Tracker demo"></video>`;
    video = dialog.querySelector('video');
    video.src = videoUrl;
    dialog.addEventListener('keydown', event => event.stopPropagation());
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      video.pause();
      video.currentTime = 0;
    });
    document.body.append(dialog);
  }

  function open() {
    if (!dialog) createPlayer();
    if (dialog.open) return;
    dialog.showModal();
    video.currentTime = 0;
    // Native controls remain available if the browser blocks autoplay.
    video.play().catch(() => {});
  }

  window.OwlMarketingVideo = Object.freeze({ open });
})();
