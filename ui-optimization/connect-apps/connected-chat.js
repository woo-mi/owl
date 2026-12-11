/* The V3 connected-apps conversation, inside the existing Connect apps shell. */
(() => {
  'use strict';

  const scheduleIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 11h16"/></svg>';
  const closeIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  const bullet = text => `<div class="connected-chat-bullet"><span aria-hidden="true">•</span><p>${text}</p></div>`;

  function routineCard(choice = null) {
    return `<article class="connected-chat-approval-card" aria-labelledby="connected-chat-approval-title"${choice ? ' aria-describedby="connected-chat-approval-answer" tabindex="-1" data-selected="true"' : ''}>
      ${choice ? `<div class="connected-request-selected"><div class="connected-selected-context"><h2 class="connected-selected-question" id="connected-chat-approval-title">${scheduleIcon}<span>Morning brief</span></h2><p>Weekdays · 9 AM IST · Only you</p></div><p class="connected-selected-answer" id="connected-chat-approval-answer">${choice === 'use' ? 'Added' : 'Skipped'}</p></div>` : `<header class="connected-request-source">${scheduleIcon}<span>Routine</span></header>
      <div class="connected-request-body"><dl class="connected-request-fields">
        <div class="connected-request-field"><dt>Type</dt><dd><h2 id="connected-chat-approval-title">Morning brief</h2></dd></div>
        <div class="connected-request-field"><dt>Description</dt><dd>Today’s priorities and follow-ups. Review your commitments and open action items to plan the day.</dd></div>
        <div class="connected-request-field"><dt>Schedule</dt><dd>Weekdays · 9 AM IST</dd></div>
        <div class="connected-request-field"><dt>Visibility</dt><dd>Only you</dd></div>
      </dl><div class="connected-request-actions" aria-label="Routine controls"><button class="connected-action secondary" data-connected-chat-action="skip-routine" type="button">Skip</button><button class="connected-action primary" data-connected-chat-action="use-routine" type="button">Use</button></div></div>`}
    </article>`;
  }

  const initialHtml = `<div class="connected-chat">
    <p class="connected-chat-date">Sat, Oct 3, 2026</p>
    <div class="connected-chat-opening">
      <p class="connected-chat-bubble">Hi Woomi, I have saved your context and setup.</p>
      <section class="connected-chat-bubble connected-chat-context" aria-label="Personal identity"><h2>Personal identity</h2><p>Product at WisdomAI</p>${bullet('Working on launch readiness and customer follow-ups')}<p>You can review it on <button class="connected-chat-link" data-connected-chat-action="profile" type="button" aria-haspopup="dialog">profile</button>.</p></section>
      <section class="connected-chat-bubble connected-chat-context" aria-label="What matters now"><h2>What matters now</h2><p>Wednesday’s launch review</p>${bullet('Get Wednesday’s launch review ready. Bring positioning, demo readiness and next owners together.')}<p>I can do more when you connect more apps <button class="connected-chat-link" data-connected-chat-action="connections" type="button">here</button>.</p></section>
      <button class="connected-chat-app-card grok-connection-row" data-connected-chat-action="notion-details" type="button" aria-haspopup="dialog" aria-controls="grok-app-dialog" aria-label="Notion, Connected. View app details"><img class="grok-row-icon" src="../../new-onboarding/assets/connections/notion.svg" width="24" height="24" alt=""><span class="grok-row-name">Notion</span><span class="grok-connected-status"><span class="grok-connected-chip"><span class="grok-connected-dot" aria-hidden="true"></span><span class="grok-connected-label">Connected</span></span></span></button>
      <p class="connected-chat-bubble">Would you like to start with setting up the recommended routine?</p>
      <div class="connected-chat-approval-slot">${routineCard()}</div>
    </div>
    <p class="connected-chat-timestamp">9:38 AM</p>
  </div>`;

  window.ConnectAppsChat = Object.freeze({ initialHtml });

  function start() {
    const messages = document.getElementById('messages');
    if (!messages) return;
    const status = document.createElement('p');
    status.className = 'connected-chat-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    document.body.append(status);
    const appDetails = window.createGrokConnectionsController({
      permissions: window.createPermissionsController(),
      onNotice: message => { status.textContent = message; }
    });
    let infoDialog;
    let dialogOpener;

    function showProfile(opener) {
      if (!infoDialog) {
        infoDialog = document.createElement('dialog');
        infoDialog.className = 'connected-chat-dialog';
        infoDialog.setAttribute('aria-labelledby', 'connected-chat-info-title');
        infoDialog.innerHTML = `<button class="connected-dialog-close" data-connected-dismiss type="button" aria-label="Close details">${closeIcon}</button><h2 id="connected-chat-info-title"></h2><div class="connected-chat-info-body"></div><div class="connected-dialog-actions"><button class="connected-dialog-button primary" data-connected-dismiss type="button">Close</button></div>`;
        infoDialog.addEventListener('close', () => {
          if (dialogOpener?.isConnected) dialogOpener.focus({ preventScroll: true });
        });
        infoDialog.addEventListener('click', event => {
          if (event.target.closest('[data-connected-dismiss]')) {
            infoDialog.close();
            return;
          }
          if (event.target !== infoDialog) return;
          const bounds = infoDialog.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) infoDialog.close();
        });
        document.body.append(infoDialog);
      }
      infoDialog.querySelector('#connected-chat-info-title').textContent = document.querySelector('#chief-profile .agent-profile-name')?.textContent.trim() || 'Minimi';
      const lines = [
        'Product at WisdomAI',
        'Working on launch readiness and customer follow-ups.',
        'Get Wednesday’s launch review ready. Bring positioning, demo readiness and next owners together.'
      ];
      infoDialog.querySelector('.connected-chat-info-body').replaceChildren(...lines.map(text => {
        const paragraph = document.createElement('p');
        paragraph.textContent = text;
        return paragraph;
      }));
      dialogOpener = opener;
      if (!infoDialog.open) infoDialog.showModal();
    }

    messages.addEventListener('click', event => {
      const action = event.target.closest('[data-connected-chat-action]');
      if (!action || !messages.contains(action)) return;
      const name = action.dataset.connectedChatAction;
      if (name === 'use-routine' || name === 'skip-routine') {
        const slot = action.closest('.connected-chat-approval-slot');
        if (!slot) return;
        const useRoutine = name === 'use-routine';
        slot.innerHTML = routineCard(useRoutine ? 'use' : 'skip');
        slot.querySelector('article').focus({ preventScroll: true });
        status.textContent = useRoutine ? 'Morning brief added in this prototype.' : 'Morning brief skipped.';
      } else if (name === 'profile') {
        showProfile(action);
      } else if (name === 'notion-details') {
        appDetails.open({ id: 'notion', name: 'Notion', icon: 'notion.svg' }, action);
      } else if (name === 'connections') {
        window.location.href = '../../new-onboarding/?step=connections';
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
