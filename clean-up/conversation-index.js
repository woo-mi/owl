/* A chronological index of messages that have arrived in this conversation. */
(() => {
  'use strict';
  function start() {
    const main = document.getElementById('main');
    const messages = document.getElementById('messages');
    const scroller = document.getElementById('chat-scroll');
    const dock = main?.querySelector('.composer-dock');
    if (!main || !messages || !scroller || !dock || document.getElementById('conversation-index-toggle')) return;
    const toggle = document.createElement('button');
    toggle.id = 'conversation-index-toggle'; toggle.className = 'conversation-index-toggle'; toggle.type = 'button';
    toggle.setAttribute('aria-controls', 'conversation-index-menu');
    toggle.innerHTML = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="4.5" cy="5.5" r="2"/><circle cx="4.5" cy="12.5" r="2"/><path d="M9.5 5.5h6M9.5 12.5h6"/></svg>';
    const menu = document.createElement('nav');
    menu.id = 'conversation-index-menu'; menu.className = 'conversation-index-menu'; menu.hidden = true;
    menu.setAttribute('aria-label', 'Conversation index');
    const linkIcon = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m6.25 9.75 3.5-3.5m-4.5 1-1 1a2.475 2.475 0 0 0 3.5 3.5l1-1m-1.5-5.5 1-1a2.475 2.475 0 0 1 3.5 3.5l-1 1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    menu.innerHTML = `
      <section class="conversation-index-menu-section" aria-labelledby="conversation-index-connections-heading">
        <h2 id="conversation-index-connections-heading">Connections</h2>
        <div class="conversation-index-menu-connection-row">
          <span class="conversation-index-menu-connection-status"><span class="conversation-index-menu-status-dot" aria-hidden="true"></span><span><span class="conversation-index-menu-connection-count" aria-live="polite"></span><span class="conversation-index-menu-connection-pending" hidden></span></span></span>
          <button type="button" class="conversation-index-menu-manage">Manage</button>
        </div>
      </section>
      <section class="conversation-index-menu-section" aria-labelledby="conversation-index-topics-heading">
        <h2 id="conversation-index-topics-heading">Recent</h2>
        <ul class="conversation-index-menu-topic-list"></ul>
      </section>
      <section class="conversation-index-menu-section" aria-labelledby="conversation-index-artifacts-heading">
        <h2 id="conversation-index-artifacts-heading">Artifacts</h2>
        <ul class="conversation-index-menu-artifact-list">
          <li><a class="conversation-index-menu-artifact" href="https://ayush.gowisdom.ai/chat/33ac3dce-6d77-47cd-8e6b-1c049379ee6b" target="_blank" rel="noopener noreferrer">${linkIcon}<span class="conversation-index-menu-artifact-label">September Revenue Drivers</span><span class="conversation-index-menu-artifact-type">Chat</span></a></li>
          <li><a class="conversation-index-menu-artifact" href="https://ayush.gowisdom.ai/chat/33ac3dce-6d77-47cd-8e6b-1c049379ee6b" target="_blank" rel="noopener noreferrer">${linkIcon}<span class="conversation-index-menu-artifact-label">September 2024 Revenue Analysis</span><span class="conversation-index-menu-artifact-type">Chat</span></a></li>
        </ul>
      </section>`;
    const list = menu.querySelector('.conversation-index-menu-topic-list');
    const menuControls = () => [...menu.querySelectorAll('button, a[href]')].filter(node => !node.closest('[hidden]'));
    const connectionStatus = menu.querySelector('.conversation-index-menu-connection-status');
    const connectionCount = menu.querySelector('.conversation-index-menu-connection-count');
    const connectionDetail = menu.querySelector('.conversation-index-menu-connection-pending');
    const manage = menu.querySelector('.conversation-index-menu-manage');
    function updateConnections() {
      const tools = window.FullscreenWorkspaceContent?.data?.tools || [];
      const disabled = tools.filter(tool => tool.changed && !tool.enabled);
      const enabled = tools.filter(tool => !disabled.includes(tool));
      const connected = enabled.filter(tool => /^Connected(?:$|\s|[·])/i.test(tool.status));
      const connecting = enabled.filter(tool => /^Connecting/i.test(tool.status));
      const failed = enabled.filter(tool => /failed|couldn.t connect|error/i.test(tool.status));
      const attention = enabled.filter(tool => !connected.includes(tool) && !connecting.includes(tool) && !failed.includes(tool));
      const headline = [`${connected.length} connected`];
      if (failed.length) headline.push(`${failed.length} failed`);
      if (attention.length) headline.push(`${attention.length} need attention`);
      if (!failed.length && !attention.length && connecting.length) headline.push(`${connecting.length} connecting`);
      if (disabled.length) headline.push(`${disabled.length} disabled`);
      connectionCount.textContent = headline.join(' · ');
      const names = items => items.map(tool => tool.title).join(' and ');
      connectionDetail.textContent = failed.length ? `${names(failed)} couldn’t connect`
        : attention.length ? `${names(attention)} ${attention.length === 1 ? 'needs' : 'need'} attention`
        : connecting.length ? `${names(connecting)} connecting…` : '';
      connectionDetail.hidden = !connectionDetail.textContent;
      connectionStatus.classList.toggle('has-failure', failed.length + attention.length > 0);
      connectionStatus.title = tools.map(tool => `${tool.title}: ${tool.changed && !tool.enabled ? 'Disabled' : tool.status}`).join('\n');
    }
    manage.addEventListener('click', () => {
      setMenu(false);
      window.MVPFullscreenWorkspace?.setTab('connections');
      window.MVPFullscreenWorkspace?.open();
    });
    document.addEventListener('click', event => {
      if (event.target.closest('[data-fsw-switch="tool"]')) queueMicrotask(updateConnections);
    });
    window.addEventListener('indexing-connection-change', updateConnections);
    const rail = document.createElement('nav');
    rail.className = 'conversation-index-rail'; rail.setAttribute('aria-label', 'Conversation timeline');
    const preview = document.createElement('aside');
    preview.id = 'conversation-index-preview'; preview.className = 'conversation-index-preview'; preview.hidden = true;
    preview.setAttribute('aria-label', 'Message preview');
    preview.innerHTML = '<button type="button"><strong></strong><span></span></button>';
    const previewButton = preview.querySelector('button');
    main.append(toggle, menu, rail, preview);
    const latest = document.createElement('button');
    latest.type = 'button';
    latest.className = 'jump-to-latest';
    latest.hidden = true;
    latest.setAttribute('aria-controls', scroller.id);
    latest.title = 'Jump to latest message';
    latest.innerHTML = '<span></span><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5l5 5 5-5"/></svg>';
    dock.prepend(latest);
    let messageItems = [];
    let returningToLatest = false;
    let entries = [], buttons = [], menuButtons = [], active = 0, previewIndex = -1;
    let refreshFrame = 0, scrollFrame = 0, closeTimer = 0;
    let localSequence = 0, pinnedId = null, pinnedScrollTop = 0, scrollIntent = false;
    const stops = new Map();
    const recentRows = new Map();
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
      function add(id, group, topic, extra) {
        if (!group) return;
        const node = group.matches(bubbleSelector) ? (visible(group) ? group : null)
          : [...group.querySelectorAll(bubbleSelector)].find(visible);
        if (!node) return;
        const firstCopy = [...node.querySelectorAll('.message-copy, h1, h2, h3')].find(visible);
        const text = [visibleCopy(group), visibleCopy(extra)].filter(Boolean).join(' ');
        const headline = visibleCopy(firstCopy || node);
        if (!headline) return;
        next.push({id, topic, node, title:clip(headline, 76), excerpt:clip(text, 240)});
      }
      for (const key of ['morning', 'revenue', 'delivery']) {
        const source = key === 'morning' ? 'tf-morning' : key === 'revenue' ? 'tf-revenue-summary' : 'tf-delivery';
        const group = messages.querySelector(`[data-pen-section="${key}"]`) || messages.querySelector(`[data-source-id="${source}"]`)?.closest('article');
        const extra = key === 'revenue' && group?.nextElementSibling?.matches('.unfurl-block') ? group.nextElementSibling : null;
        add(`assistant-${key}`, group, key === 'morning' ? 'morning' : 'revenue', extra);
      }
      add('assistant-drivers', messages.querySelector('#tf-drivers-detail, .unfurl-thread-detail'), 'revenue');
      for (const turn of messages.querySelectorAll('.unfurl-user-turn')) {
        const source = turn.querySelector('[data-source-id]');
        if (source) add(`user-${source.dataset.sourceId}`, turn, 'revenue');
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
      const recentId = entries[active]?.topic;
      menuButtons.forEach(button => {
        if (button.dataset.indexTopic === recentId) button.setAttribute('aria-current', 'location');
        else button.removeAttribute('aria-current');
      });
    }
    function setMenu(open, focusFirst = false) {
      menu.hidden = !open || unavailable() || !entries.length;
      toggle.setAttribute('aria-expanded', String(!menu.hidden));
      toggle.setAttribute('aria-label', `${menu.hidden ? 'Open' : 'Close'} conversation index`);
      if (!menu.hidden) {
        hidePreview();
        updateConnections();
        if (focusFirst) menuControls()[0]?.focus({preventScroll:true});
      }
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
      clearTimeout(closeTimer); setMenu(false);
      previewIndex = index;
      preview.querySelector('strong').textContent = entry.title;
      preview.querySelector('span').textContent = entry.excerpt;
      previewButton.setAttribute('aria-label', `Jump to ${entry.title}`);
      preview.hidden = false; ensureTickVisible(index); paint(); positionPreview();
    }
    function jump(index) {
      const entry = entries[index];
      if (!entry || !visible(entry.node) || unavailable()) return;
      setMenu(false); hidePreview();
      pinnedId = entry.id; scrollIntent = false;
      window.dispatchEvent(new CustomEvent('clean-up-index-jump', {detail:{target:entry.node}}));
      pinnedScrollTop = scroller.scrollTop;
      active = index; paint(); queueScroll();
    }
    function syncLatest() {
      let count = 0;
      if (!returningToLatest && messageItems.length && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1) {
        const edge = dock.getBoundingClientRect().top;
        // Count only messages completely below the reading area.
        for (let i = messageItems.length - 1; i >= 0; i--) {
          if (messageItems[i].getBoundingClientRect().top < edge) break;
          count++;
        }
      }
      latest.hidden = count === 0;
      if (!count) return;
      const label = count === 1 ? 'See more' : `${count} messages`;
      if (latest.firstElementChild.textContent !== label) {
        latest.firstElementChild.textContent = label;
        latest.setAttribute('aria-label', `${label} below. Jump to latest message`);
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
    function updateMenuEntries() {
      menuButtons = [];
      for (const recent of [{id:'revenue', title:'September revenue drivers'}, {id:'morning', title:'Pipeline health and app adoption'}]) {
        const entry = entries.find(item => item.topic === recent.id);
        let row = recentRows.get(recent.id);
        if (!row) {
          row = document.createElement('li');
          const link = document.createElement('button'); link.type = 'button';
          link.className = 'conversation-index-menu-topic'; link.dataset.indexTopic = recent.id; link.textContent = recent.title;
          link.addEventListener('click', () => jump(entries.findIndex(item => item.topic === recent.id)));
          row.append(link); list.append(row); recentRows.set(recent.id, row);
        }
        row.hidden = !entry;
        if (entry) menuButtons.push(row.firstElementChild);
      }
      list.closest('section').hidden = menuButtons.length === 0;
      const arrivedCards = [...messages.querySelectorAll('.unfurl-card')].filter(visible);
      const artifacts = [...menu.querySelectorAll('.conversation-index-menu-artifact')];
      for (const link of artifacts) {
        const title = link.querySelector('.conversation-index-menu-artifact-label').textContent;
        link.parentElement.hidden = !arrivedCards.some(card => card.href === link.href && card.querySelector('.unfurl-card-title')?.textContent.trim() === title);
      }
      menu.querySelector('.conversation-index-menu-artifact-list').closest('section').hidden = artifacts.every(link => link.parentElement.hidden);
    }
    function refresh() {
      refreshFrame = 0;
      const next = collectEntries();
      const available = next.length > 0 && !unavailable();
      // Each visible bubble and preview card counts as one message.
      const complete = !messages.dataset.playback && document.body.dataset.owlWorking !== 'true';
      messageItems = available && complete
        ? [...messages.querySelectorAll('article.message, .unfurl-card')].filter(visible) : [];
      toggle.hidden = rail.hidden = !available;
      if (document.body.classList.contains('clean-up-index-ready') !== available) document.body.classList.toggle('clean-up-index-ready', available);
      if (!available) { setMenu(false); hidePreview(); }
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
      updateMenuEntries(); updateConnections(); setMenu(!menu.hidden); paint(); queueScroll();
    }
    function queueRefresh() { if (!refreshFrame) refreshFrame = requestAnimationFrame(refresh); }
    function delayHide(event) {
      if (inNavigator(event.relatedTarget)) return;
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => {
        if (!inNavigator(document.activeElement) && !rail.matches(':hover') && !preview.matches(':hover')) hidePreview();
      }, 120);
    }
    toggle.addEventListener('click', event => setMenu(menu.hidden, event.detail === 0));
    toggle.addEventListener('keydown', event => {
      if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
      event.preventDefault(); setMenu(true);
      (event.key === 'ArrowUp' ? menuControls().at(-1) : menuControls()[0])?.focus({preventScroll:true});
    });
    function moveFocus(event, controls) {
      if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const current = Math.max(0, controls.indexOf(document.activeElement));
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? controls.length - 1 : Math.max(0, Math.min(controls.length - 1, current + (event.key === 'ArrowDown' ? 1 : -1)));
      controls[index]?.focus({preventScroll:true});
    }
    menu.addEventListener('keydown', event => moveFocus(event, menuControls()));
    menu.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
    rail.addEventListener('keydown', event => moveFocus(event, buttons));
    previewButton.addEventListener('click', () => jump(previewIndex));
    rail.addEventListener('pointerleave', delayHide); rail.addEventListener('focusout', delayHide);
    preview.addEventListener('pointerleave', delayHide); preview.addEventListener('focusout', delayHide);
    preview.addEventListener('pointerenter', () => clearTimeout(closeTimer));
    document.addEventListener('pointerdown', event => {
      if (!menu.contains(event.target) && !toggle.contains(event.target)) setMenu(false);
      if (!inNavigator(event.target)) hidePreview();
    });
    document.addEventListener('focusin', event => {
      if (!menu.contains(event.target) && event.target !== toggle) setMenu(false);
      if (!inNavigator(event.target)) hidePreview();
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || (menu.hidden && preview.hidden)) return;
      event.preventDefault(); event.stopPropagation();
      const fromMenu = menu.contains(document.activeElement);
      const previewFocus = preview.contains(document.activeElement);
      const returnTo = buttons[previewIndex];
      if (previewFocus) returnTo?.focus({preventScroll:true});
      setMenu(false); hidePreview();
      if (fromMenu) toggle.focus({preventScroll:true});
    });
    scroller.addEventListener('scroll', () => {
      if (pinnedId && scrollIntent && Math.abs(scroller.scrollTop - pinnedScrollTop) > 1) pinnedId = null;
      queueScroll();
    }, {passive:true});
    for (const name of ['wheel', 'touchstart', 'pointerdown']) scroller.addEventListener(name, () => { scrollIntent = true; }, {passive:true});
    scroller.addEventListener('keydown', event => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) scrollIntent = true;
    });
    rail.addEventListener('scroll', positionPreview, {passive:true});
    window.addEventListener('clean-up-follow-latest', () => {
      pinnedId = null; scrollIntent = false;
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
