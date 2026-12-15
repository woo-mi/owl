(() => {
  'use strict';

  const copy = {
    renewals: {
      update: 'Owl is waiting for current account usage data before it can assess renewal health.',
      timing: 'Needs data access',
      references: ['Churn watch']
    },
    forecast: {
      update: 'Up 3 points, but late-stage deals are still slipping. Owl flagged stale next steps in your morning report.',
      references: ['Weekly forecast']
    },
    deals: {
      update: 'Close time is down 7 days. Legal review remains the slowest stage; Owl is chasing open redlines.',
      references: ['Deal velocity dashboard', 'Legal review queue']
    }
  };

  function render({ goals, escape, icon }) {
    const countLabel = goal => `${goal.references.length} reference${goal.references.length === 1 ? '' : 's'}`;
    const referenceButton = (goal, item) => `<button type="button" class="briefing-reference-link"
      data-action="open-reference" data-goal="${escape(goal.id)}" data-ref="${escape(item.id)}"
      aria-label="Open ${escape(item.name)} in an Owl Chat draft">${icon('paperclip', 12)}<span>${escape(item.name)}</span><span class="briefing-arrow" aria-hidden="true">↗</span></button>`;

    function references(goal, names) {
      const preview = names.map(name => goal.references.find(item => item.name === name)).filter(Boolean);
      if (!preview.length && goal.references.length) preview.push(goal.references[0]);
      return `<div class="briefing-references" aria-label="References for ${escape(goal.title)}">
        <button type="button" class="briefing-reference-count" data-action="open-references" data-goal="${escape(goal.id)}"
          aria-label="View ${countLabel(goal)} for ${escape(goal.title)}">References ${goal.references.length}</button>
        ${preview.map(item => referenceButton(goal, item)).join('')}
        ${goal.references.length > preview.length ? `<button type="button" class="briefing-action briefing-view-all" data-action="open-references" data-goal="${escape(goal.id)}">View all ${goal.references.length} <span aria-hidden="true">→</span></button>` : ''}
        <button type="button" class="briefing-action briefing-add-reference" data-action="add-reference" data-goal="${escape(goal.id)}"
          aria-label="Add a reference to ${escape(goal.title)} in Owl Chat">+ Add in Owl Chat <span aria-hidden="true">↗</span></button>
      </div>`;
    }

    function activeGoal(id) {
      const goal = goals[id];
      if (!goal) return '';
      const content = copy[id];
      const state = id === 'renewals' ? goal.pace.replace(' for ', ' · ') : goal.status;
      const baseline = goal.baseline.replace(/^From\s+/i, '').replace(/\s+days$/i, '');
      const target = goal.target.replace(/^target\s+/i, '').replace(/\s+days$/i, '');
      const caption = id === 'renewals' ? 'Baseline pending' : `${baseline} start → ${target} target`;
      return `<article class="briefing-row briefing-${escape(goal.statusClass)}" aria-labelledby="briefing-title-${escape(id)}">
        <span class="briefing-status-marker" aria-hidden="true"></span>
        <div class="briefing-goal-copy">
          <div class="briefing-goal-heading"><h3 id="briefing-title-${escape(id)}">${escape(goal.title)}</h3><span class="briefing-status">${escape(state)}</span></div>
          <p class="briefing-update">${escape(content.update)}</p>
          <div class="briefing-update-actions"><span class="briefing-timing">${escape(content.timing || goal.updated)}</span><button type="button" class="briefing-action briefing-open-chat" data-action="open-chat" data-goal="${escape(id)}">Open in Owl Chat <span aria-hidden="true">↗</span></button></div>
          ${references(goal, content.references)}
        </div>
        <div class="briefing-measure"><div class="briefing-metric">${escape(id === 'renewals' ? '—' : goal.metric)}</div><div class="briefing-target">${escape(caption)}</div></div>
      </article>`;
    }

    function pausedGoal() {
      const goal = goals.apac;
      if (!goal) return '';
      const preview = goal.references[0];
      return `<article class="briefing-paused-row" aria-labelledby="briefing-title-apac">
        <span class="briefing-pause-icon" aria-hidden="true"><i></i><i></i></span>
        <h3 id="briefing-title-apac">${escape(goal.title)}</h3><span class="briefing-paused-state">${escape(goal.status)}</span>
        <div class="briefing-paused-references"><button type="button" class="briefing-reference-count" data-action="open-references" data-goal="${escape(goal.id)}" aria-label="View ${countLabel(goal)} for ${escape(goal.title)}">${icon('paperclip', 12)}${countLabel(goal)}</button>${preview ? `<span class="briefing-reference-dot" aria-hidden="true">·</span>${referenceButton(goal, preview)}` : ''}</div>
        <span class="briefing-paused-metric">${escape(goal.metric.replace(' / ', ' of '))}</span>
      </article>`;
    }

    return `<div class="briefing-content">
      <header class="briefing-introduction"><h2>What changed across your goals</h2><p>One goal is ahead, one is slipping, and one is waiting for data.</p></header>
      <div class="briefing-goals">${['renewals', 'forecast', 'deals'].map(activeGoal).join('')}</div>
      ${pausedGoal()}
      <section class="briefing-suggestions" aria-labelledby="briefing-suggestions-heading">
        <div class="briefing-suggestions-heading"><h3 id="briefing-suggestions-heading">Suggested by Owl</h3><button type="button" class="briefing-action" data-action="review-suggestions">Review in Owl Chat <span aria-hidden="true">↗</span></button></div>
        <div class="briefing-suggestion-grid">
          <button type="button" class="briefing-suggestion" data-action="suggestion" data-suggestion="Cut legal review time"><span class="briefing-suggestion-title">Cut legal review time</span><span class="briefing-suggestion-reason">The slowest stage in your enterprise deals.</span></button>
          <button type="button" class="briefing-suggestion" data-action="suggestion" data-suggestion="Get managers using Pipeline Health"><span class="briefing-suggestion-title">Get managers using Pipeline Health</span><span class="briefing-suggestion-reason">The app is built; usage is still mostly you.</span></button>
        </div>
      </section>
    </div>`;
  }

  window.goalBriefing = Object.freeze({ render });
})();
