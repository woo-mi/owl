/* Native CRO Cockpit demo: editable forecasts, vector charts, and a repeating story. */
(() => {
  'use strict';

  const QUARTERS = {
    q2: { name: 'Q2 FY27', target: 345, pipeline: 438, levers: [60, 45, 30, 14] }
  };
  const LEVERS = [
    'Pull in deals from 2 quarters out',
    'Expansion in existing accounts',
    'Revive stalled late-stage deals',
    'Partner-sourced deals'
  ];
  const TIMING = {
    questionStart: 1800,
    questionSend: 5100,
    answer: 6500,
    applyLevers: 7600,
    leverMotion: 1800,
    applied: 9900,
    deckQuestionStart: 12200,
    deckQuestionSend: 15300,
    deckReady: 17200,
    shareReady: 20200,
    repeat: 28000
  };
  const QUESTION = 'What are the highest leverage areas to focus on to help us get to our coverage target?';
  const DECK_QUESTION = 'Turn this into a deck and prepare it for #sales-leaders in Slack.';
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const millions = value => `$${Math.round(value).toLocaleString('en-US')}M`;

  function mount(root) {
    window.OwlLiveAppView.render(root);
    const find = selector => root.querySelector(selector);
    const all = selector => [...root.querySelectorAll(selector)];
    const messages = find('#cro-chat-messages');
    const input = find('#cro-chat-input');
    const form = find('#cro-chat-form');
    const sendButton = form?.querySelector('button[type="submit"]');
    const listeners = new AbortController();
    const timers = new Set();
    const frames = new Set();
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const state = { quarter: 'q2', levers: [0, 0, 0, 0], tab: 'simulator', manual: false, running: false, generation: 0 };

    function data() { return QUARTERS[state.quarter] || QUARTERS.q2; }
    function metrics() {
      const current = data();
      const added = state.levers.reduce((sum, value) => sum + value, 0);
      const pipeline = current.pipeline + added;
      const required = current.target * 1.7;
      return { ...current, added, projected: pipeline, required, coverage: pipeline / current.target, gap: Math.max(0, Math.ceil(required - pipeline)), initialGap: Math.ceil(required - current.pipeline), onTarget: pipeline >= required };
    }
    function text(selector, value) { const element = find(selector); if (element) element.textContent = value; }
    function html(selector, value) { const element = find(selector); if (element) element.innerHTML = value; }
    function schedule(delay, callback) {
      const generation = state.generation;
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (generation === state.generation) callback();
      }, delay);
      timers.add(timer);
    }
    function animate(duration, update, done) {
      const generation = state.generation;
      const started = performance.now();
      function tick(now) {
        frames.delete(id);
        if (generation !== state.generation) return;
        const progress = reducedMotion.matches ? 1 : Math.min(1, (now - started) / duration);
        update(progress);
        if (progress < 1) { id = requestAnimationFrame(tick); frames.add(id); }
        else done?.();
      }
      let id = requestAnimationFrame(tick);
      frames.add(id);
    }
    function removeTyping() { all('.cro-typing').forEach(element => element.remove()); }
    function stop() {
      state.generation++;
      state.running = false;
      timers.forEach(clearTimeout);
      timers.clear();
      frames.forEach(cancelAnimationFrame);
      frames.clear();
      removeTyping();
    }
    function takeControl() {
      state.manual = true;
      stop();
    }
    function scrollChat() {
      if (messages) messages.scrollTop = messages.scrollHeight;
    }
    function setDraft(value) {
      if (!input) return;
      input.value = value;
      if (sendButton) sendButton.disabled = !value.trim();
    }
    function userMessage(value) {
      removeTyping();
      const message = document.createElement('div');
      message.className = 'cro-chat-message cro-chat-user';
      message.textContent = value;
      messages.append(message);
      setDraft('');
      scrollChat();
    }
    function assistantMessage(content, thought = '') {
      removeTyping();
      const message = document.createElement('div');
      message.className = 'cro-chat-message cro-chat-answer';
      message.innerHTML = `${thought ? `<div class="cro-thought">${escapeHTML(thought)}</div>` : ''}${content}`;
      messages.append(message);
      scrollChat();
    }
    function thinking() {
      removeTyping();
      const indicator = document.createElement('div');
      indicator.className = 'cro-chat-message cro-typing';
      indicator.setAttribute('role', 'status');
      indicator.setAttribute('aria-label', 'Owl is thinking');
      indicator.innerHTML = '<span></span><span></span><span></span>';
      messages.append(indicator);
      scrollChat();
    }
    function typeDraft(value, duration) {
      animate(duration, progress => setDraft(value.slice(0, Math.floor(value.length * progress))));
    }
    function showTab(tab) {
      const changed = state.tab !== tab;
      state.tab = tab;
      all('[data-cro-tab]').forEach(button => {
        const selected = button.dataset.croTab === tab;
        button.setAttribute('aria-selected', String(selected));
        button.tabIndex = selected ? 0 : -1;
        button.classList.toggle('is-active', selected);
      });
      all('[data-cro-panel]').forEach(panel => { panel.hidden = panel.dataset.croPanel !== tab; });
      if (tab === 'meeting') renderDeck();
      if (changed) {
        const content = find('.cro-main-content');
        if (content) {
          content.scrollTop = 0;
          // At the narrow breakpoint the app, rather than this pane, scrolls.
          if (getComputedStyle(content).overflowY === 'visible') find('.cro-app').scrollTop = 0;
        }
      }
    }

    function renderChart(m) {
      const chart = find('#cro-coverage-chart');
      if (!chart) return;
      const bottom = 231, top = 40;
      const ceiling = Math.max(m.required, m.projected) * 1.18;
      const y = value => bottom - value / ceiling * (bottom - top);
      const targetY = y(m.required);
      const baseColor = '#babec1', accent = m.onTarget ? '#07865b' : '#3155e9';
      let drawing = `<title>Pipeline coverage bridge: ${millions(m.projected)}, ${m.coverage.toFixed(2)} times coverage</title><line x1="20" y1="${targetY}" x2="500" y2="${targetY}" stroke="#969da5" stroke-dasharray="5 4"/><text x="20" y="${targetY - 10}" fill="#747b85" font-size="12">1.7× target · $${m.required.toFixed(1).replace(/\.0$/, '')}M</text>`;
      const points = m.added > 0
        ? [{ label: 'Today', value: m.pipeline, start: 0, end: m.pipeline }, ...state.levers.map((value, index) => ({ label: ['Pull-in', 'Expand', 'Revive', 'Partner'][index], value, start: m.pipeline + state.levers.slice(0, index).reduce((sum, item) => sum + item, 0), end: m.pipeline + state.levers.slice(0, index + 1).reduce((sum, item) => sum + item, 0) })), { label: 'Projected', value: m.projected, start: 0, end: m.projected }]
        : [{ label: 'Today', value: m.pipeline, start: 0, end: m.pipeline }, { label: 'Projected', value: m.projected, start: 0, end: m.projected }];
      const width = m.added > 0 ? 48 : 62;
      points.forEach((point, index) => {
        const x = m.added > 0 ? 26 + index * 83 : 83 + index * 280;
        const isTotal = index === 0 || index === points.length - 1;
        const height = Math.max(2, y(point.start) - y(point.end));
        const fill = index === 0 ? baseColor : (m.added === 0 ? baseColor : accent);
        if (!isTotal && index < points.length - 1) drawing += `<line x1="${x - 35}" y1="${y(point.start)}" x2="${x + width}" y2="${y(point.start)}" stroke="#c9ced4" stroke-dasharray="3 3"/>`;
        drawing += `<rect x="${x}" y="${y(point.end)}" width="${width}" height="${height}" rx="4" fill="${fill}"/><text x="${x + width / 2}" y="${y(point.end) - 8}" text-anchor="middle" fill="#1c2025" font-size="12" font-weight="600">${isTotal ? millions(point.value) : `+${Math.round(point.value)}`}</text><text x="${x + width / 2}" y="255" text-anchor="middle" fill="#747b85" font-size="11">${point.label}</text>`;
      });
      chart.innerHTML = drawing;
      chart.setAttribute('aria-label', `Pipeline ${millions(m.projected)} against a ${millions(m.required)} target; ${m.coverage.toFixed(2)} times coverage.`);
    }

    function renderMetrics() {
      const m = metrics();
      text('#cro-kpi-target', millions(m.target));
      text('#cro-kpi-pipeline', millions(m.projected));
      text('#cro-kpi-coverage', `${m.coverage.toFixed(2)}x`);
      text('#cro-kpi-gap', millions(m.gap));
      html('#cro-pipeline-caption', m.added ? `Before levers ${millions(m.pipeline)}<br><span class="cro-positive">+${millions(m.added)} from levers</span>` : `Closing in ${escapeHTML(m.name)}`);
      text('#cro-coverage-caption', `Target: 1.7x${m.added ? ` · was ${(m.pipeline / m.target).toFixed(2)}x` : ''}`);
      html('#cro-gap-caption', m.added ? `Before levers ${millions(m.initialGap)}<br><span class="cro-positive">−${millions(Math.min(m.added, m.initialGap))} so far</span>` : `Pipeline needed: $${m.required.toFixed(1).replace(/\.0$/, '')}M`);
      text('#cro-coverage-status', m.onTarget ? 'On target' : 'Below target');
      text('#cro-gap-status', m.onTarget ? 'Gap closed' : 'Open gap');
      for (const selector of ['#cro-coverage-status', '#cro-gap-status']) {
        const element = find(selector);
        element?.classList.toggle('cro-positive', m.onTarget);
        element?.classList.toggle('cro-negative', !m.onTarget);
        element?.classList.toggle('is-positive', m.onTarget);
        element?.classList.toggle('is-negative', !m.onTarget);
      }
      const coverageCard = find('#cro-kpi-coverage')?.closest('.cro-kpi');
      coverageCard?.classList.toggle('is-positive', m.onTarget);
      const meter = find('#cro-coverage-meter-fill');
      if (meter) {
        meter.style.width = `${Math.min(100, m.coverage / 1.7 * 100)}%`;
        meter.style.backgroundColor = m.onTarget ? '#07865b' : '#d9232b';
      }
      all('[data-cro-lever]').forEach(element => {
        const index = Number(element.dataset.croLever);
        element.value = String(state.levers[index]);
        element.setAttribute('value', String(state.levers[index]));
        element.style.setProperty('--cro-fill', `${state.levers[index] / Number(element.max) * 100}%`);
        element.setAttribute('aria-valuetext', `${millions(state.levers[index])} added to next-quarter pipeline`);
      });
      all('[data-cro-lever-value]').forEach(element => {
        const value = state.levers[Number(element.dataset.croLeverValue)];
        element.textContent = value ? `+${millions(value)}` : '$0';
      });
      const badge = find('#cro-wisdom-badge');
      if (badge) badge.hidden = !state.levers.every((value, index) => value === m.levers[index]);
      renderChart(m);
      if (state.tab === 'meeting') renderDeck();
      // Overview and Pipeline show the starting position, not the simulated additions.
      all('[data-cro-current-pipeline]').forEach(element => { element.textContent = millions(m.pipeline); });
      all('[data-cro-current-target]').forEach(element => { element.textContent = millions(m.target); });
      all('[data-cro-current-coverage]').forEach(element => { element.textContent = `${(m.pipeline / m.target).toFixed(2)}x`; });
      all('[data-cro-current-gap]').forEach(element => { element.textContent = millions(m.initialGap); });
    }

    function deckSlides() {
      const m = metrics();
      const label = `NORTHWIND · ${m.name.toUpperCase()} FORECAST CALL`;
      const owners = [['Pull-in', 'J. Ortiz, VP Enterprise', 'Nov 14'], ['Expansion', 'P. Shah, VP Customer Success', 'Nov 21'], ['Revive', 'D. Kim, VP West', 'Nov 14'], ['Partner', 'A. Brooks, Head of Partners', 'Nov 28']];
      return [
        `<div class="cro-slide-eyebrow">${label}</div><h3>Coverage today</h3><div class="cro-slide-coverage"><strong>${(m.pipeline / m.target).toFixed(2)}x</strong><span>/ 1.7x</span></div><div class="cro-slide-progress"><span style="width:${Math.min(100, m.pipeline / m.required * 100)}%"></span></div><p>${millions(m.pipeline)} pipeline vs ${millions(m.target)} target</p>`,
        `<div class="cro-slide-eyebrow">${label}</div><h3>Gap to 1.7x</h3><div class="cro-slide-coverage"><strong>${millions(m.initialGap)}</strong></div><div class="cro-slide-progress"><span style="width:${Math.min(100, m.pipeline / m.required * 100)}%"></span></div><p>Pipeline ${millions(m.pipeline)} · Needed ${millions(m.required)}</p>`,
        `<div class="cro-slide-eyebrow">${label}</div><h3>Top 4 levers</h3>${state.levers.map((value, index) => `<div class="cro-slide-lever"><span>${['Pull-in', 'Expansion', 'Revive', 'Partner'][index]}</span><i style="width:${value / 80 * 100}%"></i><strong>+${millions(value)}</strong></div>`).join('')}<p class="cro-positive">${m.coverage.toFixed(2)}x projected coverage</p>`,
        `<div class="cro-slide-eyebrow">${label}</div><h3>Owners and next steps</h3><table class="cro-slide-owners"><tbody>${owners.map(owner => `<tr>${owner.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`
      ];
    }
    function renderDeck() {
      const grid = find('#cro-deck-grid');
      if (!grid) return;
      const titles = ['Coverage today', 'Gap to 1.7x', 'Top 4 levers', 'Owners and next steps'];
      grid.innerHTML = deckSlides().map((content, index) => `<article class="cro-deck-slide"><div class="cro-slide-preview">${content}<span class="cro-slide-number">${index + 1}/4</span></div><div class="cro-slide-caption"><strong>${index + 1}. ${titles[index]}</strong><span>Slide ${index + 1}</span></div></article>`).join('');
    }

    function recommendation() {
      const m = metrics();
      return `<p>Four levers close the <strong>${millions(m.initialGap)}</strong> gap:</p><ul>${m.levers.map((value, index) => `<li><strong>${escapeHTML(LEVERS[index])}:</strong> +${millions(value)}</li>`).join('')}</ul>`;
    }
    function applyRecommended(animated) {
      const target = [...data().levers];
      if (!animated || reducedMotion.matches) {
        state.levers = target;
        renderMetrics();
        return;
      }
      const from = [...state.levers];
      animate(TIMING.leverMotion, progress => {
        const eased = 1 - Math.pow(1 - progress, 3);
        state.levers = target.map((value, index) => Math.round(from[index] + (value - from[index]) * eased));
        renderMetrics();
      });
    }
    function sharePreview() {
      const m = metrics();
      assistantMessage(`<p>I prepared a four-slide deck and a message for <strong>#sales-leaders</strong>.</p><div class="cro-share-card"><div class="cro-share-card-header"><strong>#sales-leaders</strong><span class="cro-share-card-status">Ready to share</span></div><p>Team, here’s where we stand for next quarter: ${millions(m.pipeline)} in pipeline against a ${millions(m.target)} target (${(m.pipeline / m.target).toFixed(2)}x), about ${millions(m.initialGap)} short of our 1.7x goal.</p><p>Our current scenario adds ${millions(m.added)}: pull-ins +${millions(state.levers[0])}, expansion +${millions(state.levers[1])}, stalled deals +${millions(state.levers[2])}, and partners +${millions(state.levers[3])}. Projected coverage is ${m.coverage.toFixed(2)}x. — Maya</p><button class="cro-share-attachment" type="button" data-cro-download>${deckFilename()} <small>4 slides · Download deck</small></button></div>`, 'Prepared for sharing');
    }
    function initialChat() {
      const m = metrics();
      messages.replaceChildren();
      assistantMessage(`<p>Your <strong>CRO Cockpit</strong> is ready. Next quarter’s pipeline covers <strong>${(m.pipeline / m.target).toFixed(2)}x</strong> of the ${millions(m.target)} target, about <strong>${millions(m.initialGap)} short of 1.7x.</strong></p><p>Open the Forecast Simulator to try a lever, or ask me where to focus first.</p>`, 'Thought for 9 seconds');
    }
    function resetView() {
      state.quarter = 'q2';
      state.levers = [0, 0, 0, 0];
      if (find('#cro-quarter')) find('#cro-quarter').value = 'q2';
      setDraft('');
      showTab('simulator');
      renderMetrics();
      initialChat();
    }
    function reset() {
      stop();
      state.manual = false;
      resetView();
    }
    function beginStory() {
      stop();
      resetView();
      state.running = true;
      schedule(TIMING.questionStart, () => typeDraft(QUESTION, TIMING.questionSend - TIMING.questionStart - 100));
      schedule(TIMING.questionSend, () => { userMessage(QUESTION); thinking(); });
      schedule(TIMING.answer, () => assistantMessage(recommendation(), 'Thought for 4 seconds'));
      schedule(TIMING.applyLevers, () => applyRecommended(true));
      schedule(TIMING.applied, () => assistantMessage(`<p>I’ve applied them to the simulator. That gets you to <strong>${metrics().coverage.toFixed(2)}x coverage.</strong></p>`));
      schedule(TIMING.deckQuestionStart, () => typeDraft(DECK_QUESTION, TIMING.deckQuestionSend - TIMING.deckQuestionStart - 100));
      schedule(TIMING.deckQuestionSend, () => { userMessage(DECK_QUESTION); thinking(); });
      schedule(TIMING.deckReady, () => {
        showTab('meeting');
        assistantMessage('<p>The forecast call deck is ready in <strong>Meeting Prep</strong>: coverage today, the gap, the four levers, and owners with next steps.</p>', 'Thought for 6 seconds');
      });
      schedule(TIMING.shareReady, sharePreview);
      schedule(TIMING.repeat, () => { if (!state.manual) beginStory(); });
    }
    function start() {
      if (state.manual) { renderMetrics(); return; }
      if (!state.running) beginStory();
    }

    function download(name, type, contents) {
      const url = URL.createObjectURL(new Blob([contents], { type }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = name;
      root.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    function exportForecast() {
      const m = metrics();
      const rows = [['Metric', 'Value'], ['Quarter', m.name], ['Bookings target ($M)', m.target], ['Base pipeline ($M)', m.pipeline], ['Projected pipeline ($M)', m.projected], ['Coverage', m.coverage.toFixed(2)], ['Gap to 1.7x ($M)', m.gap], ...LEVERS.map((label, index) => [label + ' ($M)', state.levers[index]])];
      download('Northwind_Forecast.csv', 'text/csv;charset=utf-8', rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\r\n'));
    }
    function deckFilename() { return `Northwind_${state.quarter.toUpperCase()}_Forecast_Call.html`; }
    function downloadDeck() {
      const styles = 'body{margin:0;background:#e9edf2;font:20px/1.45 system-ui,sans-serif;color:#17202b}main{max-width:1200px;margin:32px auto}.slide{box-sizing:border-box;position:relative;aspect-ratio:16/9;background:white;margin-bottom:32px;padding:56px;border-left:7px solid #3155e9;break-after:page}.cro-slide-eyebrow{font-size:15px;letter-spacing:.14em;color:#66717f}h3{font-size:38px;margin:18px 0 40px}.cro-slide-coverage{font-size:72px;display:flex;gap:24px;align-items:baseline}.cro-slide-coverage strong{color:#3155e9}.cro-slide-coverage span{font-size:42px;color:#9ca5ae}.cro-slide-progress{height:36px;background:#f5dce0;margin-top:24px}.cro-slide-progress span{height:100%;display:block;background:#aab3bc}.cro-slide-lever{display:flex;align-items:center;gap:16px;margin:16px 0}.cro-slide-lever span{width:120px}.cro-slide-lever i{height:20px;background:#3155e9;max-width:60%}.cro-slide-lever strong{white-space:nowrap}.cro-slide-owners{width:100%;border-collapse:collapse;font-size:20px}.cro-slide-owners td{padding:18px 12px;border-bottom:1px solid #e3e7eb}.cro-positive{color:#07865b}@media print{body{background:white}main{margin:0;max-width:none}.slide{margin:0;width:100vw;height:100vh;aspect-ratio:auto}@page{size:landscape;margin:0}}';
      const documentHTML = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Northwind ${escapeHTML(data().name)} Forecast Call</title><style>${styles}</style><main>${deckSlides().map(slide => `<section class="slide" contenteditable="true">${slide}</section>`).join('')}</main></html>`;
      download(deckFilename(), 'text/html;charset=utf-8', documentHTML);
    }
    function respond(value) {
      const question = value.toLowerCase();
      if (/deck|slide|meeting|powerpoint|slack|send/.test(question)) {
        showTab('meeting');
        if (/slack|send|share/.test(question)) sharePreview();
        else assistantMessage('<p>Your four-slide forecast call deck is ready in <strong>Meeting Prep</strong>. You can download it and edit the slides.</p>');
      } else if (/reset|start over|clear.*lever/.test(question)) {
        state.levers = [0, 0, 0, 0];
        renderMetrics();
        showTab('simulator');
        assistantMessage('<p>The levers are reset. You can explore a new forecast scenario.</p>');
      } else if (/highest|leverage|recommend|apply|close.*gap|make.*plan/.test(question)) {
        showTab('simulator');
        assistantMessage(recommendation());
        applyRecommended(false);
        assistantMessage(`<p>I’ve applied those levers. Projected pipeline is <strong>${millions(metrics().projected)}</strong>, giving you <strong>${metrics().coverage.toFixed(2)}x coverage.</strong></p>`);
      } else {
        const m = metrics();
        assistantMessage(`<p>Your current scenario has <strong>${millions(m.projected)}</strong> in pipeline against a <strong>${millions(m.target)}</strong> target: <strong>${m.coverage.toFixed(2)}x coverage.</strong> ${m.gap ? `You need ${millions(m.gap)} more pipeline to reach 1.7x.` : 'You have reached the 1.7x coverage target.'}</p><p>Ask me to apply the recommended levers or prepare a forecast deck.</p>`);
      }
    }

    const on = (element, event, callback) => element?.addEventListener(event, callback, { signal: listeners.signal });
    const tabs = all('[data-cro-tab]');
    tabs.forEach((button, index) => {
      on(button, 'click', () => { takeControl(); showTab(button.dataset.croTab); });
      on(button, 'keydown', event => {
        if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
        let nextIndex;
        if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        else return;
        event.preventDefault();
        takeControl();
        showTab(tabs[nextIndex].dataset.croTab);
        tabs[nextIndex].focus({ preventScroll: true });
      });
    });
    all('[data-cro-lever]').forEach(element => on(element, 'input', () => {
      takeControl();
      state.levers[Number(element.dataset.croLever)] = Number(element.value);
      renderMetrics();
    }));
    on(find('#cro-quarter'), 'change', event => {
      takeControl();
      state.quarter = QUARTERS[event.target.value] ? event.target.value : 'q2';
      state.levers = [0, 0, 0, 0];
      renderMetrics();
      initialChat();
    });
    on(input, 'focus', () => { if (state.running) takeControl(); });
    on(input, 'input', () => { if (state.running) takeControl(); if (sendButton) sendButton.disabled = !input.value.trim(); });
    on(input, 'keydown', event => {
      if (event.isComposing || event.keyCode === 229) return;
      if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); form.requestSubmit(); }
    });
    on(form, 'submit', event => {
      event.preventDefault();
      const value = input.value.trim();
      if (!value) return;
      takeControl();
      userMessage(value);
      respond(value);
    });
    on(find('#cro-export'), 'click', () => { takeControl(); exportForecast(); });
    on(find('#cro-download-deck'), 'click', () => { takeControl(); downloadDeck(); });
    on(messages, 'click', event => { if (event.target.closest('[data-cro-download]')) { takeControl(); downloadDeck(); } });
    on(find('#cro-share'), 'click', () => { takeControl(); sharePreview(); });
    resetView();
    return Object.freeze({ start, stop, reset, destroy() { stop(); listeners.abort(); } });
  }

  window.OwlMarketingLiveApp = Object.freeze({ mount });
})();
