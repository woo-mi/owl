(() => {
  'use strict';

  const rows = [
    { id: 'adoption', title: 'Stronger agent adoption across customers', status: 'Not started', tone: 'not-started', current: '-', target: '-', baseline: '-', fill: 0 },
    { id: 'renewals', title: 'Protect upcoming renewals', status: 'Blocked', tone: 'blocked', current: '-', target: '-', baseline: 'No baseline', fill: 2 },
    { id: 'interfaces', title: 'Clearer product interfaces', status: 'At risk', tone: 'at-risk', current: '74%', target: '90', baseline: 'from 71%', fill: 36 },
    { id: 'reporting', title: 'Consistent customer adoption reporting', status: 'On track', tone: 'on-track', current: '38 days', target: '30', baseline: 'from 45 days', fill: 57 },
    { id: 'apac', title: 'Build APAC sales coverage', status: 'Paused', tone: 'paused', current: '0', target: '6', baseline: '-', fill: 2 }
  ];
  const rowDescriptions = {
    adoption: 'Agent usage across customers is tracked consistently, with practical ideas to improve it.',
    renewals: 'Dec 15 early afternoon: no new activity report or substantive app change since midday.',
    interfaces: 'Dec 15 early afternoon: no tracked interface change since midday.',
    reporting: 'Dec 15 early afternoon: no new activity report or substantive app change since midday.',
    apac: 'Progress is paused. Review coverage and next steps in Owl Chat.'
  };
  const expandedByView = { 'new-v1': new Set(), 'new-v1-description': new Set(), 'new-v2': new Set() };
  const disclosureAnimations = new Map();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const interfaceUpdate = 'Dec 15 early afternoon: no tracked interface change since midday. Nov 30 short-card release remains Phase 2, Nov 25 Released; neither has notes establishing production usability or rollback. ENG-24422 remains original scope, Triage/Needs Scoping, no due date, awaiting approval. Run-signals stays development true/staging false; gray-text PR39340 stays open draft and no direct open PR review requests were found. No newly validated usability improvement.';
  const rowDetails = {
    adoption: {
      change: 'This goal has not started. Agent usage across customers will be tracked consistently, with practical ideas to improve adoption.',
      task: 'Review agent adoption', timing: 'Not started', category: 'Goal context', references: []
    },
    renewals: {
      change: `${rowDescriptions.renewals} Account usage data is needed before this goal can be measured.`,
      task: 'Unblock usage data', timing: 'Needs data access', category: 'Pipeline', references: ['Churn watch']
    },
    interfaces: {
      change: interfaceUpdate,
      task: 'Product interface clarity check', timing: 'Monday at 9:00 AM', category: 'Pipeline', references: []
    },
    reporting: {
      change: rowDescriptions.reporting,
      task: 'Review adoption reporting', timing: 'Latest activity', category: 'Goal context', references: []
    },
    apac: {
      change: 'APAC sales coverage has not started, with 0 of 6 sales roles filled. Progress will continue when this goal is resumed in Owl Chat.',
      task: 'Review APAC coverage', timing: 'Paused', category: 'Planning & follow-up', references: ['APAC hiring Q&A']
    }
  };

  function renderDetail(row, escape, icon, variant) {
    if (variant !== 'new-v1' && row.id !== 'interfaces') return `<div class="new-v1-detail"><dl><div><dt>Status</dt><dd>${escape(row.status)}</dd></div><div><dt>Current</dt><dd>${escape(row.current === '-' ? 'Not measured yet' : row.current)}</dd></div><div><dt>Target</dt><dd>${escape(row.target === '-' ? 'Not measured yet' : row.target)}</dd></div>${row.baseline !== '-' ? `<div><dt>Baseline</dt><dd>${escape(row.baseline.replace(/^from /, ''))}</dd></div>` : ''}</dl></div>`;
    const detail = rowDetails[row.id];
    const labelPrefix = `${variant}-${row.id}`;
    const actions = [
      ['task', detail.task, detail.timing],
      ['references', 'References', detail.category],
      ['ask', 'Ask Owl about this goal', 'Tommy']
    ];
    return `<div class="new-v1-expanded-content">
      <section class="new-v1-change" aria-labelledby="${labelPrefix}-change-label"><h2 id="${labelPrefix}-change-label">What changed</h2><p>${escape(detail.change)}</p></section>
      <section class="new-v1-owl-actions" aria-labelledby="${labelPrefix}-actions-label"><h2 id="${labelPrefix}-actions-label">What Owl is doing</h2><div class="new-v1-action-list">${actions.map(([action, title, subtitle]) => `<button class="new-v1-action-card" type="button" data-new-v1-action="${action}" data-new-v1-goal="${row.id}"><span><span class="new-v1-action-title">${escape(title)}</span><span class="new-v1-action-subtitle">${escape(subtitle)}</span></span>${icon('chevron', 14)}</button>`).join('')}</div></section>
    </div>`;
  }

  function render({ escape, icon, variant = 'new-v1', withDescriptions = false }) {
    const expanded = expandedByView[variant];
    const descriptions = withDescriptions ? rowDescriptions : {};
    return `<div class="new-v1-content" data-new-layout="${variant}">
      <header class="new-v1-intro"><h1>What Tommy is working toward</h1><p>Growing and keeping customers through stronger adoption, protected renewals, and wider sales coverage.</p></header>
      <div class="new-v1-list" role="list" aria-label="Goals">${rows.map(row => `<div class="new-v1-item new-v1-${row.tone}" role="listitem">
        <details data-new-goal="${row.id}"${expanded.has(row.id) ? ' open' : ''}>
          <summary class="new-v1-row">
            <span class="new-v1-title"><span class="new-v1-dot-box" aria-hidden="true"><span class="new-v1-dot"></span></span><span class="new-v1-title-copy"><span>${escape(row.title)}</span>${descriptions[row.id] ? `<span class="new-v1-description">${escape(descriptions[row.id])}</span>` : ''}</span></span>
            <span class="new-v1-status">${escape(row.status)}</span>
            <span class="new-v1-progress" aria-label="Current ${escape(row.current)}, target ${escape(row.target)}${row.baseline !== '-' ? `, ${escape(row.baseline)}` : ''}">
              <span class="new-v1-values"><span class="new-v1-current">${escape(row.current)}</span><span class="new-v1-target">${escape(row.target)}</span></span>
              <span class="new-v1-track" aria-hidden="true"><span style="width:${row.fill / 110 * 100}%"></span></span>
              <span class="new-v1-baseline">${escape(row.baseline)}</span>
            </span>
            <span class="new-v1-chevron" aria-hidden="true">${icon('chevron', 14)}</span>
          </summary>
          ${renderDetail(row, escape, icon, variant)}
        </details>
      </div>`).join('')}</div>
    </div>`;
  }

  document.addEventListener('toggle', event => {
    const row = event.target;
    if (!row.matches?.('[data-new-layout] details[data-new-goal]')) return;
    const expanded = expandedByView[row.closest('[data-new-layout]').dataset.newLayout];
    if (!expanded) return;
    if (disclosureAnimations.get(row)?.target ?? row.open) expanded.add(row.dataset.newGoal);
    else expanded.delete(row.dataset.newGoal);
  }, true);

  function finishDisclosure(row, state) {
    if (disclosureAnimations.get(row) !== state) return;
    disclosureAnimations.delete(row);
    if (state.animation) {
      state.animation.onfinish = null;
      state.animation.oncancel = null;
      state.animation.cancel();
    }
    row.open = state.target;
    row.style.height = state.height;
    row.style.overflow = state.overflow;
    state.summary.removeAttribute('aria-expanded');
    state.content.inert = false;
    delete row.dataset.newV2Motion;
  }

  function animateDisclosure(row) {
    const previous = disclosureAnimations.get(row);
    const target = previous ? !previous.target : !row.open;
    const startHeight = row.getBoundingClientRect().height;
    const summary = row.querySelector(':scope > summary');
    const content = summary.nextElementSibling;
    const state = {
      target, summary, content,
      height: previous?.height ?? row.style.height,
      overflow: previous?.overflow ?? row.style.overflow,
      animation: null
    };
    disclosureAnimations.set(row, state);
    if (previous?.animation) {
      previous.animation.onfinish = null;
      previous.animation.oncancel = null;
      previous.animation.cancel();
    }
    const expanded = expandedByView['new-v2'];
    if (target) expanded.add(row.dataset.newGoal);
    else expanded.delete(row.dataset.newGoal);
    if (target) delete row.dataset.justClosed;
    else row.dataset.justClosed = '';
    summary.setAttribute('aria-expanded', String(target));
    content.inert = !target;
    row.dataset.newV2Motion = target ? 'expanding' : 'collapsing';
    // Keep the content rendered until collapse finishes, then restore native details.
    row.open = true;
    row.style.height = state.height;
    const styles = getComputedStyle(row);
    const endHeight = target ? row.getBoundingClientRect().height
      : summary.getBoundingClientRect().height + parseFloat(styles.borderTopWidth) + parseFloat(styles.borderBottomWidth);
    row.style.height = `${startHeight}px`;
    row.style.overflow = 'hidden';
    state.animation = row.animate(
      [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
      { duration: 240, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' }
    );
    state.animation.onfinish = () => finishDisclosure(row, state);
    state.animation.oncancel = () => finishDisclosure(row, state);
    state.animation.finished.then(
      () => finishDisclosure(row, state),
      () => finishDisclosure(row, state)
    );
  }

  document.addEventListener('click', event => {
    const summary = event.target.closest('[data-new-layout="new-v2"] details[data-new-goal] > summary');
    if (!summary || event.defaultPrevented || event.button !== 0) return;
    const row = summary.parentElement;
    if (reducedMotion.matches || typeof row.animate !== 'function') {
      if (row.open) row.dataset.justClosed = '';
      else delete row.dataset.justClosed;
      return;
    }
    event.preventDefault();
    animateDisclosure(row);
  });
  document.addEventListener('pointerout', event => {
    const row = event.target.closest?.('[data-new-layout="new-v2"] details[data-just-closed]');
    if (row && !row.contains(event.relatedTarget)) delete row.dataset.justClosed;
  });
  const finishDisclosures = () => {
    for (const [row, state] of disclosureAnimations) finishDisclosure(row, state);
  };
  window.addEventListener('resize', finishDisclosures);
  window.addEventListener('goal-version-change', finishDisclosures);
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) finishDisclosures(); });

  let returnFocus;
  function showAction(action, trigger) {
    const row = rows.find(item => item.id === trigger.dataset.newV1Goal);
    if (!row) return;
    const detail = rowDetails[row.id];
    const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
    let dialog = document.getElementById('new-v1-action-dialog');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'new-v1-action-dialog';
      dialog.setAttribute('aria-labelledby', 'new-v1-dialog-title');
      document.body.append(dialog);
      dialog.addEventListener('click', event => {
        if (event.target === dialog || event.target.closest('[data-new-v1-close]')) dialog.close();
      });
      dialog.addEventListener('close', () => { if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true }); });
    }
    const content = {
      task: [detail.task, `<p>${escape(detail.timing)}</p>`],
      references: ['References', `<p>${escape(detail.category)}</p>${detail.references.length ? `<ul>${detail.references.map(reference => `<li>${escape(reference)}</li>`).join('')}</ul>` : row.id === 'interfaces' ? '' : '<p class="new-v1-dialog-note">No references added yet.</p>'}`],
      ask: ['Ask Owl about this goal', `<label for="new-v1-question">Message Tommy</label><textarea id="new-v1-question" rows="4">What should we focus on next for the goal “${escape(row.title)}”?</textarea><p class="new-v1-dialog-note">Draft preview</p>`]
    }[action];
    if (!content) return;
    returnFocus = trigger;
    dialog.innerHTML = `<header class="dialog-header"><div><p>${escape(row.title)}</p><h2 id="new-v1-dialog-title">${escape(content[0])}</h2></div><button class="dialog-close" type="button" data-new-v1-close aria-label="Close">×</button></header><div class="new-v1-dialog-body">${content[1]}</div>`;
    dialog.showModal();
    dialog.querySelector(action === 'ask' ? 'textarea' : '.dialog-close').focus();
  }
  document.addEventListener('click', event => {
    const action = event.target.closest('[data-new-layout] [data-new-v1-action]');
    if (action) showAction(action.dataset.newV1Action, action);
  });
  window.addEventListener('goal-version-change', () => {
    document.getElementById('new-v1-action-dialog')?.close();
  });

  window.goalNewV1 = { render };
  window.goalNewV1Description = {
    render: context => render({ ...context, variant: 'new-v1-description', withDescriptions: true })
  };
})();
