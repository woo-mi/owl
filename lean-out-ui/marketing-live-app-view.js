/* Native CRO Cockpit presentation. Runtime behavior lives in marketing-live-app.js. */
(() => {
  'use strict';

  const paths = {
    chevron: '<path d="m8 10 4 4 4-4"/>',
    panel: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M10 3v18"/>',
    app: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    code: '<path d="m8 6-5 6 5 6m8-12 5 6-5 6M14 3l-4 18"/>',
    database: '<ellipse cx="12" cy="5" rx="7" ry="3"/><path d="M5 5v14c0 1.7 3.1 3 7 3s7-1.3 7-3V5M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
    history: '<path d="M3 4v5h5M3.8 8A8.5 8.5 0 1 1 3.5 15M12 7v5l3 2"/>',
    edit: '<path d="m15 4 5 5M4 20l4-1L20 7a2 2 0 0 0-3-3L5 16l-1 4Z"/>',
    chat: '<path d="M19 4H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h2v3l5-3h7a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Z"/>',
    link: '<path d="m10 14 4-4m-6 7-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m0 10a4 4 0 0 0 6 0l5-5a4 4 0 0 0-6-6l-1 1"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
    presentation: '<rect x="3" y="3" width="18" height="13" rx="1"/><path d="M12 16v5m-4 0 4-5 4 5"/>',
    upload: '<path d="M12 21V9m-4 4 4-4 4 4M4 8V4h16v4"/>',
    arrow: '<path d="M12 20V4m-6 6 6-6 6 6"/>',
    mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11v2a7 7 0 0 0 14 0v-2M12 20v2"/>',
    domain: '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="m10.5 7.5-4 8m7-8 4 8M8 18h8"/>',
    file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z"/><path d="M14 3v6h6"/>',
    more: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
    sparkle: '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>'
  };
  const icon = name => `<svg class="cro-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
  const leverNames = [
    'Pull in deals from 2 quarters out',
    'Expansion in existing accounts',
    'Revive stalled late-stage deals',
    'Partner-sourced deals'
  ];

  function render(root) {
    root.classList.add('cro-app');
    root.innerHTML = `
      <header class="cro-header">
        <div class="cro-header-left">
          <h1 id="cro-app-title" class="cro-app-name" tabindex="-1">CRO Cockpit ${icon('chevron')}</h1>
          <span class="cro-header-decoration" aria-hidden="true">${icon('panel')}</span>
        </div>
        <div class="cro-header-right">
          <div class="cro-view-switch" aria-label="App view">
            <span class="cro-view-current">${icon('app')}<span>App</span></span>
            <span class="cro-view-decoration" aria-hidden="true">${icon('code')}</span>
            <span class="cro-view-decoration" aria-hidden="true">${icon('database')}</span>
          </div>
          <div class="cro-header-actions">
            <span class="cro-header-decoration" aria-hidden="true">${icon('more')}</span>
            <span class="cro-header-decoration" aria-hidden="true">${icon('history')}</span>
            <span class="cro-header-decoration" aria-hidden="true">${icon('edit')}</span>
            <span class="cro-header-decoration" aria-hidden="true">${icon('chat')}${icon('chevron')}</span>
            <button id="cro-share" class="cro-button cro-button-outline" type="button">Share</button>
            <button id="cro-publish" class="cro-button cro-button-outline" type="button" disabled>${icon('upload')} Publish</button>
          </div>
        </div>
      </header>

      <div class="cro-body">
        <aside id="cro-chat-panel" class="cro-chat-panel" aria-label="CRO Cockpit conversation">
          <div class="cro-chat-toolbar" aria-hidden="true"><span>${icon('link')}</span><span>${icon('history')}</span><span>${icon('plus')}</span></div>
          <div id="cro-chat-messages" class="cro-chat-messages" role="log" aria-live="polite" aria-relevant="additions text"></div>
          <form id="cro-chat-form" class="cro-chat-composer">
            <textarea id="cro-chat-input" aria-label="Message CRO Cockpit" rows="2" placeholder="Type @ to reference a table, a metric or chart"></textarea>
            <div class="cro-composer-tools">
              <span class="cro-composer-decoration" aria-hidden="true">${icon('plus')}</span>
              <span class="cro-domain-pill">${icon('domain')}<span>Northwind Sales</span></span>
              <div class="cro-composer-mode" aria-label="Response mode">
                <label><input type="radio" name="cro-composer-mode" value="ask"><span>Ask</span></label>
                <label><input type="radio" name="cro-composer-mode" value="build" checked><span>Build</span></label>
              </div>
              <span class="cro-composer-spacer"></span>
              <span class="cro-composer-decoration cro-mic-decoration" aria-hidden="true">${icon('mic')}</span>
              <button class="cro-chat-send" type="submit" aria-label="Send message to CRO Cockpit">${icon('arrow')}</button>
            </div>
          </form>
        </aside>

        <main class="cro-workspace" aria-label="CRO Cockpit app">
          <div class="cro-workspace-header">
            <div class="cro-brand"><span class="cro-northwind">Northwind</span><span><strong>CRO Cockpit</strong><small>Northwind | Office of the CRO</small></span></div>
            <div class="cro-workspace-actions">
              <label class="cro-quarter-label" for="cro-quarter">Quarter</label>
              <select id="cro-quarter" aria-label="Forecast quarter">
                <option value="q2" selected>Q2 FY27 (Oct–Dec 2026) – next quarter</option>
              </select>
              <button id="cro-export" class="cro-button cro-button-outline" type="button" aria-label="Download as PowerPoint">${icon('presentation')}<span>Download as PowerPoint</span></button>
            </div>
          </div>
          <nav class="cro-tabs" role="tablist" aria-label="CRO Cockpit sections">
            <button id="cro-tab-overview" type="button" role="tab" data-cro-tab="overview" aria-selected="false" aria-controls="cro-panel-overview"><span>01</span> Overview</button>
            <button id="cro-tab-pipeline" type="button" role="tab" data-cro-tab="pipeline" aria-selected="false" aria-controls="cro-panel-pipeline"><span>02</span> Pipeline</button>
            <button id="cro-tab-simulator" type="button" role="tab" data-cro-tab="simulator" aria-selected="true" aria-controls="cro-panel-simulator"><span>03</span> Forecast Simulator</button>
            <button id="cro-tab-meeting" type="button" role="tab" data-cro-tab="meeting" aria-selected="false" aria-controls="cro-panel-meeting"><span>04</span> Meeting Prep</button>
          </nav>

          <div class="cro-main-content">
            <section id="cro-panel-simulator" class="cro-panel" data-cro-panel="simulator" role="tabpanel" aria-labelledby="cro-tab-simulator">
              <div class="cro-section-heading"><span class="cro-eyebrow">Step 3 | Forecast simulator</span><h1>Close the coverage gap</h1><p id="cro-simulator-description">Q2 FY27 target is $345M. Move a lever to see how pipeline and coverage respond.</p></div>
              <div class="cro-kpi-grid">
                <article class="cro-kpi"><h2 id="cro-target-title">Q2 bookings target</h2><strong id="cro-kpi-target">$345M</strong><p id="cro-target-period">Oct–Dec 2026</p></article>
                <article class="cro-kpi"><h2>Open pipeline</h2><strong id="cro-kpi-pipeline">$438M</strong><p id="cro-pipeline-caption">Closing in Q2 FY27</p></article>
                <article class="cro-kpi cro-coverage-kpi"><h2>Coverage</h2><strong id="cro-kpi-coverage">1.27x</strong><p id="cro-coverage-caption">Target 1.7x</p><span id="cro-coverage-status" class="cro-kpi-status is-negative">Below target</span><div class="cro-coverage-meter" aria-hidden="true"><span id="cro-coverage-meter-fill" style="width:74.7%"></span><i></i></div></article>
                <article class="cro-kpi"><h2>Gap to 1.7x coverage</h2><strong id="cro-kpi-gap">$149M</strong><p id="cro-gap-caption">Pipeline needed: $586.5M</p><span id="cro-gap-status" class="cro-kpi-status is-negative">Open gap</span></article>
              </div>
              <div class="cro-simulator-grid">
                <section class="cro-card cro-levers-card" aria-labelledby="cro-levers-heading">
                  <div class="cro-card-heading"><div><h2 id="cro-levers-heading">Levers</h2><p>Added to next-quarter pipeline</p></div><span id="cro-drag-hint" class="cro-levers-hint">Drag to adjust</span><span id="cro-wisdom-badge" class="cro-wisdom-badge" hidden>${icon('sparkle')}Set by Wisdom</span></div>
                  <div class="cro-lever-list">${leverNames.map((name, i) => `
                    <div class="cro-lever">
                      <div class="cro-lever-heading"><label for="cro-lever-${i}">${name}</label><output for="cro-lever-${i}" data-cro-lever-value="${i}">$0</output></div>
                      <input id="cro-lever-${i}" type="range" min="0" max="80" step="1" value="0" data-cro-lever="${i}" aria-label="${name}, millions of dollars">
                      <div class="cro-lever-scale"><span>$0</span><span>$80M</span></div>
                    </div>`).join('')}
                  </div>
                </section>
                <section class="cro-card cro-chart-card" aria-labelledby="cro-coverage-heading"><div class="cro-card-heading"><h2 id="cro-coverage-heading">Coverage bridge</h2><span class="cro-card-unit">Pipeline, $M</span></div><svg id="cro-coverage-chart" class="cro-coverage-chart" viewBox="0 0 520 340" role="img" aria-label="Pipeline coverage bridge"></svg></section>
              </div>
            </section>

            <section id="cro-panel-overview" class="cro-panel" data-cro-panel="overview" role="tabpanel" aria-labelledby="cro-tab-overview" hidden>
              <div class="cro-section-heading"><span class="cro-eyebrow">Step 1 | Overview</span><h1>Next quarter at a glance</h1><p>A clear view of the plan, the pipeline, and the path to coverage.</p></div>
              <div class="cro-overview-grid"><article class="cro-card cro-summary-card"><span class="cro-eyebrow" data-cro-quarter-name>Q2 FY27</span><h2 data-cro-current-target>$345M</h2><p>Bookings target · <span data-cro-quarter-period>October–December 2026</span></p></article><article class="cro-card cro-summary-card"><span class="cro-eyebrow">Starting position</span><h2 data-cro-current-coverage>1.27x</h2><p><span data-cro-current-pipeline>$438M</span> in open pipeline against a 1.7x coverage goal</p></article></div>
              <section class="cro-card cro-overview-detail"><h2>Your path to plan</h2><p>Explore four levers to bring pipeline closer to your coverage target.</p><div class="cro-priority-list">${leverNames.map((name,i)=>`<div><span class="cro-priority-number">0${i+1}</span><span>${name}</span><strong>+$${[60,45,30,14][i]}M</strong></div>`).join('')}</div><div class="cro-insight-note">The Forecast Simulator connects each lever to your coverage target.</div></section>
            </section>

            <section id="cro-panel-pipeline" class="cro-panel" data-cro-panel="pipeline" role="tabpanel" aria-labelledby="cro-tab-pipeline" hidden>
              <div class="cro-section-heading"><span class="cro-eyebrow">Step 2 | Pipeline</span><h1>Open pipeline</h1><p><span data-cro-current-pipeline>$438M</span> in opportunities closing in <span data-cro-quarter-name>Q2 FY27</span>.</p></div>
              <section class="cro-card cro-table-card"><div class="cro-card-heading"><h2>Pipeline by segment</h2><span class="cro-card-unit">Starting pipeline</span></div><table class="cro-table"><thead><tr><th>Segment</th><th>Pipeline</th><th>Share</th></tr></thead><tbody><tr><td>Enterprise Americas</td><td data-cro-segment-value="0">$168M</td><td><span class="cro-table-bar" style="--cro-bar:38.4%"></span>38.4%</td></tr><tr><td>EMEA</td><td data-cro-segment-value="1">$104M</td><td><span class="cro-table-bar" style="--cro-bar:23.7%"></span>23.7%</td></tr><tr><td>Strategic accounts</td><td data-cro-segment-value="2">$92M</td><td><span class="cro-table-bar" style="--cro-bar:21%"></span>21.0%</td></tr><tr><td>APAC</td><td data-cro-segment-value="3">$74M</td><td><span class="cro-table-bar" style="--cro-bar:16.9%"></span>16.9%</td></tr></tbody><tfoot><tr><th>Total</th><th data-cro-current-pipeline>$438M</th><th>100%</th></tr></tfoot></table></section>
              <div class="cro-insight-note">Current pipeline is <span data-cro-current-gap>$149M</span> below the coverage goal. Explore pull-ins, expansion, stalled deals, and partner opportunities in the Forecast Simulator.</div>
            </section>

            <section id="cro-panel-meeting" class="cro-panel" data-cro-panel="meeting" role="tabpanel" aria-labelledby="cro-tab-meeting" hidden>
              <div class="cro-section-heading"><span class="cro-eyebrow">Step 4 | Meeting prep</span><h1>Forecast call deck</h1><div class="cro-meeting-intro"><p>Built from the Forecast Simulator. 4 slides, ready for Monday’s forecast call.</p><div class="cro-deck-downloads"><span class="cro-deck-filename">${icon('file')}Northwind_Q2_Forecast_Call.pptx</span><button id="cro-download-deck" class="cro-button cro-button-primary" type="button">${icon('download')} Download deck</button></div></div></div>
              <div id="cro-deck-grid" class="cro-deck-grid"></div>
            </section>
          </div>
        </main>
      </div>`;
  }

  window.OwlLiveAppView = Object.freeze({ render });
})();
