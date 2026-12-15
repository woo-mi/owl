(() => {
  'use strict';

  const order = ['renewals', 'forecast', 'deals'];

  function closeTimeChart() {
    const x = day => 24 + day / 91 * 300;
    const y = value => 18 + (45 - value) * 8;
    const readings = [[0, 45], [5, 44], [12, 42], [19, 40], [25, 38]];
    return `<div class="progress-list-trend"><svg class="progress-list-chart" viewBox="0 0 332 188" role="img" aria-label="Close time measured at 45 days on October 1, 44 on October 6, 42 on October 13, 40 on October 20, and 38 on October 26. Target: 30 days by December 31.">
      <rect x="24" y="18" width="${x(27) - 24}" height="120" fill="#F7F7F8"/>
      ${[45, 40, 35, 30].map(value => `<line x1="24" x2="324" y1="${y(value)}" y2="${y(value)}" stroke="#E8E8EB"/><text x="0" y="${y(value) + 4}" fill="#777982" font-size="11">${value}</text>`).join('')}
      <path d="M24 18L324 138" fill="none" stroke="#B2B4BC" stroke-width="1.2" stroke-dasharray="4 4"/>
      <line x1="${x(27)}" x2="${x(27)}" y1="4" y2="144" stroke="#C7C8CD" stroke-dasharray="3 3"/>
      <polyline points="${readings.map(([day, value]) => `${x(day)},${y(value)}`).join(' ')}" fill="none" stroke="#18191C" stroke-width="2" stroke-linejoin="round"/>
      ${readings.map(([day, value]) => `<circle cx="${x(day)}" cy="${y(value)}" r="2.5" fill="#18191C"/>`).join('')}
      <text x="${x(27) + 8}" y="87" fill="#18191C" font-size="11" font-weight="600">38</text><text x="${x(27)}" y="157" text-anchor="middle" fill="#777982" font-size="10">Oct 28</text><text x="24" y="174" fill="#777982" font-size="10">Oct 1</text><text x="324" y="174" text-anchor="end" fill="#777982" font-size="10">Dec 31</text>
      </svg><div class="progress-list-chart-legend"><span><i></i>Measured</span><span><i class="progress-list-expected-line"></i>Expected pace</span></div></div>`;
  }

  function render({ goals, selected, escape, icon }) {
    const selectedId = goals[selected] ? selected : 'deals';
    const goal = goals[selectedId];
    const count = item => `${item.references.length} reference${item.references.length === 1 ? '' : 's'}`;
    const status = item => `<span class="progress-list-status progress-list-status-${escape(item.statusClass)}">${escape(item.status)}</span>`;
    const refCount = item => `<button type="button" class="progress-list-reference-count" data-action="open-references" data-goal="${escape(item.id)}" aria-label="View ${count(item)} for ${escape(item.title)}">${count(item)}</button>`;

    function row(item) {
      const isSelected = item.id === selectedId;
      const paused = item.id === 'apac';
      return `<div class="progress-list-row${isSelected ? ' selected' : ''}${paused ? ' progress-list-paused-row' : ''}" role="listitem" tabindex="${isSelected ? 0 : -1}" data-action="select-goal" data-goal="${escape(item.id)}" aria-label="${escape(item.title)}. ${escape(item.status)}. Select for overview."${isSelected ? ' aria-current="true"' : ''}>
        <div class="progress-list-summary"><div class="progress-list-goal-title">${escape(item.title)}</div><div class="progress-list-subtitle">${escape(item.subtitle)}${paused ? ` · ${refCount(item)}` : ''}</div>${paused ? '' : refCount(item)}</div>
        <div class="progress-list-measure">${escape(item.metric)}${paused ? '' : `<div class="progress-list-target">${escape(item.rowTarget || item.target)}</div>`}</div><div class="progress-list-row-status">${status(item)}</div><span class="progress-list-chevron">${icon('chevron', 11)}</span></div>`;
    }

    const documentIcon = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 12h8M8 16h8"/></svg>';
    const referenceLink = item => `<button type="button" class="progress-list-reference-link" data-action="open-reference" data-goal="${escape(goal.id)}" data-ref="${escape(item.id)}" aria-label="Open ${escape(item.name)} in an Owl Chat draft">${documentIcon}<span>${escape(item.name)}</span><span aria-hidden="true">↗</span></button>`;
    const read = goal.id === 'deals' ? 'Legal review is the slowest stage. Owl is chasing open redlines this week.' : `${goal.read} ${goal.work}`;
    const baseline = goal.id === 'deals' ? 'From 45 days · last measured Oct 26' : goal.baseline;
    const expected = goal.id === 'deals' ? 'Expected 40.5 days by Oct 28' : goal.expected;
    const progress = goal.id === 'deals' ? closeTimeChart() : goal.progress === undefined
      ? '<div class="progress-list-no-baseline">Progress is not measured yet.</div>'
      : `<div class="progress-list-progress-summary"><div class="progress-list-progress-track" role="progressbar" aria-label="Progress toward target" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(goal.progress)}" aria-valuetext="${escape(goal.progressLabel)}"><span style="width:${Math.max(0, Math.min(100, goal.progress))}%"></span></div><div class="progress-list-change">${escape(goal.change)}</div></div>`;

    return `<section class="progress-list-overview" aria-label="Goals overview"><div class="progress-list-portfolio"><h2>Quarter at a glance</h2><div class="progress-list-status-summary"><span class="progress-list-status progress-list-status-on-track">1 on track</span><span class="progress-list-status progress-list-status-at-risk">1 at risk</span><span class="progress-list-status progress-list-status-blocked">1 blocked</span></div></div>
      <div class="progress-list-columns" aria-hidden="true"><span>Goal</span><span>Current / target</span><span>Status</span><span></span></div><div class="progress-list-active" role="list" aria-label="Active goals">${order.map(id => row(goals[id])).join('')}</div><div class="progress-list-paused-heading">Paused <span>1</span></div><div role="list" aria-label="Paused goals">${row(goals.apac)}</div>
      <section class="progress-list-suggestions" aria-label="Suggested by Owl"><div class="progress-list-section-heading"><h3>Suggested by Owl</h3><button class="progress-list-text-button" type="button" data-action="review-suggestions">Review in chat ↗</button></div><button class="progress-list-suggestion" type="button" data-action="suggestion" data-suggestion="Cut legal review time"><span>Cut legal review time</span><small>The slowest stage in enterprise deals.</small></button><button class="progress-list-suggestion" type="button" data-action="suggestion" data-suggestion="Get managers using Pipeline Health"><span>Get managers using Pipeline Health</span><small>The app is built; usage is still mostly you.</small></button></section></section>
      <aside id="progress-list-detail" class="progress-list-detail" aria-label="Selected goal overview" aria-live="polite"><div class="progress-list-eyebrow">GOAL OVERVIEW</div><h2>${escape(goal.title)}</h2><div class="progress-list-detail-status">${status(goal)}<span>· ${escape(goal.updated)}</span></div><div class="progress-list-metric-line"><strong>${escape(goal.metric)}</strong><span>${escape(goal.target)}</span></div><p class="progress-list-baseline">${escape(baseline)}</p>${progress}
      <div class="progress-list-pace progress-list-pace-${escape(goal.statusClass)}"><p>${escape(goal.pace)}</p><span>${escape(expected)}</span></div><section class="progress-list-owl-read"><h3>Owl’s latest read</h3><p>${escape(read)}</p></section>
      <section class="progress-list-references"><div class="progress-list-section-heading"><button type="button" class="progress-list-reference-heading" data-action="open-references" data-goal="${escape(goal.id)}">References ${goal.references.length}</button><button type="button" class="progress-list-text-button" data-action="open-references" data-goal="${escape(goal.id)}">View all ${goal.references.length} ›</button></div>${goal.references.slice(0, 2).map(referenceLink).join('')}<button type="button" class="progress-list-text-button progress-list-add-reference" data-action="add-reference" data-goal="${escape(goal.id)}">${icon('plus', 12)} Add in Owl Chat ↗</button><p class="progress-list-reference-helper">References open in Owl Chat.</p></section><button type="button" class="progress-list-chat-button" data-action="open-chat" data-goal="${escape(goal.id)}">Open in Owl Chat <span aria-hidden="true">↗</span></button></aside>`;
  }

  window.goalProgressList = { render };
})();
