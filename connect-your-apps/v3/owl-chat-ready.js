/* The Ready V2 summary now lives in the V2 chat opening. */
(() => {
  'use strict';

  const storageKey = 'owl-ready-chat-handoff';
  const defaults = {
    role:'Product at WisdomAI',
    workSummary:'Working on launch readiness and customer follow-ups.',
    priorityTitle:'Wednesday’s launch review',
    currentPriority:'Get Wednesday’s launch review ready. Bring positioning, demo readiness and next owners together.'
  };
  const limits = {role:1024,workSummary:280,priorityTitle:120,currentPriority:400};
  const cards = [
    {id:'morning-brief',title:'Morning brief',description:'Today’s priorities and follow-ups.',metadata:'Routine · Weekdays · 9 AM IST',kind:'routine'},
    {id:'missed-follow-ups',title:'Catch missed follow-ups',description:'Revisit missed commitments.',metadata:'Routine · Weekdays · 4 PM IST',kind:'routine'},
    {id:'customer-feedback',title:'Close the loop on customer feedback',description:'Turn feedback into a pilot plan.',metadata:'Goal · First step',kind:'goal'},
    {id:'launch-review',title:'Get the launch review ready',description:'Align the demo and next steps.',metadata:'Goal · First step',kind:'goal'}
  ];
  const knownIds = new Set(cards.map(card => card.id));
  const isRecord = value => value && typeof value === 'object' && !Array.isArray(value);
  const cleanIdentity = value => Object.fromEntries(Object.entries(defaults).map(([key,fallback]) => [
    key,typeof value?.[key] === 'string' && value[key].trim() ? value[key].trim().slice(0,limits[key]) : fallback
  ]));
  const cleanSelection = value => Array.isArray(value) ? [...new Set(value.filter(id => knownIds.has(id)))] : [];
  let host,dialog,events,identity,selected,onChange,onStatus;
  let restoreFocus = true;

  function readHandoff() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey));
      if (!isRecord(saved)) return null;
      const snapshot = {designVersion:saved.designVersion,identity:cleanIdentity(saved.identity),selection:cleanSelection(saved.selection)};
      if (typeof saved.name === 'string' && saved.name.trim()) snapshot.name = saved.name.trim().slice(0,32);
      if (typeof saved.color === 'string' && /^#[0-9a-f]{6}$/i.test(saved.color)) snapshot.color = saved.color;
      if (isRecord(saved.studio)) snapshot.studio = {...saved.studio};
      if (isRecord(saved.preferences)) snapshot.preferences = {...saved.preferences};
      return snapshot;
    } catch { return null; }
  }

  function publish() {
    const changes = {identity:{...identity},selection:[...selected]};
    onChange?.(changes);
    try {
      const saved = readHandoff() || {};
      sessionStorage.setItem(storageKey,JSON.stringify({...saved,...changes}));
    } catch { /* The chat remains usable when storage is unavailable. */ }
  }

  function renderIdentity() {
    Object.keys(defaults).forEach(key => { host.querySelector(`[data-chat-ready-identity="${key}"]`).textContent = identity[key]; });
  }

  function renderSelections() {
    host.querySelectorAll('[data-chat-ready-card]').forEach(button => {
      const card = cards.find(item => item.id === button.dataset.chatReadyCard);
      const active = selected.has(card.id);
      button.textContent = active ? 'Added' : 'Use';
      button.setAttribute('aria-pressed',String(active));
      button.setAttribute('aria-label',`${active ? 'Remove' : 'Use'} ${card.title}`);
    });
  }

  function closeDialog(restore = false) {
    restoreFocus = restore;
    if (dialog?.open) dialog.close();
  }

  function unmount() {
    closeDialog(false);
    events?.abort();
    host = dialog = events = undefined;
  }

  function mount(element,context,{change,status} = {}) {
    unmount();
    host = element;
    events = new AbortController();
    identity = cleanIdentity(context.identity);
    selected = new Set(cleanSelection(context.selection));
    onChange = change;
    onStatus = status;
    // Keep profile details in sync even for a direct V2 link without a handoff.
    onChange?.({identity:{...identity},selection:[...selected]});
    const calendar = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 11h16"/></svg>';
    host.innerHTML = `<section class="owl-chat-ready" aria-labelledby="chat-ready-title">
      <header class="chat-ready-heading"><h2 id="chat-ready-title">Your Owl is ready</h2><p>Here’s a first look at your work, and a few useful ways to start.</p></header>
      <section class="chat-ready-identity" aria-labelledby="chat-ready-identity-label">
        <h3 id="chat-ready-identity-label" class="chat-ready-label">Personal Identity</h3>
        <div class="chat-ready-identity-row"><p class="chat-ready-role" data-chat-ready-identity="role"></p><p class="chat-ready-summary" data-chat-ready-identity="workSummary"></p><button class="chat-ready-edit" type="button" aria-label="Review and edit" title="Review and edit" aria-haspopup="dialog"><span aria-hidden="true"></span></button></div>
      </section>
      <section class="chat-ready-priority" aria-labelledby="chat-ready-priority-label"><h3 id="chat-ready-priority-label" class="chat-ready-label">What Matters Now</h3><h4 data-chat-ready-identity="priorityTitle"></h4><p data-chat-ready-identity="currentPriority"></p></section>
      <section class="chat-ready-suggestions" aria-labelledby="chat-ready-suggestions-label"><h3 id="chat-ready-suggestions-label" class="chat-ready-label">Useful Start</h3><h4 class="chat-ready-suggestions-title">Set up the personalized goals and routines</h4><div class="chat-ready-card-grid">
        ${cards.map(card => `<article class="chat-ready-card" aria-labelledby="chat-ready-card-${card.id}"><div class="chat-ready-card-icon" aria-hidden="true">${card.kind === 'routine' ? calendar : '<span class="chat-ready-goal-icon"></span>'}</div><h5 id="chat-ready-card-${card.id}">${card.title}</h5><p class="chat-ready-card-description">${card.description}</p><p class="chat-ready-card-metadata">${card.metadata}</p><button class="chat-ready-use" type="button" data-chat-ready-card="${card.id}" aria-pressed="false">Use</button></article>`).join('')}
      </div></section>
      <dialog class="chat-ready-dialog" aria-labelledby="chat-ready-dialog-title"><form>
        <button class="dialog-close" data-chat-ready-dismiss type="button" aria-label="Close identity editor"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
        <h2 id="chat-ready-dialog-title">Review and edit</h2>
        <label class="chat-ready-edit-field">Role<input name="role" type="text" required maxlength="1024" autocomplete="organization-title"></label>
        <label class="chat-ready-edit-field">Work summary<textarea name="workSummary" required maxlength="280" rows="3"></textarea></label>
        <label class="chat-ready-edit-field">Priority title<input name="priorityTitle" type="text" required maxlength="120"></label>
        <label class="chat-ready-edit-field">Current priority<textarea name="currentPriority" required maxlength="400" rows="3"></textarea></label>
        <div class="dialog-actions"><button class="dialog-button" data-chat-ready-dismiss type="button">Cancel</button><button class="dialog-button primary" type="submit">Save changes</button></div>
      </form></dialog>
    </section>`;
    dialog = host.querySelector('.chat-ready-dialog');
    host.addEventListener('click',event => {
      const use = event.target.closest('[data-chat-ready-card]');
      if (use) {
        const id = use.dataset.chatReadyCard;
        selected.has(id) ? selected.delete(id) : selected.add(id);
        renderSelections();
        publish();
        onStatus?.(`${cards.find(card => card.id === id).title} ${selected.has(id) ? 'added' : 'removed'}.`);
      }
      if (event.target.closest('.chat-ready-edit')) {
        const form = dialog.querySelector('form');
        Object.entries(identity).forEach(([key,value]) => {
          form.elements.namedItem(key).value = value;
          form.elements.namedItem(key).setCustomValidity('');
        });
        restoreFocus = true;
        dialog.showModal();
        form.elements.namedItem('role').focus();
      }
      if (event.target.closest('[data-chat-ready-dismiss]')) closeDialog(true);
    },{signal:events.signal});
    dialog.addEventListener('close',() => {
      if (restoreFocus && host?.isConnected && !host.closest('[hidden]')) host.querySelector('.chat-ready-edit').focus({preventScroll:true});
    },{signal:events.signal});
    dialog.addEventListener('click',event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDialog(true);
    },{signal:events.signal});
    const form = dialog.querySelector('form');
    form.addEventListener('input',event => event.target.setCustomValidity?.(''),{signal:events.signal});
    form.addEventListener('submit',event => {
      event.preventDefault();
      const edits = {};
      for (const key of Object.keys(defaults)) {
        const field = form.elements.namedItem(key);
        edits[key] = field.value.trim();
        if (!edits[key]) { field.setCustomValidity('Please enter a value.');field.reportValidity();return; }
      }
      identity = cleanIdentity(edits);
      renderIdentity();
      publish();
      closeDialog(true);
      onStatus?.('Your context has been updated.');
    },{signal:events.signal});
    renderIdentity();
    renderSelections();
  }

  window.OwlChatReady = Object.freeze({mount,unmount,closeDialog,readHandoff,normalizeIdentity:cleanIdentity});
})();
