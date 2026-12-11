/* Connect apps starts with an empty conversation. */
(() => {
  'use strict';
  const html = '';
  document.getElementById('messages').replaceChildren();
  window.MVPViews['latest-oct-28'].html = html;
  window.MVPViews['latest-oct-28'].label = 'Connect apps';
  // Prevent old reply query parameters from restoring the sample report.
  window.AnimationTimeline = Object.freeze({ html });
  document.body.classList.add('indexing-prototype', 'ftux-prototype');
  document.body.dataset.ftuxStage = 'complete';
  document.body.dataset.replyVersion = 'timeline';
  document.body.dataset.replyLayout = 'timeline';
})();
