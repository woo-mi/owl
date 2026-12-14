(() => {
  'use strict';
  const app = window.OwlMarketingLiveApp.mount(document.getElementById('app'));
  app.start();
  window.addEventListener('pagehide', () => app.stop());
  window.addEventListener('pageshow', event => { if (event.persisted) app.start(); });
})();
