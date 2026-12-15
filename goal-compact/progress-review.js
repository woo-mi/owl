(() => {
  'use strict';

  const order = ['deals', 'forecast', 'renewals', 'apac'];
  const categoryOrder = ['Pipeline insights', 'Reviews & approvals', 'Deal coordination', 'Planning & follow-up'];

  const context = {
    deals: 'from 45 · target 30',
    forecast: 'from 71% · target 90%',
    renewals: 'No baseline · waiting for account usage data for 3 days',
    apac: 'Sales roles filled'
  };

  function chart(width = 620, compact = false) {
    const right = width - 28;
    const x = day => 26 + day / 91 * (right - 26);
    const y = value => 18 + (45 - value) * 8;
    const points = [[0, 45], [5, 44], [12, 42], [19, 40], [25, 38]];
    return `<svg class="progress-review-line-chart ${compact ? 'progress-review-chart-compact' : 'progress-review-chart-desktop'}" viewBox="0 0 ${width} 188" role="img" aria-label="Close time fell from 45 days on October 1 to 44 on October 6, 42 on October 13, 40 on October 20, and 38 on October 26. Expected pace is 40.5 days by October 28 toward a target of 30 by December 31."><rect x="26" y="18" width="${x(27) - 26}" height="120" fill="#f7f7f9"/>${[45, 40, 35, 30].map(value => `<line x1="26" y1="${y(value)}" x2="${right}" y2="${y(value)}" stroke="#e8e8eb"/><text x="0" y="${y(value) + 4}" fill="#777982" font-size="11">${value}</text>`).join('')}<path d="M26 18 L${right} 138" fill="none" stroke="#b2b4bc" stroke-width="1.2" stroke-dasharray="4 4"/><line x1="${x(27)}" y1="4" x2="${x(27)}" y2="143" stroke="#c7c8cd" stroke-dasharray="3 3"/><polyline points="${points.map(([day, value]) => `${x(day)},${y(value)}`).join(' ')}" fill="none" stroke="#18191c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${points.map(([day, value], index) => `<circle cx="${x(day)}" cy="${y(value)}" r="2.5" fill="#18191c"/>${!compact && index > 0 && index < 4 ? `<text x="${x(day)}" y="${y(value) - 8}" fill="#777982" text-anchor="middle" font-size="11">${value}</text>` : ''}`).join('')}<text x="${x(25) + 8}" y="${y(38) + 12}" font-size="12" fill="#18191c">38</text><text x="${x(27)}" y="160" text-anchor="middle" font-size="11" fill="#777982">Oct 28</text><text x="26" y="182" font-size="12" fill="#777982">Oct 1</text><text x="${right}" y="182" text-anchor="end" font-size="12" fill="#777982">Dec 31</text><text x="${compact ? width * 0.53 : 339}" y="82" font-size="12" fill="#777982">Expected pace</text><text x="${right - 2}" y="128" text-anchor="end" font-size="12" fill="#777982">Target 30</text></svg>`;
  }

  function renderMeasurement({ goal, escape, includeHeader = true, pacePlacement = 'header', expandForecastScale = false }) {
    const text = value => escape(value);
    const pace = goal.id === 'deals' ? '2.5 days ahead · expected 40.5'
      : goal.id === 'forecast' ? '3 points behind · expected 77%' : goal.pace;
    const paceLabel = `<span class="progress-review-pace progress-review-${text(goal.statusClass)}">${text(pace)}</span>`;
    const paceByExplanation = goal.id === 'forecast' && pacePlacement === 'explanation';
    const header = includeHeader ? `<div class="progress-review-metric-heading"><strong>${text(goal.metric)}</strong><div><span>${text(context[goal.id])}</span>${paceByExplanation ? '' : paceLabel}</div></div>` : '';
    if (goal.id === 'deals') return `${header}${chart()}${chart(332, true)}<p class="progress-review-check-ins">Check-ins: Oct 1 · 45 &nbsp; Oct 6 · 44 &nbsp; Oct 13 · 42 &nbsp; Oct 20 · 40 &nbsp; Oct 26 · 38</p>`;
    if (goal.id === 'forecast') {
      // Give the baseline-to-expected range more room, marking the compressed target range.
      const position = value => expandForecastScale
        ? (value <= 77 ? (value - 71) / 6 * 70 : 70 + (value - 77) / 13 * 30)
        : (value - 71) / 19 * 100;
      const scaleBreak = expandForecastScale ? '<svg class="goal-fix-scale-break" viewBox="0 0 14 14" aria-hidden="true"><path d="M5 1L1 13M13 1L9 13"/></svg>' : '';
      const explanation = '<p>Current accuracy is 3 percentage points below the expected pace.</p>';
      const explanationRow = paceByExplanation ? `<div class="progress-review-explanation-with-pace">${explanation}${paceLabel}</div>` : explanation;
      return `${header}<div class="progress-review-measurement" aria-label="Forecast accuracy: baseline 71%, current 74%, expected 77%, target 90%${expandForecastScale ? '. Scale compressed between expected and target.' : ''}"><div class="progress-review-measurement-title">Forecast accuracy</div><div class="progress-review-measurement-labels"><span>Baseline 71%</span><span>Target 90%</span></div><div class="progress-review-measurement-track"><span class="progress-review-measurement-fill" style="width:${position(74)}%"></span><span class="progress-review-current-marker" style="left:${position(74)}%"><strong>74%</strong><small>Current</small></span><span class="progress-review-expected-marker" style="left:${position(77)}%"><strong>77%</strong><small>Expected</small></span>${scaleBreak}</div>${explanationRow}</div><p class="progress-review-check-ins">Baseline 71% · Current 74% · Target 90%</p>`;
    }
    return `${header}<div class="progress-review-unmeasured"><span class="progress-review-empty-symbol" aria-hidden="true">${goal.id === 'renewals' ? '—' : 'Ⅱ'}</span><h3>${goal.id === 'renewals' ? 'Waiting for a baseline' : 'Tracking is paused'}</h3><p>${goal.id === 'renewals' ? 'Current account usage data is needed to measure renewal health.' : '0 of 6 sales roles filled. Review coverage and next steps in Owl Chat.'}</p></div>`;
  }

  function render({ goals, selected, escape, icon }) {
    const selectedId = goals[selected] ? selected : 'deals';
    const text = value => escape(value);
    const refs = goal => goal.references || [];
    const refLabel = goal => `${refs(goal).length} reference${refs(goal).length === 1 ? '' : 's'}`;
    const referenceLink = (item, goal, count = false) => `<button type="button" class="progress-review-reference-link" data-action="open-reference" data-goal="${text(goal.id)}" data-ref="${text(item.id)}" aria-label="Open ${text(item.name)} in an Owl Chat draft">${icon('paperclip', 13)}<span>${count ? `${refs(goal).length} · ` : ''}${text(item.name)}</span>${icon('external', 11)}</button>`;
    function meter(label, value, muted, aria) {
      const progress = Math.max(0, Math.min(100, Number(value) || 0));
      return `<div class="progress-review-meter${muted ? ' progress-review-meter-muted' : ''}"><div><span>${text(label)}</span><strong>${Math.round(progress)}%</strong></div><div class="progress-review-meter-track" role="progressbar" aria-label="${text(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(progress)}" aria-valuetext="${text(aria || `${Math.round(progress)}%`)}"><span style="width:${progress}%"></span></div></div>`;
    }

    function expanded(goal) {
      const preferred = ['Deal velocity dashboard', 'Enterprise pipeline report', 'Root-cause chat'];
      const previews = goal.id === 'deals' ? preferred.map(name => refs(goal).find(item => item.name === name)).filter(Boolean) : refs(goal).slice(0, 3);
      const categoryCounts = categoryOrder.map(category => [category, refs(goal).filter(item => item.category === category).length]).filter(([, count]) => count).map(([category, count]) => `${category} ${count}`).join(' · ');
      return `<section id="progress-review-detail" class="progress-review-expanded" aria-label="${text(goal.title)} overview"><div class="progress-review-overview"><div class="progress-review-chart-column">${renderMeasurement({ goal, escape })}</div><aside class="progress-review-owl-read"><h3>Owl’s read</h3><p>${text(goal.read)} ${text(goal.work)}</p><span class="progress-review-updated">${text(goal.updated)}</span><div class="progress-review-meters">${goal.progress === undefined ? '<p class="progress-review-unavailable">Improvement to target is not measured yet.</p>' : meter(goal.id === 'apac' ? 'Roles filled toward target' : 'Improvement to target', goal.progress, false, goal.progressLabel)}${meter('Quarter elapsed', 27 / 91 * 100, true, '27 of 91 days elapsed')}</div></aside></div><div class="progress-review-references"><button class="progress-review-text-button progress-review-reference-heading" type="button" data-action="open-references" data-goal="${text(goal.id)}">References ${refs(goal).length}</button><div class="progress-review-reference-previews">${previews.map(item => referenceLink(item, goal)).join('')}</div><div class="progress-review-reference-actions"><button class="progress-review-text-button" type="button" data-action="open-references" data-goal="${text(goal.id)}">View all ${refs(goal).length}</button><button class="progress-review-text-button" type="button" data-action="add-reference" data-goal="${text(goal.id)}">Add in Owl Chat ${icon('external', 11)}</button></div></div><div class="progress-review-reference-footer"><p>${text(categoryCounts)}</p><button class="progress-review-text-button" type="button" data-action="open-chat" data-goal="${text(goal.id)}">Open in Owl Chat ${icon('external', 11)}</button></div></section>`;
    }

    function row(goal) {
      const active = selectedId === goal.id;
      const firstRef = refs(goal)[0];
      const metric = goal.id === 'renewals' ? '—' : goal.id === 'apac' ? '0 of 6' : goal.metric;
      return `<div class="progress-review-goal"><div class="progress-review-row${active ? ' selected' : ''} progress-review-${text(goal.statusClass)}" role="listitem" tabindex="${active ? 0 : -1}" data-action="select-goal" data-goal="${text(goal.id)}" aria-label="${text(goal.title)}. ${text(goal.status)}. ${text(goal.metric)}. ${active ? 'Overview expanded.' : 'Select to expand overview.'}"${active ? ' aria-current="true"' : ''}><span class="progress-review-chevron" aria-hidden="true">${icon('chevron', 14)}</span><span class="progress-review-status-dot" aria-hidden="true"></span><div class="progress-review-row-labels"><span class="progress-review-goal-title">${text(goal.title)}</span>${active ? '' : `<span class="progress-review-goal-context">${text(context[goal.id])}</span>`}</div>${active ? '' : `<div class="progress-review-row-reference">${firstRef ? referenceLink(firstRef, goal, true) : `<button class="progress-review-text-button" type="button" data-action="open-references" data-goal="${text(goal.id)}">${refLabel(goal)}</button>`}${firstRef ? `<span class="progress-review-reference-category">${text(firstRef.category)}${refs(goal).length > 1 ? ` · <button type="button" data-action="open-references" data-goal="${text(goal.id)}">View all ${refs(goal).length}</button>` : ''}</span>` : ''}</div><span class="progress-review-row-metric">${text(metric)}</span>`}<span class="progress-review-status">${text(goal.status)}</span>${active ? '<span class="progress-review-deadline">Due Dec 31</span>' : ''}</div>${active ? expanded(goal) : ''}</div>`;
    }

    return `<div class="progress-review-goal-list" role="list" aria-label="Goal progress reviews">${order.map(id => row(goals[id])).join('')}</div><section class="progress-review-suggestions" aria-label="Suggested by your Owl"><div class="progress-review-suggestions-heading"><h3>Suggested by your Owl</h3><button class="progress-review-text-button" type="button" data-action="review-suggestions">Open in Owl Chat ${icon('external', 11)}</button></div><div class="progress-review-suggestion-list"><button type="button" data-action="suggestion" data-suggestion="Cut legal review time"><span>Cut legal review time</span><small>The slowest stage in enterprise deals</small></button><button type="button" data-action="suggestion" data-suggestion="Get managers using Pipeline Health"><span>Get managers using Pipeline Health</span><small>The app is built, but usage is still mostly you</small></button></div></section>`;
  }

  window.goalProgressReview = { render, renderMeasurement };
})();
