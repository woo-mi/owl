/* Start with the connected V3 chat content, without its version picker. */
(() => {
  'use strict';
  const html = window.ConnectAppsChat.initialHtml;
  document.getElementById('messages').innerHTML = html;
  window.MVPViews['latest-oct-28'].html = html;
  window.MVPViews['latest-oct-28'].label = 'Connect apps';
  // Prevent old reply query parameters from restoring the sample report.
  window.AnimationTimeline = Object.freeze({ html });
  document.body.classList.add('indexing-prototype', 'ftux-prototype');
  document.body.dataset.ftuxStage = 'complete';
  document.body.dataset.replyVersion = 'timeline';
  document.body.dataset.replyLayout = 'timeline';
})();
