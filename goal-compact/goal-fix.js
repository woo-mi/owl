(() => {
  'use strict';

  const order = ['renewals', 'forecast', 'deals', 'apac'];
  const categories = ['Pipeline insights', 'Reviews & approvals', 'Deal coordination', 'Planning & follow-up'];

  function render({ goals, selected, expanded = true, escape, icon }) {
    const selectedId = goals[selected] ? selected : 'deals';
    const text = value => escape(value);
    const references = goal => goal.references || [];
    const referenceLink = (item, goal) => `<button class="goal-fix-reference-link" type="button" data-action="open-reference" data-goal="${text(goal.id)}" data-ref="${text(item.id)}" aria-label="Open ${text(item.name)} in an Owl Chat draft">${icon('paperclip', 13)}<span>${text(item.name)}</span>${icon('external', 11)}</button>`;
    const summary = [['on-track', 'on track'], ['at-risk', 'at risk'], ['blocked', 'blocked'], ['paused', 'paused']].map(([statusClass, label]) => `<span class="goal-fix-summary-status goal-fix-${statusClass}">${order.filter(id => goals[id].statusClass === statusClass).length} ${label}</span>`).join('');

    function meter(label, value, muted = false, description) {
      const progress = Math.max(0, Math.min(100, Number(value) || 0));
      const rounded = Math.round(progress);
      return `<div class="progress-review-meter${muted ? ' progress-review-meter-muted' : ''}"><div><span>${text(label)}</span><strong>${rounded}%</strong></div><div class="progress-review-meter-track" role="progressbar" aria-label="${text(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${rounded}" aria-valuetext="${text(description || `${rounded}%`)}"><span style="width:${progress}%"></span></div></div>`;
    }

    function detail(goal) {
      const preferred = ['Deal velocity dashboard', 'Enterprise pipeline report', 'Root-cause chat'];
      const previews = goal.id === 'deals' ? preferred.map(name => references(goal).find(item => item.name === name)).filter(Boolean) : references(goal).slice(0, 3);
      const categoryCounts = categories.map(category => [category, references(goal).filter(item => item.category === category).length]).filter(([, count]) => count).map(([category, count]) => `${category} ${count}`).join(' · ');
      const measurement = window.goalProgressReview.renderMeasurement({ goal, escape, pacePlacement: goal.id === 'forecast' ? 'explanation' : 'header' });
      const improvement = goal.progress === undefined
        ? '<p class="progress-review-unavailable">Improvement to target is not measured yet.</p>'
        : meter(goal.id === 'apac' ? 'Roles filled toward target' : 'Improvement to target', goal.progress, false, goal.progressLabel);
      return `<section id="goal-fix-detail" class="goal-fix-detail" aria-label="${text(goal.title)} overview">
        <div class="goal-fix-overview">
          <div class="goal-fix-chart-column">${measurement}</div>
          <aside class="goal-fix-owl-read" aria-labelledby="goal-fix-read-heading"><h3 id="goal-fix-read-heading">Owl’s read</h3><p>${text(goal.read)} ${text(goal.work)}</p><span class="goal-fix-updated">${text(goal.updated)}</span><div class="progress-review-meters">${improvement}${meter('Quarter elapsed', 27 / 91 * 100, true, '27 of 91 days elapsed')}</div></aside>
          <aside class="goal-fix-reference-column" aria-labelledby="goal-fix-reference-heading"><h3 id="goal-fix-reference-heading"><button class="goal-fix-text-button goal-fix-reference-heading" type="button" data-action="open-references" data-goal="${text(goal.id)}">References ${references(goal).length}</button></h3><div class="goal-fix-reference-previews">${previews.map(item => referenceLink(item, goal)).join('')}</div><p class="goal-fix-reference-categories">${text(categoryCounts)}</p><div class="goal-fix-reference-actions"><button class="goal-fix-text-button" type="button" data-action="open-references" data-goal="${text(goal.id)}">View all ${references(goal).length}</button><button class="goal-fix-text-button" type="button" data-action="add-reference" data-goal="${text(goal.id)}">Add in Owl Chat ${icon('external', 11)}</button></div><button class="goal-fix-text-button goal-fix-reference-chat" type="button" data-action="open-chat" data-goal="${text(goal.id)}">Open in Owl Chat ${icon('external', 11)}</button></aside>
        </div>
      </section>`;
    }

    function row(goal) {
      const selected = goal.id === selectedId;
      const open = selected && expanded;
      const current = goal.id === 'apac' ? '0 roles' : goal.metric;
      const target = goal.target.replace(/^target /, '');
      const description = goal.subtitle ? `<span id="goal-fix-${text(goal.id)}-description" class="goal-fix-description">${text(goal.subtitle)}</span>` : '';
      const baseline = ['forecast', 'deals'].includes(goal.id) ? `<span class="goal-fix-baseline">${text(goal.baseline)}</span>` : '';
      return `<div class="goal-fix-item" role="listitem"><div class="goal-fix-row goal-fix-${text(goal.statusClass)}${open ? ' selected' : ''}" role="button" tabindex="${selected ? 0 : -1}" data-action="select-goal" data-goal="${text(goal.id)}" aria-expanded="${open}"${description ? ` aria-describedby="goal-fix-${text(goal.id)}-description"` : ''}${open ? ' aria-controls="goal-fix-detail"' : ''}${selected ? ' aria-current="true"' : ''} aria-label="${text(goal.title)}. ${text(goal.status)}. Current: ${text(current)}. Target: ${text(target)}. ${open ? 'Collapse details' : 'Expand details'}."><div class="goal-fix-row-main"><span class="goal-fix-chevron" aria-hidden="true">${icon('chevron', 14)}</span><span class="goal-fix-title">${text(goal.title)}</span></div><span class="goal-fix-row-status"><span class="goal-fix-status-label"><span class="goal-fix-status-dot" aria-hidden="true"></span>${text(goal.status)}</span>${description}</span><div class="goal-fix-current">${text(current)}${baseline}</div><div class="goal-fix-target">${text(target)}</div></div>${open ? detail(goal) : ''}</div>`;
    }

    return `<div class="goal-fix-summary" aria-label="Goal status summary">${summary}</div><div class="goal-fix-table-head" aria-hidden="true"><span class="goal-fix-header-goal">Goal</span><span class="goal-fix-header-status">Status</span><span>Current</span><span>Target</span></div><div class="goal-fix-list" role="list" aria-label="Goals">${order.map(id => row(goals[id])).join('')}</div><section class="goal-fix-suggestions" aria-labelledby="goal-fix-suggestions-heading"><div class="goal-fix-suggestions-heading"><h3 id="goal-fix-suggestions-heading">Suggested by Owl</h3><button class="goal-fix-text-button" type="button" data-action="review-suggestions">Review in chat ${icon('external', 11)}</button></div><div class="goal-fix-suggestion-list"><button type="button" data-action="suggestion" data-suggestion="Cut legal review time"><span>Cut legal review time</span><small>The slowest stage in enterprise deals.</small></button><button type="button" data-action="suggestion" data-suggestion="Get managers using Pipeline Health"><span>Get managers using Pipeline Health</span><small>The app is built; usage is still mostly you.</small></button></div></section>`;
  }

  window.goalFix = { render };
})();
