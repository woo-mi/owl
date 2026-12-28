/* Conversation summary, message timeline and jump to latest. */
(() => {
  'use strict';
  function setupSummary(panel) {
    const icon = file => `<span class="summary-icon" aria-hidden="true"><img alt="" src="assets/summary/${file}"></span>`;
    const arrow = '<svg class="summary-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
    const connections = ['Google Calendar', 'Gmail', 'Slack'];
    const tasks = [
      ['traffic.png', 'The "ga new" connection have new...'],
      ['refresh.png', 'Should the next refresh returning user'],
      ['revenue.png', 'Approve publishing the issues'],
      ['linear.svg', 'Sign in to Linear'],
      ['hubspot.svg', 'Sign in to Hubspot and ...'],
      ['revenue.png', 'Deal follow-ups (6)'],
      ['traffic.png', 'Territory confirmations'],
      ['refresh.png', 'Churn risk'],
      ['revenue.png', 'Forecast brief'],
      ['traffic.png', 'Discount review'],
      ['refresh.png', 'Pipeline health and app adoption'],
      ['revenue.png', 'September revenue drivers'],
      ['traffic.png', 'Weekly deal progression']
    ];
    const threads = [
      'The "ga new" connection have new...',
      'Should the next refresh returning user',
      'Approve publishing the issues',
      'Sign in to Linear'
    ];
    const artifacts = [
      ['Growth − 2026-12-10: 2 actions', 'Report'],
      ['Sign in to Linear', 'Report'],
      ['Weekly Deal Progression', 'Live App'],
      ['Weekly Deal Progression', 'Live App']
    ];

    function section(id, title, count, content) {
      const expanded = id === 'tasks' || id === 'threads';
      return `<section>
        <div class="summary-section-header">
          <h3><button type="button" class="summary-heading" aria-expanded="${expanded}" aria-controls="summary-${id}">
            <span class="summary-expanded-title">${title}</span>
            <span class="summary-collapsed-title">${title} · ${count}</span>${arrow}
          </button></h3>
          ${id === 'connections' ? '<button type="button" data-tab="connections">Manage</button>' : ''}
        </div>
        <div class="summary-fold" id="summary-${id}"${expanded ? '' : ' inert'}><div>${content}</div></div>
      </section>`;
    }
    function list(id, rows, more) {
      return `<ul class="summary-list">${rows.join('')}</ul>
        <div class="summary-fold" id="summary-${id}-more" inert><div>
          <ul class="summary-list">${more.join('')}</ul>
        </div></div>
        <button class="summary-more" type="button" aria-controls="summary-${id}-more" aria-expanded="false">
          <span>Show more</span>${arrow}
        </button>`;
    }
    const taskRows = tasks.map(([file, title]) => `<li>${icon(file)}${title}</li>`);
    const threadRows = threads.map((title, i) => i < 2
      ? `<li>${icon('thread-unread.svg')}<strong>${title}</strong></li>`
      : `<li>${icon('thread.svg')}${title}</li>`);
    function artifactSection(id, title, items) {
      return section(id, title, items.length, `<ul class="summary-list">${items.map(([name]) => `<li>
        <button type="button" data-tab="artifacts">${icon('link.svg?v=2')}${name}</button>
      </li>`).join('')}</ul>`);
    }
    const template = document.createElement('template');
    template.innerHTML = `
      <h2 id="summary-title">Summary</h2>
      <div class="summary-scroll">
        ${section('connections', 'Tools', connections.length, `
          <ul class="summary-list summary-tools" aria-label="Connected tools">
            ${connections.map(name => `<li data-tool="${name}">${name}</li>`).join('')}
          </ul>`)}
        ${section('tasks', 'Action required', tasks.length, list('tasks', taskRows.slice(0, 5), taskRows.slice(5)))}
        ${section('threads', 'Recent threads', threads.length, `<ul class="summary-list">${threadRows.join('')}</ul>`)}
        ${artifactSection('chat', 'Recent artifacts', artifacts)}
      </div>`;
    panel.addEventListener('click', event => {
      const control = event.target.closest('button[aria-controls]');
      if (!control) return;
      const expand = control.getAttribute('aria-expanded') !== 'true';
      const fold = document.getElementById(control.getAttribute('aria-controls'));
      fold.inert = !expand;
      control.setAttribute('aria-expanded', String(expand));
      if (control.matches('.summary-more')) {
        control.querySelector('span').textContent = expand ? 'Show less' : 'Show more';
      }
    });
    // Restore the initial folds, Show more buttons and scroll position before each opening.
    return () => panel.replaceChildren(template.content.cloneNode(true));
  }

  function start() {
    const main = document.getElementById('main');
    const messages = document.getElementById('messages');
    const scroller = document.getElementById('chat-scroll');
    const dock = main?.querySelector('.composer-dock');
    if (!main || !messages || !scroller || !dock || document.getElementById('conversation-index-toggle')) return;
    const toggle = document.createElement('button');
    toggle.id = 'conversation-index-toggle'; toggle.className = 'conversation-index-toggle'; toggle.type = 'button';
    toggle.setAttribute('aria-controls', 'conversation-summary');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open Summary');
    toggle.title = 'Summary';
    toggle.innerHTML = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="4.5" cy="5.5" r="2"/><circle cx="4.5" cy="12.5" r="2"/><path d="M9.5 5.5h6M9.5 12.5h6"/></svg>';
    const panel = document.createElement('aside');
    panel.id = 'conversation-summary';
    panel.className = 'conversation-summary';
    panel.setAttribute('aria-labelledby', 'summary-title');
    panel.inert = true;
    const resetSummary = setupSummary(panel);
    const rail = document.createElement('nav');
    rail.className = 'conversation-index-rail'; rail.setAttribute('aria-label', 'Conversation timeline');
    const preview = document.createElement('aside');
    preview.id = 'conversation-index-preview'; preview.className = 'conversation-index-preview'; preview.hidden = true;
    preview.setAttribute('aria-label', 'Message preview');
    preview.innerHTML = '<button type="button"><strong></strong><span></span></button>';
    const previewButton = preview.querySelector('button');
    main.append(toggle, panel, rail, preview);
    const latest = document.createElement('button');
    latest.type = 'button';
    latest.className = 'jump-to-latest';
    latest.hidden = true;
    latest.setAttribute('aria-controls', scroller.id);
    latest.title = 'Jump to latest message';
    latest.innerHTML = '<span></span><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5l5 5 5-5"/></svg>';
    dock.prepend(latest);
    let messageItems = [];
    let newBatch = null;
    let returningToLatest = false;
    let entries = [], buttons = [], active = 0, previewIndex = -1;
    let refreshFrame = 0, scrollFrame = 0, closeTimer = 0;
    let localSequence = 0, pinnedId = null, pinnedScrollTop = 0, scrollIntent = false;
    const stops = new Map();
    const unavailable = () => document.body.matches('.replies-open, .workspace-open, .fullscreen-workspace-open, .workspace-page-open, .workspace-page-steady-open') || document.body.dataset.prototypeView?.endsWith('replies');
    const visible = node => Boolean(node?.isConnected && messages.contains(node) && !node.closest('[hidden]') && node.getClientRects().length);
    const inNavigator = node => node && (rail.contains(node) || preview.contains(node));
    const ignoredCopy = 'button, time, .message-meta, .sr-only, .owl-chunk-time, .clean-thread-reference, .clean-thread-footer, .new-divider, .date-stamp, .replies-date-stamp, .unfurl-reaction, .unfurl-read, .unfurl-show-more, .unfurl-card-art, .unfurl-card-domain';
    const clip = (text, length) => text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text;
    function visibleCopy(root) {
      if (!visible(root)) return '';
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const parts = [];
      while (walker.nextNode()) {
        const owner = walker.currentNode.parentElement;
        if (!owner.closest(ignoredCopy) && visible(owner)) parts.push(walker.currentNode.textContent);
      }
      return parts.join(' ').replace(/\s+/g, ' ').trim();
    }
    function collectEntries() {
      const next = [];
      const bubbleSelector = '.pen-bubble, article.assistant-message, article.user-message';
      function add(id, group, extra) {
        if (!group) return;
        const node = group.matches(bubbleSelector) ? (visible(group) ? group : null)
          : [...group.querySelectorAll(bubbleSelector)].find(visible);
        if (!node) return;
        const firstCopy = [...node.querySelectorAll('.message-copy, h1, h2, h3')].find(visible);
        const text = [visibleCopy(group), visibleCopy(extra)].filter(Boolean).join(' ');
        const headline = visibleCopy(firstCopy || node);
        if (!headline) return;
        next.push({id, node, title:clip(headline, 76), excerpt:clip(text, 240)});
      }
      for (const key of ['morning', 'revenue', 'delivery']) {
        const source = key === 'morning' ? 'tf-morning' : key === 'revenue' ? 'tf-revenue-summary' : 'tf-delivery';
        const group = messages.querySelector(`[data-pen-section="${key}"]`) || messages.querySelector(`[data-source-id="${source}"]`)?.closest('article');
        const extra = key === 'revenue' && group?.nextElementSibling?.matches('.unfurl-block') ? group.nextElementSibling : null;
        add(`assistant-${key}`, group, extra);
      }
      add('assistant-drivers', messages.querySelector('#tf-drivers-detail, .unfurl-thread-detail'));
      for (const turn of messages.querySelectorAll('.unfurl-user-turn')) {
        const source = turn.querySelector('[data-source-id]');
        if (source) add(`user-${source.dataset.sourceId}`, turn);
      }
      for (const message of messages.querySelectorAll('article[data-demo-message]')) {
        if (!message.dataset.conversationIndexId) message.dataset.conversationIndexId = `local-message-${++localSequence}`;
        add(message.dataset.conversationIndexId, message);
      }
      return next.sort((a, b) => a.node === b.node ? 0 : a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    }
    function paint() {
      buttons.forEach((button, i) => {
        const current = i === active;
        button.toggleAttribute('data-current', current);
        button.toggleAttribute('data-preview', i === previewIndex);
        button.setAttribute('aria-expanded', String(!preview.hidden && i === previewIndex));
        if (current) button.setAttribute('aria-current', 'location'); else button.removeAttribute('aria-current');
        button.tabIndex = current ? 0 : -1;
      });
    }
    function hidePreview() {
      clearTimeout(closeTimer);
      preview.hidden = true; previewIndex = -1; paint();
    }
    function positionPreview() {
      if (preview.hidden || !buttons[previewIndex]) return;
      const tick = buttons[previewIndex].getBoundingClientRect();
      const composerTop = dock.getBoundingClientRect().top || innerHeight;
      const top = Math.max(64, Math.min(tick.top + tick.height / 2 - preview.offsetHeight / 2, composerTop - preview.offsetHeight - 12));
      preview.style.top = `${top}px`;
    }
    function ensureTickVisible(index) {
      const button = buttons[index];
      if (!button) return;
      if (button.offsetTop < rail.scrollTop) rail.scrollTop = button.offsetTop;
      else if (button.offsetTop + button.offsetHeight > rail.scrollTop + rail.clientHeight) {
        rail.scrollTop = button.offsetTop + button.offsetHeight - rail.clientHeight;
      }
    }
    function showPreview(index) {
      const entry = entries[index];
      if (!entry || !visible(entry.node) || unavailable()) return;
      clearTimeout(closeTimer);
      previewIndex = index;
      preview.querySelector('strong').textContent = entry.title;
      preview.querySelector('span').textContent = entry.excerpt;
      previewButton.setAttribute('aria-label', `Jump to ${entry.title}`);
      preview.hidden = false; ensureTickVisible(index); paint(); positionPreview();
    }
    function jump(index) {
      const entry = entries[index];
      if (!entry || !visible(entry.node) || unavailable()) return;
      releaseAnchor(); hidePreview();
      pinnedId = entry.id; scrollIntent = false;
      window.dispatchEvent(new CustomEvent('clean-up-index-jump', {detail:{target:entry.node}}));
      pinnedScrollTop = scroller.scrollTop;
      active = index; paint(); queueScroll();
    }
    function syncLatest() {
      const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
      if (atBottom && newBatch) {
        newBatch.divider.dataset.seen = 'true';
        newBatch = null;
      }
      if (returningToLatest || !messageItems.length || atBottom) {
        latest.hidden = true;
        return;
      }
      let count = newBatch?.count || 0;
      if (!count) {
        const edge = dock.getBoundingClientRect().top;
        // Count only messages completely below the reading area.
        for (let i = messageItems.length - 1; i >= 0; i--) {
          if (messageItems[i].getBoundingClientRect().top < edge) break;
          count++;
        }
      }
      latest.hidden = count === 0;
      if (!count) return;
      const label = newBatch ? `${count} new ${count === 1 ? 'message' : 'messages'}`
        : count === 1 ? 'See more' : `${count} messages`;
      if (latest.firstElementChild.textContent !== label) {
        latest.firstElementChild.textContent = label;
        latest.setAttribute('aria-label', `${label}${newBatch ? '' : ' below'}. Jump to latest message`);
      }
    }
    latest.addEventListener('click', event => {
      window.dispatchEvent(new Event('clean-up-follow-latest'));
      if (event.detail === 0) document.getElementById('message-input').focus({ preventScroll: true });
    });
    function syncActive() {
      scrollFrame = 0;
      syncLatest();
      if (!entries.length || unavailable()) return;
      const shown = entries.map((entry, i) => ({...entry, i})).filter(entry => visible(entry.node));
      if (!shown.length) return;
      const pinned = shown.find(entry => entry.id === pinnedId);
      if (pinned) { active = pinned.i; paint(); positionPreview(); return; }
      const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 3;
      const line = scroller.getBoundingClientRect().top + (parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 144);
      const reached = shown.filter(entry => entry.node.getBoundingClientRect().top <= line);
      active = (atBottom ? shown.at(-1) : reached.at(-1) || shown[0]).i;
      if (!inNavigator(document.activeElement) && !rail.matches(':hover') && !preview.matches(':hover')) ensureTickVisible(active);
      paint(); positionPreview();
    }
    function queueScroll() { if (!scrollFrame) scrollFrame = requestAnimationFrame(syncActive); }
    function refresh() {
      refreshFrame = 0;
      const next = collectEntries();
      const available = next.length > 0 && !unavailable();
      // Each visible bubble and preview card counts as one message.
      const complete = !messages.dataset.playback && document.body.dataset.owlWorking !== 'true';
      messageItems = available && complete
        ? [...messages.querySelectorAll('article.message, .unfurl-card')].filter(visible) : [];
      // Count the whole NEW reply once, excluding its preview card. The divider
      // stays with the saved conversation when a thread is opened and closed.
      const divider = messageItems.length && messages.querySelector('.clean-new-divider:not([hidden]):not([data-seen])');
      newBatch = divider ? { divider, count: divider.parentElement.querySelectorAll('.pen-bubble').length } : null;
      toggle.hidden = unavailable();
      rail.hidden = !available;
      if (document.body.classList.contains('clean-up-index-ready') !== available) document.body.classList.toggle('clean-up-index-ready', available);
      if (toggle.hidden) setSummary(false);
      if (!available) hidePreview();
      const activeId = entries[active]?.id;
      const previewId = entries[previewIndex]?.id;
      entries = next;
      active = Math.max(0, entries.findIndex(entry => entry.id === activeId));
      if (!entries.some(entry => entry.id === pinnedId)) pinnedId = null;
      for (const [id, stop] of stops) {
        if (!entries.some(entry => entry.id === id)) { stop.remove(); stops.delete(id); }
      }
      buttons = entries.map((entry, i) => {
        let stop = stops.get(entry.id);
        if (!stop) {
          stop = document.createElement('button'); stop.type = 'button'; stop.className = 'conversation-index-stop';
          stop.dataset.indexMessage = entry.id;
          stop.setAttribute('aria-controls', preview.id); stop.innerHTML = '<span aria-hidden="true"></span>';
          const index = () => entries.findIndex(item => item.id === entry.id);
          stop.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') showPreview(index()); });
          stop.addEventListener('focus', () => showPreview(index()));
          stop.addEventListener('click', () => jump(index()));
          stops.set(entry.id, stop);
        }
        stop.setAttribute('aria-label', `Message ${i + 1} of ${entries.length}: ${entry.title}`);
        // Leave existing buttons in place so an arrival cannot remove keyboard focus.
        if (rail.children[i] !== stop) rail.insertBefore(stop, rail.children[i] || null);
        return stop;
      });
      previewIndex = entries.findIndex(entry => entry.id === previewId);
      if (previewIndex < 0) hidePreview();
      else if (!preview.hidden) {
        preview.querySelector('strong').textContent = entries[previewIndex].title;
        preview.querySelector('span').textContent = entries[previewIndex].excerpt;
      }
      paint(); queueScroll();
    }
    function queueRefresh() { if (!refreshFrame) refreshFrame = requestAnimationFrame(refresh); }
    function delayHide(event) {
      if (inNavigator(event.relatedTarget)) return;
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => {
        if (!inNavigator(document.activeElement) && !rail.matches(':hover') && !preview.matches(':hover')) hidePreview();
      }, 120);
    }
    const overlay = matchMedia('(max-width: 900px)');
    const controls = () => [...panel.querySelectorAll('button')].filter(node => !node.closest('[inert]') && !node.disabled);
    let anchor;
    function releaseAnchor() { anchor = null; }
    function preserveReadingPosition() {
      if (!anchor || unavailable() || !anchor.node.isConnected) return;
      if (anchor.bottom) scroller.scrollTop = scroller.scrollHeight;
      else scroller.scrollTop += anchor.node.getBoundingClientRect().top - anchor.top;
    }
    function setSummary(open) {
      if (open === !panel.inert) return;
      hidePreview();
      releaseAnchor();
      // Keep the same message in view while text reflows beside the panel.
      if (!overlay.matches && !unavailable() && !returningToLatest && !messages.dataset.playback) {
        const line = scroller.getBoundingClientRect().top + 128;
        const node = messageItems.find(item => item.getBoundingClientRect().bottom > line);
        if (node) anchor = {
          node, top: node.getBoundingClientRect().top,
          bottom: scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop < 2
        };
      }
      panel.inert = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close Summary' : 'Open Summary');
      main.classList.toggle('is-summary-open', open);
      if (open) {
        resetSummary();
        const threads = window.CleanUpThreads?.getState() || [];
        panel.querySelectorAll('[data-thread]').forEach(button => {
          const thread = threads.find(item => item.key === button.dataset.thread);
          button.disabled = !thread;
          button.querySelector('span:last-child').textContent = thread?.title ||
            (button.dataset.thread === 'revenue' ? 'September revenue drivers' : 'Share a leadership app');
        });
      }
      if (anchor) {
        const transition = main.getAnimations().find(animation => animation.transitionProperty === 'margin-right');
        if (transition) transition.finished.then(releaseAnchor, () => {});
        else { preserveReadingPosition(); releaseAnchor(); }
      }
    }
    new ResizeObserver(preserveReadingPosition).observe(main);
    toggle.addEventListener('click', () => setSummary(panel.inert));
    toggle.addEventListener('keydown', event => {
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
      event.preventDefault();
      setSummary(true);
      controls().at(event.key === 'ArrowUp' ? -1 : 0)?.focus();
    });
    panel.addEventListener('keydown', event => moveFocus(event, controls()));
    panel.addEventListener('click', event => {
      const button = event.target.closest('[data-tab], [data-thread]');
      if (!button) return;
      toggle.focus({preventScroll:true});
      setSummary(false);
      releaseAnchor();
      if (button.dataset.tab) {
        window.MVPFullscreenWorkspace?.setTab(button.dataset.tab);
        window.MVPFullscreenWorkspace?.open();
      } else {
        window.dispatchEvent(new CustomEvent('clean-up-thread-open', {
          detail:{key:button.dataset.thread, mode:'replies', opener:toggle}
        }));
      }
    });
    function dismissOverlay(event) {
      if (!panel.inert && overlay.matches && !panel.contains(event.target) && !toggle.contains(event.target)) setSummary(false);
      if (!inNavigator(event.target)) hidePreview();
    }
    document.addEventListener('pointerdown', dismissOverlay);
    document.addEventListener('focusin', dismissOverlay);
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || (panel.inert && preview.hidden)) return;
      event.preventDefault();
      event.stopPropagation();
      if (!preview.hidden) {
        if (preview.contains(document.activeElement)) buttons[previewIndex]?.focus({preventScroll:true});
        hidePreview();
      } else {
        if (panel.contains(document.activeElement)) toggle.focus({preventScroll:true});
        setSummary(false);
      }
    });
    function moveFocus(event, controls) {
      if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const current = Math.max(0, controls.indexOf(document.activeElement));
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? controls.length - 1 : Math.max(0, Math.min(controls.length - 1, current + (event.key === 'ArrowDown' ? 1 : -1)));
      controls[index]?.focus({preventScroll: event.currentTarget === rail});
    }
    rail.addEventListener('keydown', event => moveFocus(event, buttons));
    previewButton.addEventListener('click', () => jump(previewIndex));
    rail.addEventListener('pointerleave', delayHide); rail.addEventListener('focusout', delayHide);
    preview.addEventListener('pointerleave', delayHide); preview.addEventListener('focusout', delayHide);
    preview.addEventListener('pointerenter', () => clearTimeout(closeTimer));
    scroller.addEventListener('scroll', () => {
      if (pinnedId && scrollIntent && Math.abs(scroller.scrollTop - pinnedScrollTop) > 1) pinnedId = null;
      queueScroll();
    }, {passive:true});
    for (const name of ['wheel', 'touchstart', 'pointerdown']) scroller.addEventListener(name, () => { releaseAnchor(); scrollIntent = true; }, {passive:true});
    scroller.addEventListener('keydown', event => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) { releaseAnchor(); scrollIntent = true; }
    });
    rail.addEventListener('scroll', positionPreview, {passive:true});
    window.addEventListener('clean-up-follow-latest', () => {
      releaseAnchor(); pinnedId = null; scrollIntent = false;
      // Fade the chip once instead of cycling through counts during the glide.
      returningToLatest = true;
      queueScroll();
    });
    window.addEventListener('clean-up-follow-settled', () => {
      returningToLatest = false;
      queueScroll();
    });
    window.addEventListener('resize', () => { queueScroll(); positionPreview(); });
    for (const name of ['mvp-view-change','mvp-variant-change','animation-playback-state','mvp-workspace-open','mvp-workspace-close']) window.addEventListener(name, queueRefresh);
    messages.addEventListener('animation-playback-state', queueRefresh);
    messages.addEventListener('owl-work-state', queueRefresh);
    new MutationObserver(queueRefresh).observe(messages, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['hidden']});
    new MutationObserver(queueRefresh).observe(document.body, {attributes:true, attributeFilter:['class','data-prototype-view']});
    const sizeObserver = new ResizeObserver(queueScroll);
    sizeObserver.observe(messages);
    sizeObserver.observe(dock);
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true}); else start();
})();
