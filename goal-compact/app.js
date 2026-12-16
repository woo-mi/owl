(() => {
  'use strict';

  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const icon = (name, size = 14) => {
    const paths = { chevron: '<path d="m9 5 7 7-7 7"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', external: '<path d="M14 3h7v7M21 3 10 14M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5"/>', paperclip: '<path d="m21 11-8.5 8.5a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8.5-8.5"/>', plus: '<path d="M12 5v14M5 12h14"/>' };
    return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.external}</svg>`;
  };
  const groupNames = ['Pipeline insights', 'Reviews & approvals', 'Deal coordination', 'Planning & follow-up'];
  const referenceSets = [
    ['Pipeline insights', ['Deal velocity dashboard', 'Enterprise pipeline report', 'Closed-won cohort analysis', 'Root-cause chat']],
    ['Reviews & approvals', ['Legal review queue', 'Contract redline tracker', 'Security review checklist', 'Approval requirements', 'Pricing exception log']],
    ['Deal coordination', ['Procurement status', 'Deal stakeholder map', 'Customer decision timelines']],
    ['Planning & follow-up', ['Mutual action plans', 'Stalled deal review', 'Quarter-end close plan']]
  ];
  const reference = (name, category) => ({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, category });
  const dealReferences = referenceSets.flatMap(([category, names]) => names.map(name => reference(name, category)));
  const library = [...dealReferences, reference('Weekly forecast', 'Pipeline insights'), reference('Churn watch', 'Pipeline insights'), reference('APAC hiring Q&A', 'Planning & follow-up')];
  const goals = {
    renewals: { id: 'renewals', title: 'Protect upcoming renewals', subtitle: 'Waiting for usage data · 3 days', status: 'Blocked', statusClass: 'blocked', metric: 'No baseline', target: 'Not measured yet', baseline: 'No baseline', change: 'Not measured yet', pace: 'Blocked for 3 days', expected: 'Waiting for account usage data', read: 'Account usage data is needed before this goal can be measured.', work: 'Waiting for usage data to identify renewal risks.', next: 'Unblock usage data with Owl', updated: 'Waiting for data', references: [library.find(item => item.name === 'Churn watch')] },
    forecast: { id: 'forecast', title: 'Improve forecast accuracy', subtitle: 'Late-stage deals are slipping', status: 'At risk', statusClass: 'at-risk', metric: '74%', target: 'target 90%', rowTarget: 'of 90% · from 71%', baseline: 'From 71%', change: '+3 percentage points', progress: 3 / 19 * 100, progressLabel: '3 of 19 percentage points gained toward the target', pace: '3 points behind pace', expected: 'Expected 77% by now · Day 27 of 91', read: 'Late-stage deals keep slipping past their close dates.', work: 'Flagged deals with stale next steps in your morning report.', next: 'Review deal dates with Owl', updated: 'Updated today', references: [library.find(item => item.name === 'Weekly forecast')] },
    deals: { id: 'deals', title: 'Close enterprise deals faster', subtitle: 'Legal review is the slowest stage', status: 'On track', statusClass: 'on-track', metric: '38 days', target: 'target 30 days', rowTarget: 'target 30 · from 45', baseline: 'From 45 days', change: '7 days faster', progress: 7 / 15 * 100, progressLabel: '7 of 15 days improved toward the target', pace: '2.5 days ahead of pace', expected: 'Expected 40.5 days by now · Day 27 of 91', read: 'Legal review is the slowest stage.', work: 'Chasing open redlines this week.', next: 'Review legal bottlenecks with Owl', updated: 'Updated 2 days ago', references: [...dealReferences] },
    apac: { id: 'apac', title: 'Build APAC sales coverage', subtitle: 'Not started', status: 'Paused', statusClass: 'paused', metric: '0 / 6 roles', target: 'target 6 roles', baseline: 'From 0 roles', change: 'Not started', progress: 0, progressLabel: '0 of 6 roles filled', pace: 'Goal is paused', expected: 'Sales roles filled · 0 of 6', read: 'APAC sales coverage has not started.', work: 'Progress will continue when this goal is resumed in Owl Chat.', next: 'Review APAC coverage with Owl', updated: 'Paused', references: [library.find(item => item.name === 'APAC hiring Q&A')] }
  };
  const layouts = {
    'new-1': { view: '#new-v1-view', defaultGoal: 'forecast', renderer: 'goalNewV1' },
    'new-1-description': { view: '#new-v1-description-view', defaultGoal: 'forecast', renderer: 'goalNewV1Description' },
    'new-2': { view: '#new-v2-view', defaultGoal: 'forecast', renderer: 'goalNewV2' },
    '1': { view: '#compact-view', row: '.goal-row', detail: '#goal-detail', defaultGoal: 'forecast' },
    '1-fix': { view: '#goal-fix-view', row: '.goal-fix-row', detail: '.goal-fix-detail', defaultGoal: 'forecast', renderer: 'goalFix' },
    '2': { view: '#timeline-view', row: '.timeline-row', detail: '#timeline-detail', defaultGoal: 'deals', renderer: 'goalTimeline' },
    '3': { view: '#progress-review-view', row: '.progress-review-row', detail: '#progress-review-detail', defaultGoal: 'deals', renderer: 'goalProgressReview' },
    '4': { view: '#briefing-view', defaultGoal: 'renewals', renderer: 'goalBriefing' },
    '5': { view: '#progress-list-view', row: '.progress-list-row', detail: '#progress-list-detail', defaultGoal: 'deals', renderer: 'goalProgressList' }
  };
  const normalizeVersion = value => Object.hasOwn(layouts, String(value)) ? String(value) : '1-fix';
  const versionFromUrl = () => normalizeVersion(new URLSearchParams(window.location.search).get('v'));
  const state = { version: versionFromUrl(), selected: layouts[versionFromUrl()].defaultGoal, compactExpanded: true, fixExpandedGoals: new Set(['forecast']), chat: null, history: Object.fromEntries(Object.keys(goals).map(id => [id, []])) };
  const modalReturnFocus = new WeakMap();
  let toastTimer;
  const $ = selector => document.querySelector(selector);
  const validGoal = id => goals[id] || goals[state.selected];
  const status = goal => `<span class="status ${goal.statusClass}">${escape(goal.status)}</span>`;
  const activeRowSelector = () => layouts[state.version].row;
  const activeDetail = () => state.version === '1-fix'
    ? $(`#goal-fix-detail-${state.selected}`) || selectedRow()
    : $(layouts[state.version].detail || layouts[state.version].view);
  const selectedRow = () => activeRowSelector() ? $(`${activeRowSelector()}[data-goal="${state.selected}"]`) : $(layouts[state.version].view);

  function setVersion(version, updateUrl = true) {
    const nextVersion = normalizeVersion(version);
    const changed = state.version !== nextVersion;
    state.version = nextVersion;
    if (changed && nextVersion === '1') state.compactExpanded = true;
    if (changed && nextVersion === '1-fix') state.fixExpandedGoals.add(state.selected);
    if (updateUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set('v', state.version);
      window.history.replaceState(null, '', url);
    }
    render();
    if (changed) window.scrollTo({ top: 0, behavior: 'auto' });
    window.dispatchEvent(new CustomEvent('goal-version-change', { detail: { version: state.version } }));
  }

  function renderRow(goal) {
    const selected = goal.id === state.selected;
    const expanded = selected && state.compactExpanded;
    const current = goal.id === 'apac' ? '0 roles' : goal.metric;
    const target = goal.target.replace(/^target /, '');
    const baseline = ['forecast', 'deals'].includes(goal.id) ? `<div class="metric-baseline">${escape(goal.baseline)}</div>` : '';
    return `<div class="goal-row${expanded ? ' selected' : ''}" role="button" tabindex="${selected ? 0 : -1}" data-action="select-goal" data-goal="${goal.id}" aria-expanded="${expanded}"${expanded ? ' aria-controls="goal-detail"' : ''} aria-label="${escape(goal.title)}. Current: ${escape(current)}. Target: ${escape(target)}. ${escape(goal.status)}. ${expanded ? 'Collapse details' : 'Expand details'}."${selected ? ' aria-current="true"' : ''}>
      <div class="goal-summary"><div class="goal-title">${escape(goal.title)}</div></div>
      <div class="goal-measure" aria-label="Current: ${escape(current)}">${escape(current)}${baseline}</div><div class="goal-target" aria-label="Target: ${escape(target)}">${escape(target)}</div><div class="goal-status">${status(goal)}</div></div>`;
  }

  function referenceLink(item, goalId) {
    return `<button class="reference-link" type="button" data-action="open-reference" data-goal="${goalId}" data-ref="${escape(item.id)}" aria-label="Open ${escape(item.name)} in an Owl Chat draft"><span class="reference-icon">${icon('paperclip')}</span><span>${escape(item.name)}</span>${icon('external', 12)}</button>`;
  }

  function render() {
    for (const [version, layout] of Object.entries(layouts)) $(layout.view).hidden = state.version !== version;
    $('.page-footer').hidden = ['new-1', 'new-1-description', 'new-2', '1', '1-fix'].includes(state.version);
    const layout = layouts[state.version];
    $('.skip-link').href = state.version === '1' ? '#goal-list' : layout.view;
    if (layout.renderer) $(layout.view).innerHTML = window[layout.renderer].render({ goals, selected: state.selected, expandedGoals: state.fixExpandedGoals, escape, icon });
    else renderCompact();
  }

  function renderCompactDetail(goal) {
    const preferred = ['Deal velocity dashboard', 'Enterprise pipeline report', 'Root-cause chat'];
    const previews = goal.id === 'deals' ? preferred.map(name => goal.references.find(item => item.name === name)).filter(Boolean) : goal.references.slice(0, 3);
    const categoryCounts = groupNames.map(category => [category, goal.references.filter(item => item.category === category).length]).filter(([, count]) => count).map(([category, count]) => `${category} ${count}`).join(' · ');
    return `<section class="goal-detail goal-inline-detail" id="goal-detail" aria-labelledby="goal-detail-heading">
      <header class="goal-inline-heading"><h2 id="goal-detail-heading">${escape(goal.subtitle)}</h2></header>
      <div class="goal-inline-grid"><div class="goal-inline-progress">
        <div class="metric-line"><span class="metric-big">${escape(goal.metric)}</span></div>
        ${window.goalProgressReview.renderMeasurement({ goal, escape, includeHeader: false })}
      </div><div class="goal-inline-context">
        <section class="owl-read"><h3>Owl’s latest read</h3><p>${escape(goal.read)}</p><p class="muted">${escape(goal.work)}</p>${goal.updated === goal.status ? '' : `<div class="detail-status"><span class="detail-updated">${escape(goal.updated)}</span></div>`}</section>
        <div class="pace-block"><div class="pace-status"><span class="detail-status-chip ${goal.statusClass}">${escape(goal.status)}</span></div><div class="pace-main">${escape(goal.pace)}</div><div class="pace-sub">${escape(goal.expected)}</div></div>
      </div></div>
      <div class="goal-inline-references"><button type="button" class="text-button goal-inline-reference-heading" data-action="open-references" data-goal="${goal.id}">References ${goal.references.length}</button><div class="goal-inline-reference-previews">${previews.map(item => referenceLink(item, goal.id)).join('')}</div><div class="goal-inline-reference-actions">${goal.references.length > 1 ? `<button class="text-button" type="button" data-action="open-references" data-goal="${goal.id}">View all ${goal.references.length}</button>` : ''}<button class="text-button" type="button" data-action="add-reference" data-goal="${goal.id}">Add in Owl Chat ${icon('external', 11)}</button></div></div>
      <div class="goal-inline-reference-footer"><p>${escape(categoryCounts)}</p><button class="text-button" type="button" data-action="open-chat" data-goal="${goal.id}">Open in Owl Chat ${icon('external', 11)}</button></div>
    </section>`;
  }

  function renderCompact() {
    $('#goal-list').innerHTML = ['renewals', 'forecast', 'deals', 'apac'].map(id => {
      const goal = goals[id];
      const expanded = id === state.selected && state.compactExpanded;
      return `<div class="compact-goal-item" role="listitem">${renderRow(goal)}${expanded ? renderCompactDetail(goal) : ''}</div>`;
    }).join('');
  }

  function selectGoal(id, { toggle = false } = {}) {
    if (!goals[id]) return;
    const focusRow = document.activeElement?.matches('[data-action="select-goal"]');
    if (state.version === '1') state.compactExpanded = !(toggle && id === state.selected && state.compactExpanded);
    if (state.version === '1-fix') {
      if (toggle && state.fixExpandedGoals.has(id)) state.fixExpandedGoals.delete(id);
      else state.fixExpandedGoals.add(id);
    }
    state.selected = id;
    render();
    if (focusRow) selectedRow()?.focus({ preventScroll: true });
    if (['1', '1-fix'].includes(state.version)) {
      selectedRow()?.scrollIntoView({ behavior: 'auto', block: 'nearest' });
    } else if (window.matchMedia('(max-width: 1000px)').matches) {
      activeDetail()?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function notify(message) {
    const toast = $('#toast');
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.hidden = false;
    toast.classList.add('visible');
    toastTimer = setTimeout(() => { toast.classList.remove('visible'); toast.hidden = true; }, 3800);
  }

  function closeDialog(dialog, restore = true) {
    const previous = modalReturnFocus.get(dialog);
    modalReturnFocus.delete(dialog);
    if (dialog.open) dialog.close();
    if (restore) {
      const replacement = previous?.dataset?.action && [...document.querySelectorAll('[data-action]')].find(node => node.getClientRects().length && node.dataset.action === previous.dataset.action && node.dataset.goal === previous.dataset.goal && node.dataset.ref === previous.dataset.ref);
      const target = previous?.isConnected && previous.getClientRects().length ? previous : replacement || selectedRow();
      target?.focus({ preventScroll: true });
    }
  }

  function showDialog(dialog, focusSelector) {
    let previous = document.activeElement;
    for (const other of [$('#references-dialog'), $('#chat-dialog')]) {
      if (other !== dialog && other.open) {
        previous = modalReturnFocus.get(other) || previous;
        closeDialog(other, false);
      }
    }
    if (!dialog.open) {
      modalReturnFocus.set(dialog, previous);
      dialog.showModal();
    }
    dialog.querySelector(focusSelector)?.focus();
  }

  function openReferences(goalId) {
    const goal = validGoal(goalId);
    $('#references-content').innerHTML = `<header class="dialog-header"><div><div class="eyebrow">${escape(goal.title)}</div><h2 id="references-title">References <span class="muted">${goal.references.length}</span></h2></div><button class="dialog-close" type="button" data-action="close-references" aria-label="Close references">${icon('close', 20)}</button></header>
      <div class="grouped-references">${groupNames.map(category => {
        const items = goal.references.filter(item => item.category === category);
        return items.length ? `<section class="reference-group"><div class="reference-category">${escape(category)} <span class="muted">${items.length}</span></div><div class="reference-links">${items.map(item => referenceLink(item, goal.id)).join('')}</div></section>` : '';
      }).join('')}</div><footer class="dialog-footer"><p class="muted">Open a reference to prepare an Owl Chat draft.</p><button class="button" type="button" data-action="add-reference" data-goal="${goal.id}">${icon('plus')} Add in Owl Chat</button></footer>`;
    $('#references-dialog').setAttribute('aria-labelledby', 'references-title');
    showDialog($('#references-dialog'), '.dialog-close');
  }

  function openChat(goalId, draft = '') {
    const goal = validGoal(goalId);
    state.chat = { goalId: goal.id, draft: String(draft), selectedReference: '', adding: false };
    renderChat();
    showDialog($('#chat-dialog'), 'textarea');
  }

  function renderChat() {
    const chat = state.chat;
    const goal = goals[chat.goalId];
    const available = library.filter(item => !goal.references.some(existing => existing.id === item.id));
    const messages = state.history[goal.id];
    $('#chat-content').innerHTML = `<header class="dialog-header"><div><div class="eyebrow">OWL CHAT</div><h2 id="chat-title">Work on this goal</h2></div><button class="dialog-close" type="button" data-action="close-chat" aria-label="Close Owl Chat">${icon('close', 20)}</button></header>
      <div class="chat-goal-context">${escape(goal.title)} ${status(goal)}</div><p class="muted">Demo conversation · changes stay in this prototype.</p>
      <div class="chat-messages" role="log" aria-live="polite">${messages.length ? messages.map(message => `<div class="chat-message ${message.role}"><div class="chat-message-meta">${message.role === 'user' ? 'You' : 'Owl'}</div><div>${escape(message.text)}</div></div>`).join('') : '<div class="chat-empty">Your goal context is ready. Review the draft below, then send when you’re ready.</div>'}</div>
      <form id="chat-form" class="chat-form"><div class="chat-composer"><label for="chat-draft" class="eyebrow">Message Owl</label><textarea id="chat-draft" name="draft" rows="4" placeholder="Ask Owl about this goal…" required>${escape(chat.draft)}</textarea></div>
      ${chat.adding ? `<div class="chat-reference-picker"><label for="reference-choice">Choose a reference to add</label><select id="reference-choice" name="reference" required><option value="">Select a reference…</option>${available.map(item => `<option value="${escape(item.id)}"${item.id === chat.selectedReference ? ' selected' : ''}>${escape(item.name)} · ${escape(item.category)}</option>`).join('')}</select>${available.length ? '' : '<p class="muted">All available references are already attached.</p>'}</div>` : ''}
      <div class="chat-actions"><button class="text-button" type="button" data-action="chat-add-reference">${icon('plus')} Add a reference</button><button class="button primary" type="submit">Send</button></div></form>`;
    $('#chat-dialog').setAttribute('aria-labelledby', 'chat-title');
    const log = $('#chat-content .chat-messages');
    log.scrollTop = log.scrollHeight;
  }

  function addReference(goalId) {
    const goal = validGoal(goalId);
    openChat(goal.id, `Add a reference to “${goal.title}”.`);
    state.chat.adding = true;
    renderChat();
    $('#reference-choice')?.focus();
  }

  function sendChat(event) {
    event.preventDefault();
    const chat = state.chat;
    const goal = goals[chat.goalId];
    const text = $('#chat-draft').value.trim();
    if (!text) return;
    const item = library.find(entry => entry.id === chat.selectedReference);
    if (chat.adding && !item) {
      notify('Choose a reference before sending.');
      $('#reference-choice')?.focus();
      return;
    }
    state.history[goal.id].push({ role: 'user', text });
    let answer;
    if (item && !goal.references.some(existing => existing.id === item.id)) {
      goal.references.push({ ...item });
      answer = `Added “${item.name}” to this goal’s references. You can open it from the overview.`;
      render();
      notify(`Added ${item.name} to ${goal.title}.`);
    } else {
      answer = { forecast: 'Forecast accuracy is 74% against a 90% target, 3 points behind pace. Review late-stage close dates and stale next steps first.', deals: 'Close time is 38 days, down from 45 and 2.5 days ahead of pace. Legal review remains the slowest stage; the open redlines are the next focus.', renewals: 'This goal is blocked while waiting for account usage data. There is no baseline yet. The next step is reviewing the missing data in the goal context.', apac: 'This goal is paused, with 0 of 6 sales roles filled. The APAC hiring reference is available for planning the next step.' }[goal.id];
    }
    state.history[goal.id].push({ role: 'assistant', text: answer });
    chat.draft = '';
    chat.selectedReference = '';
    chat.adding = false;
    renderChat();
    $('#chat-draft').focus();
  }

  function navigate(name) {
    const destination = String(name || '').toLowerCase().trim();
    if (destination === 'goals') {
      for (const dialog of [$('#references-dialog'), $('#chat-dialog')]) closeDialog(dialog, false);
      activeDetail()?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else if (['chat', 'owl chat', 'owl-chat'].includes(destination)) openChat();
    else notify(`${name} is outside this Goals prototype.`);
  }

  function handleClick(event) {
    const control = event.target.closest('[data-action]');
    if (!control) return;
    const goalId = control.dataset.goal || state.selected;
    switch (control.dataset.action) {
      case 'select-goal': selectGoal(goalId, { toggle: true }); break;
      case 'open-references': openReferences(goalId); break;
      case 'open-reference': {
        const goal = validGoal(goalId);
        const item = goal.references.find(entry => entry.id === control.dataset.ref);
        if (item) openChat(goal.id, `Review “${item.name}” for “${goal.title}”.`);
        break;
      }
      case 'add-reference': addReference(goalId); break;
      case 'chat':
      case 'open-chat': openChat(goalId, control.dataset.draft || ''); break;
      case 'close-references': closeDialog($('#references-dialog')); break;
      case 'close-chat': closeDialog($('#chat-dialog')); break;
      case 'chat-add-reference': state.chat.adding = true; renderChat(); $('#reference-choice')?.focus(); break;
      case 'navigate': navigate(control.dataset.name || control.dataset.nav || control.textContent.trim()); break;
      case 'suggestions':
      case 'review-suggestions': openChat('deals', 'Review the suggested goals: Cut legal review time and Get managers using Pipeline Health.'); break;
      case 'suggestion': openChat('deals', `Review the suggested goal: ${control.dataset.suggestion || control.textContent.trim()}.`); break;
    }
  }

  function initialize() {
    $('#goal-list').setAttribute('role', 'list');
    $('#toast').setAttribute('role', 'status');
    $('#toast').setAttribute('aria-live', 'polite');
    render();
    document.addEventListener('click', handleClick);
    document.addEventListener('submit', event => { if (event.target.id === 'chat-form') sendChat(event); });
    document.addEventListener('input', event => { if (event.target.id === 'chat-draft' && state.chat) state.chat.draft = event.target.value; });
    document.addEventListener('change', event => {
      if (event.target.id !== 'reference-choice') return;
      state.chat.selectedReference = event.target.value;
      const item = library.find(entry => entry.id === event.target.value);
      if (item) {
        state.chat.draft = `Add “${item.name}” to “${goals[state.chat.goalId].title}”.`;
        $('#chat-draft').value = state.chat.draft;
      }
    });
    document.addEventListener('keydown', event => {
      const row = event.target.closest('[data-action="select-goal"]');
      if (!row || event.target !== row) return;
      if (['Enter', ' '].includes(event.key)) { event.preventDefault(); selectGoal(row.dataset.goal, { toggle: true }); }
      const ids = [...document.querySelectorAll(`${layouts[state.version].view} ${activeRowSelector()}`)].map(item => item.dataset.goal);
      const index = ids.indexOf(row.dataset.goal);
      const next = event.key === 'ArrowDown' ? (index + 1) % ids.length : event.key === 'ArrowUp' ? (index + ids.length - 1) % ids.length : event.key === 'Home' ? 0 : event.key === 'End' ? ids.length - 1 : -1;
      if (next >= 0) { event.preventDefault(); selectGoal(ids[next]); }
    });
    for (const dialog of [$('#references-dialog'), $('#chat-dialog')]) {
      dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(dialog); });
      dialog.addEventListener('click', event => { if (event.target === dialog) closeDialog(dialog); });
    }
    window.addEventListener('popstate', () => setVersion(versionFromUrl(), false));
  }

  window.goalPrototype = { selectGoal, openChat, openReferences, navigate, setVersion, getVersion: () => state.version };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})();
