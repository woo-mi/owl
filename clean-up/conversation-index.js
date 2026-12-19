/* Four topic landmarks for this conversation; jumps use the playback controller. */
(() => {
  'use strict';
  function start() {
    const main = document.getElementById('main');
    const messages = document.getElementById('messages');
    const scroller = document.getElementById('chat-scroll');
    if (!main || !messages || !scroller || document.getElementById('conversation-index-toggle')) return;
    const topics = [
      {id:'morning', selector:'[data-pen-section="morning"], [data-source-id="tf-morning"]', title:'Morning report', excerpt:'Pipeline health, deal exceptions, app readiness, and adoption.'},
      {id:'revenue', selector:'[data-source-id="tf-user-revenue"]', title:'Revenue analysis', excerpt:'September revenue, the change from August, and the regions and accounts driving it.'},
      {id:'deliverables', selector:'[data-source-id="tf-user-app"]', title:'App, HTML, and PPT request', excerpt:'A shareable leadership app, an HTML report, and a presentation with the revenue analysis.'},
      {id:'drivers', selector:'#tf-drivers-detail', title:'Revenue drivers update', excerpt:'The revenue decline, its root causes and business impact, and the next actions.'}
    ];
    const toggle = document.createElement('button');
    toggle.id = 'conversation-index-toggle'; toggle.className = 'conversation-index-toggle'; toggle.type = 'button';
    toggle.setAttribute('aria-controls', 'conversation-index-menu');
    toggle.innerHTML = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="4.5" cy="5.5" r="2"/><circle cx="4.5" cy="12.5" r="2"/><path d="M9.5 5.5h6M9.5 12.5h6"/></svg>';
    const menu = document.createElement('nav');
    menu.id = 'conversation-index-menu'; menu.className = 'conversation-index-menu'; menu.hidden = true;
    menu.setAttribute('aria-label', 'Conversation index');
    menu.innerHTML = '<h2>Conversation topics</h2><ul></ul>';
    const list = menu.querySelector('ul');
    const rail = document.createElement('nav');
    rail.className = 'conversation-index-rail'; rail.setAttribute('aria-label', 'Conversation topics');
    const preview = document.createElement('aside');
    preview.id = 'conversation-index-preview'; preview.className = 'conversation-index-preview'; preview.hidden = true;
    preview.setAttribute('aria-label', 'Topic preview');
    preview.innerHTML = '<button type="button"><strong></strong><span></span></button>';
    const previewButton = preview.querySelector('button');
    main.append(toggle, menu, rail, preview);
    let entries = [], buttons = [], menuButtons = [], active = 0, previewIndex = -1;
    let refreshFrame = 0, scrollFrame = 0, closeTimer = 0;
    const unavailable = () => document.body.matches('.replies-open, .workspace-open, .fullscreen-workspace-open, .workspace-page-open, .workspace-page-steady-open') || document.body.dataset.prototypeView?.endsWith('replies');
    const visible = node => !node.closest('[hidden]') && node.getClientRects().length > 0;
    const inNavigator = node => node && (rail.contains(node) || preview.contains(node));
    function paint() {
      buttons.forEach((button, i) => {
        const current = i === active;
        button.toggleAttribute('data-current', current);
        button.toggleAttribute('data-preview', i === previewIndex);
        button.setAttribute('aria-expanded', String(!preview.hidden && i === previewIndex));
        if (current) button.setAttribute('aria-current', 'location'); else button.removeAttribute('aria-current');
        button.tabIndex = current ? 0 : -1;
        if (current) menuButtons[i]?.setAttribute('aria-current', 'location'); else menuButtons[i]?.removeAttribute('aria-current');
      });
    }
    function setMenu(open, focusFirst = false) {
      menu.hidden = !open || unavailable() || !entries.length;
      toggle.setAttribute('aria-expanded', String(!menu.hidden));
      toggle.setAttribute('aria-label', `${menu.hidden ? 'Open' : 'Close'} conversation index`);
      if (!menu.hidden) {
        hidePreview();
        if (focusFirst) menuButtons[0]?.focus({preventScroll:true});
      }
    }
    function hidePreview() {
      clearTimeout(closeTimer);
      preview.hidden = true; previewIndex = -1; paint();
    }
    function positionPreview() {
      if (preview.hidden || !buttons[previewIndex]) return;
      const tick = buttons[previewIndex].getBoundingClientRect();
      const composerTop = main.querySelector('.composer-dock')?.getBoundingClientRect().top || innerHeight;
      const top = Math.max(64, Math.min(tick.top + tick.height / 2 - preview.offsetHeight / 2, composerTop - preview.offsetHeight - 12));
      preview.style.top = `${top}px`;
    }
    function showPreview(index) {
      const entry = entries[index];
      if (!entry || unavailable()) return;
      clearTimeout(closeTimer); setMenu(false);
      previewIndex = index;
      preview.querySelector('strong').textContent = entry.title;
      preview.querySelector('span').textContent = entry.excerpt;
      previewButton.setAttribute('aria-label', `Jump to ${entry.title}`);
      preview.hidden = false; paint(); positionPreview();
    }
    function jump(index) {
      const entry = entries[index];
      if (!entry?.node.isConnected || unavailable()) return;
      setMenu(false); hidePreview();
      window.dispatchEvent(new CustomEvent('clean-up-index-jump', {detail:{target:entry.node}}));
      active = index; paint(); queueScroll();
    }
    function syncActive() {
      scrollFrame = 0;
      if (!entries.length || unavailable()) return;
      const shown = entries.map((entry, i) => ({...entry, i})).filter(entry => visible(entry.node));
      if (!shown.length) return;
      const atBottom = scroller.scrollHeight > scroller.clientHeight + 2 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 3;
      const line = scroller.getBoundingClientRect().top + 144;
      const reached = shown.filter(entry => entry.node.getBoundingClientRect().top <= line);
      active = (atBottom ? shown.at(-1) : reached.at(-1) || shown[0]).i;
      paint(); positionPreview();
    }
    function queueScroll() { if (!scrollFrame) scrollFrame = requestAnimationFrame(syncActive); }
    function refresh() {
      refreshFrame = 0;
      // Hidden playback units are intentional landmarks: jumping reveals them synchronously.
      const next = topics.map(topic => ({...topic, node:messages.querySelector(topic.selector)})).filter(topic => topic.node);
      const available = next.length > 0 && !unavailable();
      toggle.hidden = rail.hidden = !available;
      if (document.body.classList.contains('clean-up-index-ready') !== available) document.body.classList.toggle('clean-up-index-ready', available);
      if (!available) { setMenu(false); hidePreview(); }
      const changed = next.length !== entries.length || next.some((entry, i) => entry.node !== entries[i]?.node);
      if (changed) {
        const activeId = entries[active]?.id;
        entries = next; active = Math.max(0, entries.findIndex(entry => entry.id === activeId));
        hidePreview(); list.replaceChildren(); rail.replaceChildren(); menuButtons = []; buttons = [];
        entries.forEach((entry, i) => {
          const item = document.createElement('li');
          const link = document.createElement('button'); link.type = 'button'; link.textContent = entry.title;
          link.addEventListener('click', () => jump(i)); item.append(link); list.append(item); menuButtons.push(link);
          const stop = document.createElement('button'); stop.type = 'button'; stop.className = 'conversation-index-stop';
          stop.setAttribute('aria-label', `Topic ${i + 1} of ${entries.length}: ${entry.title}`);
          stop.setAttribute('aria-controls', preview.id); stop.innerHTML = '<span aria-hidden="true"></span>';
          stop.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') showPreview(i); });
          stop.addEventListener('focus', () => showPreview(i));
          stop.addEventListener('click', () => jump(i)); rail.append(stop); buttons.push(stop);
        });
      }
      setMenu(!menu.hidden); paint(); queueScroll();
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
      (event.key === 'ArrowUp' ? menuButtons.at(-1) : menuButtons[0])?.focus({preventScroll:true});
    });
    function moveFocus(event, controls) {
      if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const current = Math.max(0, controls.indexOf(document.activeElement));
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? controls.length - 1 : Math.max(0, Math.min(controls.length - 1, current + (event.key === 'ArrowDown' ? 1 : -1)));
      controls[index]?.focus({preventScroll:true});
    }
    menu.addEventListener('keydown', event => moveFocus(event, menuButtons));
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
    scroller.addEventListener('scroll', queueScroll, {passive:true});
    window.addEventListener('resize', () => { queueScroll(); positionPreview(); });
    for (const name of ['mvp-view-change','mvp-variant-change','animation-playback-state','mvp-workspace-open','mvp-workspace-close']) window.addEventListener(name, queueRefresh);
    new MutationObserver(queueRefresh).observe(messages, {childList:true, subtree:true, attributes:true, attributeFilter:['hidden']});
    new MutationObserver(queueRefresh).observe(document.body, {attributes:true, attributeFilter:['class','data-prototype-view']});
    new ResizeObserver(queueScroll).observe(messages);
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true}); else start();
})();
