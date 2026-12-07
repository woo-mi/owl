/* V2 starts from its own welcome message instead of the sample timeline. */
(() => {
  'use strict';
  const timestamp = document.getElementById('welcome-timestamp');
  const date = document.getElementById('welcome-date');
  const now = new Date();
  date.dateTime = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  date.textContent = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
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
