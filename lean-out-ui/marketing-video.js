/* Seamless fullscreen app view shared by the three marketing prototypes. */
(() => {
  'use strict';

  const videoUrl = new URL('marketing-assets/owl-marketing.mp4', document.currentScript.src).href;
  let dialog;
  let screen;
  let video;
  let ownsFullscreen = false;

  function createPlayer() {
    // The dialog provides focus management; its surface covers the entire viewport.
    dialog = document.createElement('dialog');
    dialog.className = 'marketing-video-dialog';
    dialog.setAttribute('aria-label', 'Forecast Tracker');
    dialog.innerHTML = `
      <div class="marketing-video-screen">
        <video class="marketing-video-player" loop muted playsinline preload="auto" disablepictureinpicture disableremoteplayback aria-label="Forecast Tracker app preview"></video>
        <button class="marketing-video-back" type="button" aria-label="Back to Owl" title="Back to Owl" autofocus>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg>
        </button>
      </div>`;
    screen = dialog.querySelector('.marketing-video-screen');
    video = dialog.querySelector('video');
    video.src = videoUrl;
    dialog.addEventListener('keydown', event => event.stopPropagation());
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      ownsFullscreen = false;
      video.pause();
      video.currentTime = 0;
      if (document.fullscreenElement === screen) document.exitFullscreen().catch(() => {});
    });
    document.addEventListener('fullscreenchange', () => {
      if (document.fullscreenElement === screen) ownsFullscreen = true;
      else if (ownsFullscreen) {
        ownsFullscreen = false;
        if (dialog.open) dialog.close();
      }
    });
    document.body.append(dialog);
  }

  function open() {
    if (!dialog) createPlayer();
    if (dialog.open) return;
    dialog.showModal();
    video.currentTime = 0;
    video.play().catch(() => {});
    // Fullscreen the app surface rather than invoking a native video player.
    // If unavailable, the same borderless view still fills the browser viewport.
    if (screen.requestFullscreen) screen.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  }

  window.OwlMarketingVideo = Object.freeze({ open });
})();
