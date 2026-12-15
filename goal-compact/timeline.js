(() => {
  'use strict';

  const order = ['deals', 'forecast', 'renewals', 'apac'];
  const elapsed = 27 / 91 * 100;
  const monthBreaks = [31 / 91 * 100, 61 / 91 * 100];

  function render({ goals, selected, escape, icon }) {
    const selectedId = goals[selected] ? selected : 'deals';
    const goal = goals[selectedId];
    const countLabel = item => `${item.references.length} reference${item.references.length === 1 ? '' : 's'}`;
    const referenceButton = (item, goalId) => `<button class="timeline-reference-chip" type="button" data-action="open-reference" data-goal="${escape(goalId)}" data-ref="${escape(item.id)}" aria-label="Open ${escape(item.name)} in an Owl Chat draft">${icon('paperclip', 12)}<span>${escape(item.name)}</span>${icon('external', 11)}</button>`;
    const gridLines = () => monthBreaks.map(position => `<span class="timeline-month-line" style="left:${position}%" aria-hidden="true"></span>`).join('');

    function row(item) {
      const isSelected = item.id === selectedId;
      const measured = item.id === 'deals' || item.id === 'forecast';
      const caption = item.id === 'deals'
        ? `${Math.round(item.progress)}% of improvement achieved · 2.5 days ahead`
        : item.id === 'forecast'
          ? `${Math.round(item.progress)}% of improvement achieved · 3 points behind`
          : item.id === 'renewals' ? 'Unable to measure · waiting 3 days' : 'Tracking paused';
      const measureContext = item.id === 'deals' ? 'from 45 · target 30 days'
        : item.id === 'forecast' ? 'from 71% · target 90%'
          : item.id === 'renewals' ? 'Current account usage data needed' : 'Not started';
      const checkIns = item.id === 'deals'
        ? [5, 12, 19, 25].map(day => `<span class="timeline-check-in" style="left:${day / 91 * 100}%"></span>`).join('') : '';
      return `<div class="timeline-row${isSelected ? ' selected' : ''} timeline-row-${escape(item.statusClass)}" role="listitem" tabindex="${isSelected ? 0 : -1}" data-action="select-goal" data-goal="${escape(item.id)}" aria-label="${escape(item.title)}. ${escape(item.status)}. ${escape(item.metric)}. Select for overview."${isSelected ? ' aria-current="true"' : ''}>
        <div class="timeline-goal-summary"><div class="timeline-title-line"><span class="timeline-goal-title">${escape(item.title)}</span><button class="timeline-reference-count" type="button" data-action="open-references" data-goal="${escape(item.id)}" aria-label="View ${countLabel(item)} for ${escape(item.title)}">${icon('paperclip', 11)}<span>${item.references.length}</span></button></div><div class="timeline-measure-line"><strong>${escape(item.metric)}</strong><span>${escape(measureContext)}</span></div></div>
        <div class="timeline-goal-chart">${gridLines()}<span class="timeline-today-line" aria-hidden="true"></span><div class="timeline-row-status"><span class="timeline-status-dot" aria-hidden="true"></span>${escape(item.status)}${item.id === 'renewals' ? '<span class="timeline-status-detail">· 3 days</span>' : ''}</div><div class="timeline-time-track" aria-label="${measured ? '27 of 91 quarter days elapsed. This bar represents time, not goal progress.' : item.id === 'renewals' ? 'No baseline. Progress cannot be measured.' : 'Paused. No time elapsed bar.'}">${measured ? `<span class="timeline-time-fill" style="width:${elapsed}%"></span>${checkIns}` : ''}${item.id === 'renewals' ? '<span class="timeline-blocked-marker" aria-hidden="true"></span>' : ''}</div><div class="timeline-progress-caption">${escape(caption)}</div></div>
      </div>`;
    }

    const categories = new Set(goal.references.map(item => item.category)).size;
    const previews = goal.id === 'deals'
      ? ['Deal velocity dashboard', 'Legal review queue'].map(name => goal.references.find(item => item.name === name)).filter(Boolean)
      : goal.references.slice(0, 2);
    const read = goal.id === 'deals'
      ? `${goal.read} Your Owl is chasing open redlines this week.`
      : `${goal.read} ${goal.work}`;

    return `<div class="timeline-intro"><div><h2>Quarter at a glance</h2><p>1 on track <span>·</span> 1 at risk <span>·</span> 1 blocked <span>·</span> 1 paused</p></div><span class="timeline-quarter-day">Day 27 of 91</span></div>
      <section class="timeline-chart-section" aria-label="Goal progress across the quarter"><div class="timeline-chart-scroll" tabindex="0" role="region" aria-label="Quarter timeline; scroll horizontally on smaller screens"><div class="timeline-chart-table"><div class="timeline-axis"><span class="timeline-column-label">Goal / current measure</span><div class="timeline-months"><span class="timeline-month-oct">Oct</span><span class="timeline-month-nov">Nov</span><span class="timeline-month-dec">Dec</span><span class="timeline-today-label">Today</span></div></div><div class="timeline-rows" role="list" aria-label="Goals in the quarter">${order.map(id => row(goals[id])).join('')}</div></div></div><p class="timeline-legend"><span aria-hidden="true"></span>Bar shows time elapsed in the quarter. Measures show progress toward each goal.</p></section>
      <section id="timeline-detail" class="timeline-selected-goal" aria-labelledby="timeline-selected-title"><header class="timeline-selected-heading"><div><h3 id="timeline-selected-title">${escape(goal.title)}</h3><span class="timeline-updated">${escape(goal.updated)}</span></div><button class="timeline-text-button timeline-open-chat" type="button" data-action="open-chat" data-goal="${escape(goal.id)}">Open in Owl Chat ${icon('external', 12)}</button></header><p class="timeline-owl-read">${escape(read)}</p><div class="timeline-references-heading"><div><h4>References</h4><span>${goal.references.length} · ${categories} ${categories === 1 ? 'category' : 'categories'}</span></div><button class="timeline-text-button" type="button" data-action="add-reference" data-goal="${escape(goal.id)}">${icon('plus', 12)} Add in Owl Chat ${icon('external', 11)}</button></div><div class="timeline-reference-preview"><div class="timeline-reference-chips">${previews.map(item => referenceButton(item, goal.id)).join('')}</div><button class="timeline-text-button timeline-view-all" type="button" data-action="open-references" data-goal="${escape(goal.id)}">View all ${goal.references.length} <span aria-hidden="true">→</span></button></div></section>
      <section class="timeline-suggestions" aria-label="Suggested by your Owl"><div class="timeline-suggestions-heading"><h3>Suggested by your Owl</h3><button class="timeline-text-button" type="button" data-action="review-suggestions">Review in Owl Chat ${icon('external', 11)}</button></div><div class="timeline-suggestion-links"><button type="button" data-action="suggestion" data-suggestion="Cut legal review time">Cut legal review time</button><span aria-hidden="true">·</span><button type="button" data-action="suggestion" data-suggestion="Get managers using Pipeline Health">Get managers using Pipeline Health</button></div></section>`;
  }

  window.goalTimeline = { render };
})();
