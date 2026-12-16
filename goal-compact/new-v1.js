(() => {
  'use strict';

  const rows = [
    { id: 'adoption', title: 'Stronger agent adoption across customers', status: 'Not started', tone: 'not-started', current: '-', target: '-', baseline: '-', fill: 0 },
    { id: 'renewals', title: 'Protect upcoming renewals', status: 'Blocked', tone: 'blocked', current: '-', target: '-', baseline: 'No baseline', fill: 2 },
    { id: 'interfaces', title: 'Clearer product interfaces', status: 'At risk', tone: 'at-risk', current: '74%', target: '90', baseline: 'from 71%', fill: 36 },
    { id: 'reporting', title: 'Consistent customer adoption reporting', status: 'On track', tone: 'on-track', current: '38 days', target: '30', baseline: 'from 45 days', fill: 57 },
    { id: 'apac', title: 'Build APAC sales coverage', status: 'Paused', tone: 'paused', current: '0', target: '6', baseline: '-', fill: 2 }
  ];
  const expanded = new Set();

  function render({ escape, icon }) {
    return `<div class="new-v1-content">
      <header class="new-v1-intro"><h1>What Tommy is working toward</h1><p>Growing and keeping customers through stronger adoption, protected renewals, and wider sales coverage.</p></header>
      <div class="new-v1-list" role="list" aria-label="Goals">${rows.map(row => `<div class="new-v1-item new-v1-${row.tone}" role="listitem">
        <details data-new-goal="${row.id}"${expanded.has(row.id) ? ' open' : ''}>
          <summary class="new-v1-row">
            <span class="new-v1-title"><span class="new-v1-dot-box" aria-hidden="true"><span class="new-v1-dot"></span></span><span>${escape(row.title)}</span></span>
            <span class="new-v1-status">${escape(row.status)}</span>
            <span class="new-v1-progress" aria-label="Current ${escape(row.current)}, target ${escape(row.target)}${row.baseline !== '-' ? `, ${escape(row.baseline)}` : ''}">
              <span class="new-v1-values"><span class="new-v1-current">${escape(row.current)}</span><span class="new-v1-target">${escape(row.target)}</span></span>
              <span class="new-v1-track" aria-hidden="true"><span style="width:${row.fill / 110 * 100}%"></span></span>
              <span class="new-v1-baseline">${escape(row.baseline)}</span>
            </span>
            <span class="new-v1-chevron" aria-hidden="true">${icon('chevron', 14)}</span>
          </summary>
          <div class="new-v1-detail"><dl><div><dt>Status</dt><dd>${escape(row.status)}</dd></div><div><dt>Current</dt><dd>${escape(row.current === '-' ? 'Not measured yet' : row.current)}</dd></div><div><dt>Target</dt><dd>${escape(row.target === '-' ? 'Not measured yet' : row.target)}</dd></div>${row.baseline !== '-' ? `<div><dt>Baseline</dt><dd>${escape(row.baseline.replace(/^from /, ''))}</dd></div>` : ''}</dl></div>
        </details>
      </div>`).join('')}</div>
    </div>`;
  }

  document.addEventListener('toggle', event => {
    const row = event.target;
    if (!row.matches?.('#new-v1-view details[data-new-goal]')) return;
    if (row.open) expanded.add(row.dataset.newGoal);
    else expanded.delete(row.dataset.newGoal);
  }, true);

  window.goalNewV1 = { render };
})();
