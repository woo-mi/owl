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
  // Reference timeline starts at 12.9s, when the app crossfade begins.
  // 13.05–15.0 stream intro; 15.7–18.9 type question; 20.6–24.5
  // reveal/apply four levers in order; 24.5–28.5 camera focus;
  // 28.3–30.7 type deck request; 31.4–33.3 build deck and sent preview.
  const TIMING = {
    initial: 150,
    initialStream: 1950,
    questionStart: 2800,
    questionSend: 6000,
    answer: 6900,
    bulletStart: 7700,
    applyLevers: 7900,
    leverInterval: 1000,
    leverMotion: 600,
    applied: 11600,
    cameraOut: 14600,
    deckQuestionStart: 15400,
    deckQuestionSend: 17800,
    deckReady: 18500,
    firstSlide: 18750,
    slideInterval: 250,
    finalAnswer: 19700,
    shareReady: 20400,
    repeat: 23500
  };
  const QUESTION = 'What are the highest leverage areas to focus on to help us get to our coverage target?';
  const DECK_QUESTION = 'Turn this into a deck and send it to #sales-leaders in Slack.';
  const DECK_FILENAME = 'Northwind_Q2_Forecast_Call.pptx';
  const DECK_URL = new URL(`marketing-assets/${DECK_FILENAME}`, document.currentScript.src).href;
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
    const streamCompletions = new Set();
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const state = { quarter: 'q2', levers: [0, 0, 0, 0], tab: 'simulator', manual: false, running: false, generation: 0, wisdomSet: false, visibleSlides: 4 };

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
    function camera(phase) { root.dispatchEvent(new CustomEvent('cro:camera', { detail: { phase }, bubbles: true })); }
    function removeTyping() { all('.cro-typing').forEach(element => element.remove()); }
    function stop() {
      state.generation++;
      state.running = false;
      timers.forEach(clearTimeout);
      timers.clear();
      frames.forEach(cancelAnimationFrame);
      frames.clear();
      streamCompletions.clear();
      camera('reset');
      removeTyping();
    }
    function takeControl() {
      [...streamCompletions].forEach(finish => finish());
      state.visibleSlides = 4;
      if (state.tab === 'meeting') renderDeck();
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
    function responseActions(message) {
      if (message.querySelector('.cro-response-actions')) return;
      const paths = [
        '<path d="M7 10v11H3V10h4Zm0 9h10a2 2 0 0 0 2-1.6l1-6A2 2 0 0 0 18 9h-5l1-5a2 2 0 0 0-3-2L7 10"/>',
        '<path d="M7 14V3H3v11h4Zm0-9h10a2 2 0 0 1 2 1.6l1 6A2 2 0 0 1 18 15h-5l1 5a2 2 0 0 1-3 2L7 14"/>',
        '<circle cx="18" cy="4" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="20" r="3"/><path d="m8.5 10.5 7-5m-7 8 7 5"/>',
        '<path d="m10 14 4-4m-6 7-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2-1 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(1 0)"/>',
        '<path d="M4 15v-4a8 8 0 0 1 16 0v4"/><rect x="3" y="13" width="4" height="8" rx="2"/><rect x="17" y="13" width="4" height="8" rx="2"/>',
        '<path d="M4 6h16M9 6V3h6v3M7 6v14a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V6"/>'
      ];
      const actions = document.createElement('div');
      actions.className = 'cro-response-actions';
      actions.setAttribute('aria-hidden', 'true');
      actions.innerHTML = paths.map(path => `<span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${path}</svg></span>`).join('');
      message.append(actions);
      scrollChat();
    }
    function assistantMessage(content, thought = '', actions = true) {
      removeTyping();
      const message = document.createElement('div');
      message.className = 'cro-chat-message cro-chat-answer';
      message.innerHTML = `${thought ? `<div class="cro-thought">${escapeHTML(thought)}</div>` : ''}<div class="cro-chat-answer-body">${content}</div>`;
      messages.append(message);
      if (actions) responseActions(message);
      scrollChat();
      return message;
    }
    function streamContent(container, content, duration, done) {
      const fragment = document.createElement('div');
      fragment.innerHTML = content;
      const added = [...fragment.childNodes];
      container.append(...added);
      const nodes = [];
      for (const element of added) {
        if (element.nodeType === Node.TEXT_NODE) nodes.push(element);
        else {
          const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) nodes.push(walker.currentNode);
        }
      }
      const values = nodes.map(node => node.textContent);
      const length = values.reduce((sum, value) => sum + value.length, 0);
      nodes.forEach(node => { node.textContent = ''; });
      let finished = false;
      function reveal(progress) {
        let visible = Math.floor(length * progress);
        nodes.forEach((node, index) => {
          node.textContent = values[index].slice(0, Math.max(0, visible));
          visible -= values[index].length;
        });
        scrollChat();
      }
      function finish() {
        if (finished) return;
        finished = true;
        reveal(1);
        streamCompletions.delete(finish);
        done?.();
      }
      streamCompletions.add(finish);
      animate(duration, progress => { if (!finished) reveal(progress); }, finish);
    }
    function thinking() {
      removeTyping();
      const indicator = document.createElement('div');
      indicator.className = 'cro-chat-message cro-typing';
      indicator.setAttribute('role', 'status');
      indicator.textContent = 'Thinking…';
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
          if (getComputedStyle(content).overflowY === 'visible') root.scrollTop = 0;
        }
      }
    }

    function renderChart(m) {
      const chart = find('#cro-coverage-chart');
      if (!chart) return;
      chart.setAttribute('viewBox', '0 0 520 340');
      const bottom = 306;
      const scale = 252 / Math.max(m.required, m.projected);
      const y = value => bottom - value * scale;
      const targetY = y(m.required);
      let drawing = `<title>Pipeline coverage bridge: ${millions(m.projected)}, ${m.coverage.toFixed(2)} times coverage</title><line x1="0" y1="${targetY}" x2="518" y2="${targetY}" stroke="#969da5" stroke-width="1.3" stroke-dasharray="5 4"/><text x="0" y="${targetY - 9}" fill="#687079" font-size="16">1.7x target · $${m.required.toFixed(1).replace(/\.0$/, '')}M</text><line x1="0" y1="${bottom}" x2="518" y2="${bottom}" stroke="#e3e5e6"/>`;
      const points = [{ label: 'Today', value: m.pipeline, start: 0, end: m.pipeline }, ...state.levers.map((value, index) => ({ label: ['Pull-in', 'Expansion', 'Revive', 'Partner'][index], value, start: m.pipeline + state.levers.slice(0, index).reduce((sum, item) => sum + item, 0), end: m.pipeline + state.levers.slice(0, index + 1).reduce((sum, item) => sum + item, 0) })), { label: m.added ? 'With levers' : 'Projected', value: m.projected, start: 0, end: m.projected }];
      const width = 53;
      points.forEach((point, index) => {
        const x = 10 + index * 88;
        const isTotal = index === 0 || index === points.length - 1;
        const height = Math.max(2, y(point.start) - y(point.end));
        const fill = index === 0 ? '#babec1' : index === 5 ? (m.onTarget ? '#008354' : '#969ba3') : '#2e56ef';
        if (index < points.length - 1) drawing += `<line x1="${x + width}" y1="${y(point.end)}" x2="${x + 88}" y2="${y(point.end)}" stroke="#dfe2e4" stroke-width="1.5"/>`;
        if (isTotal || point.value) drawing += `<rect x="${x}" y="${y(point.end)}" width="${width}" height="${height}" rx="4" fill="${fill}"/><text x="${x + width / 2}" y="${y(point.end) - 8}" text-anchor="middle" fill="#121617" font-size="16" font-weight="600">${isTotal ? millions(point.value) : `+${Math.round(point.value)}`}</text>`;
        drawing += `<text x="${x + width / 2}" y="328" text-anchor="middle" fill="#687079" font-size="14">${point.label}</text>`;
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
      text('#cro-coverage-caption', `Target 1.7x${m.added ? ` · was ${(m.pipeline / m.target).toFixed(2)}x` : ''}`);
      html('#cro-gap-caption', m.added ? `Before levers ${millions(m.initialGap)}` : `Pipeline needed: $${m.required.toFixed(1).replace(/\.0$/, '')}M`);
      text('#cro-coverage-status', m.onTarget ? 'On target' : 'Below target');
      text('#cro-gap-status', m.onTarget ? 'Gap closed' : m.added ? `-${millions(Math.min(m.added, m.initialGap))} so far` : 'Open gap');
      for (const selector of ['#cro-coverage-status', '#cro-gap-status']) {
        const element = find(selector);
        const positive = selector === '#cro-gap-status' ? m.added > 0 : m.onTarget;
        element?.classList.toggle('cro-positive', positive);
        element?.classList.toggle('cro-negative', !positive);
        element?.classList.toggle('is-positive', positive);
        element?.classList.toggle('is-negative', !positive);
      }
      const coverageCard = find('#cro-kpi-coverage')?.closest('.cro-kpi');
      coverageCard?.classList.toggle('is-positive', m.onTarget);
      const meter = find('#cro-coverage-meter-fill');
      if (meter) {
        meter.style.width = `${Math.min(100, m.coverage / 2 * 100)}%`;
        meter.style.backgroundColor = m.onTarget ? '#008354' : '#d9232b';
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
        element.classList.toggle('cro-positive', value > 0);
      });
      const badge = find('#cro-wisdom-badge');
      if (badge) badge.hidden = !state.wisdomSet;
      const dragHint = find('.cro-levers-hint');
      if (dragHint) dragHint.hidden = state.wisdomSet;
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
      const owners = [['Pull-in', 'J. Ortiz, VP Enterprise', 'Nov 14'], ['Expansion', 'P. Shah, VP Customer Success', 'Nov 21'], ['Revive', 'D. Kim, RVP West', 'Nov 7'], ['Partner', 'A. Brooks, Head of Partners', 'Nov 28']];
      return [
        `<div class="cro-slide-eyebrow">${label}</div><h3>Coverage today</h3><div class="cro-slide-coverage-today"><div class="cro-slide-metric-pair cro-negative"><strong>${(m.pipeline / m.target).toFixed(2)}x</strong><small>Coverage today</small></div><div class="cro-slide-metric-pair cro-slide-muted"><strong>1.7x</strong><small>Target</small></div><div class="cro-slide-pipeline"><strong>${millions(m.pipeline)}</strong><small>pipeline vs ${millions(m.target)} target</small></div></div>`,
        `<div class="cro-slide-eyebrow">${label}</div><h3>Gap to 1.7x</h3><div class="cro-slide-gap-bar"><span style="width:${Math.min(100, m.pipeline / m.required * 100)}%"></span><i></i></div><div class="cro-slide-gap-labels"><span>Pipeline ${millions(m.pipeline)}</span><span class="cro-negative">Gap ${millions(m.initialGap)}</span><span>Needed $${m.required.toFixed(1)}M</span></div>`,
        `<div class="cro-slide-eyebrow">${label}</div><h3>Top 4 levers</h3><div class="cro-slide-levers">${state.levers.map((value, index) => `<div class="cro-slide-lever"><span>${['Pull-in', 'Expansion', 'Revive', 'Partner'][index]}</span><span class="cro-slide-lever-track"><i style="width:${value / Math.max(60, ...state.levers) * 100}%"></i></span><strong>+${millions(value)}</strong></div>`).join('')}<div class="cro-slide-lever-total"><strong>Total</strong><strong class="cro-positive">${m.coverage.toFixed(2)}x coverage</strong><strong>+${millions(m.added)}</strong></div></div>`,
        `<div class="cro-slide-eyebrow">${label}</div><h3>Owners and next steps</h3><table class="cro-slide-owners"><tbody>${owners.map(owner => `<tr>${owner.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`
      ];
    }
    function renderDeck() {
      const grid = find('#cro-deck-grid');
      if (!grid) return;
      const titles = ['Coverage today', 'Gap to 1.7x', 'Top 4 levers', 'Owners and next steps'];
      grid.innerHTML = deckSlides().map((content, index) => `<article class="cro-deck-slide"${index >= state.visibleSlides ? ' hidden' : ''}><div class="cro-slide-preview">${content}<span class="cro-slide-number">${index + 1}/4</span></div><div class="cro-slide-caption"><strong>${index + 1}. ${titles[index]}</strong><span>Slide ${index + 1}</span></div></article>`).join('');
    }

    function recommendation() {
      const m = metrics();
      return `<p>Four levers close the <strong>${millions(m.initialGap)}</strong> gap:</p><ul>${m.levers.map((value, index) => `<li><strong>${escapeHTML(LEVERS[index])}:</strong> +${millions(value)}</li>`).join('')}</ul>`;
    }
    function applyRecommended(animated) {
      state.wisdomSet = true;
      const target = [...data().levers];
      if (!animated) {
        state.levers = target;
        renderMetrics();
        return;
      }
      const from = [...state.levers];
      target.forEach((value, index) => schedule(index * TIMING.leverInterval, () => {
        animate(TIMING.leverMotion, progress => {
          const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
          state.levers[index] = Math.round(from[index] + (value - from[index]) * eased);
          renderMetrics();
        });
      }));
    }
    function shareCard(scripted = false) {
      const m = metrics();
      const slack = '<svg class="cro-share-slack-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="#36C5F0" d="M5 14a2 2 0 1 1-2-2h2v2Zm1 0a2 2 0 0 1 4 0v6a2 2 0 0 1-4 0v-6Z"/><path fill="#2EB67D" d="M10 5a2 2 0 1 1 2-2v2h-2Zm0 1a2 2 0 0 1 0 4H4a2 2 0 0 1 0-4h6Z"/><path fill="#ECB22E" d="M19 10a2 2 0 1 1 2 2h-2v-2Zm-1 0a2 2 0 0 1-4 0V4a2 2 0 0 1 4 0v6Z"/><path fill="#E01E5A" d="M14 19a2 2 0 1 1-2 2v-2h2Zm0-1a2 2 0 0 1 0-4h6a2 2 0 0 1 0 4h-6Z"/></svg>';
      return `<div class="cro-share-card"${scripted ? ' data-cro-scripted-preview="true" aria-label="Simulated Slack message"' : ''}><div class="cro-share-card-header"><strong>${slack}#sales-leaders</strong><span class="cro-share-card-status">${scripted ? '✓ Sent' : 'Ready to share'}</span></div><p>Team, here’s where we stand for next quarter: ${millions(m.pipeline)} in pipeline against a ${millions(m.target)} target (${(m.pipeline / m.target).toFixed(2)}x), ~${millions(m.initialGap)} short of our 1.7x goal.</p><p>${scripted ? 'Four levers close the gap:' : 'Current scenario:'} pull-ins +${millions(state.levers[0])}, expansion +${millions(state.levers[1])}, stalled deals +${millions(state.levers[2])}, partners +${millions(state.levers[3])}. Deck attached. — Maya</p><button class="cro-share-attachment" type="button" data-cro-download><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 3h8l4 4v14H6V3Zm8 0v5h4"/></svg><span><strong>${DECK_FILENAME}</strong><small>PowerPoint · 4 slides</small></span></button></div>`;
    }
    function sharePreview() {
      assistantMessage(`<p>I prepared a four-slide deck and a message for <strong>#sales-leaders</strong>.</p>${shareCard()}`, 'Prepared for sharing', false);
    }
    function initialChat(stream = false) {
      const m = metrics();
      messages.replaceChildren();
      const content = `<p>Your <strong>CRO Cockpit</strong> is ready. Next quarter’s pipeline covers <strong>${(m.pipeline / m.target).toFixed(2)}x</strong> of the ${millions(m.target)} target, about <strong>${millions(m.initialGap)}</strong> short of 1.7x.</p><p>Open the Forecast Simulator to try a lever, or ask me where to focus first.</p>`;
      const message = assistantMessage(stream ? '' : content, 'Thought for 9 seconds', !stream);
      if (stream) {
        const body = message.querySelector('.cro-chat-answer-body');
        const completeBeforeStart = () => {
          streamCompletions.delete(completeBeforeStart);
          body.innerHTML = content;
          responseActions(message);
        };
        // Manual interaction can arrive before the delayed stream starts.
        streamCompletions.add(completeBeforeStart);
        schedule(TIMING.initial, () => {
          streamCompletions.delete(completeBeforeStart);
          streamContent(body, content, TIMING.initialStream, () => responseActions(message));
        });
      }
    }
    function resetView(stream = false) {
      state.quarter = 'q2';
      state.levers = [0, 0, 0, 0];
      state.wisdomSet = false;
      state.visibleSlides = 4;
      if (find('#cro-quarter')) find('#cro-quarter').value = 'q2';
      setDraft('');
      showTab('simulator');
      renderMetrics();
      initialChat(stream);
    }
    function reset() {
      stop();
      state.manual = false;
      resetView();
    }
    function beginStory() {
      stop();
      resetView(true);
      state.running = true;
      let leverAnswer;
      let finalAnswer;
      schedule(TIMING.questionStart, () => typeDraft(QUESTION, TIMING.questionSend - TIMING.questionStart - 100));
      schedule(TIMING.questionSend, () => { userMessage(QUESTION); thinking(); });
      schedule(TIMING.answer, () => {
        leverAnswer = assistantMessage('', 'Thought for 4 seconds', false);
        streamContent(leverAnswer.querySelector('.cro-chat-answer-body'), `<p>Four levers close the <strong>${millions(metrics().initialGap)}</strong> gap:</p>`, 500);
      });
      data().levers.forEach((value, index) => schedule(TIMING.bulletStart + index * TIMING.leverInterval, () => {
        const body = leverAnswer.querySelector('.cro-chat-answer-body');
        let list = body.querySelector('ul');
        if (!list) { list = document.createElement('ul'); body.append(list); }
        streamContent(list, `<li><strong>${escapeHTML(LEVERS[index])}:</strong> +${millions(value)}</li>`, 350);
      }));
      schedule(TIMING.applyLevers, () => applyRecommended(true));
      schedule(TIMING.applied, () => {
        camera('in');
        streamContent(leverAnswer.querySelector('.cro-chat-answer-body'), `<p>I’ve applied them to the simulator. That gets you to <strong>1.70x</strong> coverage.</p>`, 1000, () => responseActions(leverAnswer));
      });
      schedule(TIMING.cameraOut, () => camera('out'));
      schedule(TIMING.deckQuestionStart, () => typeDraft(DECK_QUESTION, TIMING.deckQuestionSend - TIMING.deckQuestionStart - 100));
      schedule(TIMING.deckQuestionSend, () => { userMessage(DECK_QUESTION); thinking(); });
      schedule(TIMING.deckReady, () => {
        state.visibleSlides = 0;
        showTab('meeting');
        finalAnswer = assistantMessage('', 'Thought for 6 seconds', false);
      });
      for (let index = 0; index < 4; index++) schedule(TIMING.firstSlide + index * TIMING.slideInterval, () => {
        state.visibleSlides = index + 1;
        all('.cro-deck-slide').forEach((slide, slideIndex) => { slide.hidden = slideIndex >= state.visibleSlides; });
      });
      schedule(TIMING.finalAnswer, () => streamContent(finalAnswer.querySelector('.cro-chat-answer-body'), '<p>Done. I built a 4-slide deck on the <strong>Meeting Prep</strong> tab and posted it to #sales-leaders:</p>', 650));
      schedule(TIMING.shareReady, () => {
        // This reproduces the recorded product demonstration. No external message is sent.
        finalAnswer.querySelector('.cro-chat-answer-body').insertAdjacentHTML('beforeend', shareCard(true));
        scrollChat();
      });
      schedule(TIMING.repeat, () => { if (!state.manual) beginStory(); });
    }
    function start() {
      if (state.manual) { renderMetrics(); return; }
      if (!state.running) beginStory();
    }

    function downloadDeck() {
      const anchor = document.createElement('a');
      anchor.href = DECK_URL;
      anchor.download = DECK_FILENAME;
      root.append(anchor);
      anchor.click();
      anchor.remove();
    }
    function respond(value) {
      const question = value.toLowerCase();
      if (/deck|slide|meeting|powerpoint|slack|send/.test(question)) {
        showTab('meeting');
        if (/slack|send|share/.test(question)) sharePreview();
        else assistantMessage('<p>Your four-slide forecast call deck is ready in <strong>Meeting Prep</strong>. You can download it and edit the slides.</p>');
      } else if (/reset|start over|clear.*lever/.test(question)) {
        state.levers = [0, 0, 0, 0];
        state.wisdomSet = false;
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
      state.wisdomSet = false;
      state.levers[Number(element.dataset.croLever)] = Number(element.value);
      renderMetrics();
    }));
    on(find('#cro-quarter'), 'change', event => {
      takeControl();
      state.quarter = QUARTERS[event.target.value] ? event.target.value : 'q2';
      state.levers = [0, 0, 0, 0];
      state.wisdomSet = false;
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
    on(find('#cro-export'), 'click', () => { takeControl(); downloadDeck(); });
    on(find('#cro-download-deck'), 'click', () => { takeControl(); downloadDeck(); });
    on(messages, 'click', event => { if (event.target.closest('[data-cro-download]')) { takeControl(); downloadDeck(); } });
    on(find('#cro-share'), 'click', () => { takeControl(); sharePreview(); });
    resetView();
    return Object.freeze({ start, stop, reset, destroy() { stop(); listeners.abort(); } });
  }

  window.OwlMarketingLiveApp = Object.freeze({ mount });
})();
