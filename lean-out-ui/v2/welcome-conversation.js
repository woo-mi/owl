/* V2 starts from its own welcome message instead of the sample timeline. */
(() => {
  'use strict';
  const timestamp = document.getElementById('welcome-timestamp');
  const now = new Date();
  timestamp.dateTime = now.toISOString();
  timestamp.textContent = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const html = document.getElementById('messages').innerHTML;
  window.MVPViews['latest-oct-28'].html = html;
  window.MVPViews['latest-oct-28'].label = 'Welcome';
  // Prevent old reply query parameters from restoring the sample report.
  window.AnimationTimeline = Object.freeze({ html });
  document.body.classList.add('indexing-prototype', 'ftux-prototype');
  document.body.dataset.ftuxStage = 'complete';
  document.body.dataset.replyVersion = 'timeline';
  document.body.dataset.replyLayout = 'timeline';
})();
