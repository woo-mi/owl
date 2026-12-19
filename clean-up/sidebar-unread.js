/* Sidebar thread notifications share the conversation controller's unread state. */
(() => {
  'use strict';
  function start() {
    const sidebar = document.getElementById('sidebar');
    const owl = sidebar?.querySelector('[data-nav="Owls"]');
    if (!owl || document.getElementById('sidebar-unread-trigger')) return;
    const row = document.createElement('div');
    row.className = 'sidebar-unread-row';
    owl.before(row); row.append(owl);
    const trigger = document.createElement('button');
    trigger.type = 'button'; trigger.id = 'sidebar-unread-trigger';
    trigger.className = 'sidebar-unread-trigger'; trigger.hidden = true;
    trigger.setAttribute('aria-controls', 'sidebar-unread-menu');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.innerHTML = '<span aria-hidden="true"></span>';
    row.append(trigger);
    const panel = document.createElement('nav');
    panel.id = 'sidebar-unread-menu'; panel.className = 'sidebar-unread-menu'; panel.hidden = true;
    panel.setAttribute('aria-label', 'Unread thread replies');
    panel.innerHTML = '<ul></ul>';
    document.body.append(panel);
    const list = panel.querySelector('ul');
    const count = trigger.querySelector('span');
    let threads = [], total = 0, signature = '', frame = 0;
    const items = () => [...panel.querySelectorAll('button')];
    function label() {
      trigger.setAttribute('aria-label', `${panel.hidden ? 'Open' : 'Close'} unread replies, ${total} unread ${total === 1 ? 'reply' : 'replies'}`);
      const name = owl.querySelector('.nav-label')?.textContent.trim() || 'Minimi';
      const suffix = total ? `, ${total} unread ${total === 1 ? 'reply' : 'replies'}` : '';
      owl.setAttribute('aria-label', name + suffix);
      owl.title = name + suffix;
    }
    function position() {
      frame = 0;
      if (panel.hidden) return;
      const bounds = sidebar.getBoundingClientRect();
      const anchor = row.getBoundingClientRect();
      if (bounds.right <= 0 || !anchor.height) { setOpen(false); return; }
      const width = Math.min(352, innerWidth - 24);
      const left = Math.max(12, Math.min(bounds.right + 8, innerWidth - width - 12));
      panel.style.width = `${width}px`;
      panel.style.maxHeight = `${Math.max(0, innerHeight - 24)}px`;
      panel.style.left = `${left}px`;
      const preferredTop = left < bounds.right ? anchor.bottom + 8 : anchor.top;
      panel.style.top = `${Math.max(12, Math.min(preferredTop, innerHeight - panel.offsetHeight - 12))}px`;
    }
    function queuePosition() { if (!frame) frame = requestAnimationFrame(position); }
    function setOpen(open, {restoreFocus = false, focusFirst = false} = {}) {
      panel.hidden = !open || !total;
      trigger.setAttribute('aria-expanded', String(!panel.hidden));
      label();
      if (!panel.hidden) {
        position();
        if (focusFirst) items()[0]?.focus({preventScroll:true});
      }
      if (restoreFocus) (trigger.hidden ? owl : trigger).focus({preventScroll:true});
    }
    function refresh() {
      const snapshot = window.CleanUpThreads?.getState?.() || [];
      threads = snapshot.filter(thread => Number.isFinite(thread.unreadCount) && thread.unreadCount > 0);
      total = threads.reduce((sum, thread) => sum + thread.unreadCount, 0);
      trigger.hidden = total === 0;
      row.classList.toggle('has-unread', total > 0);
      const text = total > 99 ? '99+' : String(total);
      if (count.textContent !== text) count.textContent = text;
      const next = JSON.stringify(threads.map(({key,title,unreadCount}) => [key,title,unreadCount]));
      if (signature !== next) {
        signature = next;
        const focusedKey = panel.contains(document.activeElement) ? document.activeElement.dataset.unreadThread : null;
        list.replaceChildren(...threads.map(thread => {
          const li = document.createElement('li');
          const button = document.createElement('button'); button.type = 'button';
          button.dataset.unreadThread = thread.key;
          button.setAttribute('aria-label', `${thread.title}, ${thread.unreadCount} unread ${thread.unreadCount === 1 ? 'reply' : 'replies'}`);
          button.innerHTML = '<span class="sidebar-unread-title"></span><span class="sidebar-unread-count" aria-hidden="true"></span>';
          button.querySelector('.sidebar-unread-title').textContent = thread.title;
          button.querySelector('.sidebar-unread-count').textContent = String(thread.unreadCount);
          button.title = thread.title;
          button.addEventListener('click', () => {
            setOpen(false);
            window.dispatchEvent(new CustomEvent('clean-up-thread-open', {detail:{key:thread.key, mode:'unread', opener:button}}));
          });
          li.append(button); return li;
        }));
        if (focusedKey && !panel.hidden) (items().find(button => button.dataset.unreadThread === focusedKey) || items()[0])?.focus({preventScroll:true});
      }
      if (!total) setOpen(false);
      else { label(); queuePosition(); }
    }
    trigger.addEventListener('click', event => {
      event.stopPropagation();
      refresh();
      setOpen(panel.hidden, {focusFirst:event.detail === 0});
    });
    trigger.addEventListener('keydown', event => {
      if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
      event.preventDefault(); refresh(); setOpen(true);
      (event.key === 'ArrowUp' ? items().at(-1) : items()[0])?.focus({preventScroll:true});
    });
    panel.addEventListener('keydown', event => {
      if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const buttons = items();
      const current = Math.max(0, buttons.indexOf(document.activeElement));
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : Math.max(0, Math.min(buttons.length - 1, current + (event.key === 'ArrowDown' ? 1 : -1)));
      buttons[next]?.focus({preventScroll:true});
    });
    document.addEventListener('pointerdown', event => {
      if (!panel.hidden && !panel.contains(event.target) && !trigger.contains(event.target)) setOpen(false);
    });
    document.addEventListener('focusin', event => {
      if (!panel.hidden && !panel.contains(event.target) && event.target !== trigger) setOpen(false);
    });
    // Capture Escape so closing this popover does not close a focused reply underneath it.
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || panel.hidden) return;
      event.preventDefault(); event.stopPropagation(); setOpen(false, {restoreFocus:true});
    }, true);
    for (const event of ['clean-up-thread-state','mvp-view-change','mvp-variant-change','mvp-workspace-close','popstate']) window.addEventListener(event, refresh);
    window.addEventListener('mvp-workspace-open', () => { setOpen(false); refresh(); });
    window.addEventListener('resize', queuePosition);
    sidebar.addEventListener('transitionend', queuePosition);
    new ResizeObserver(queuePosition).observe(sidebar);
    new MutationObserver(queuePosition).observe(sidebar, {attributes:true, attributeFilter:['class']});
    new MutationObserver(() => { label(); queuePosition(); }).observe(document.body, {attributes:true, attributeFilter:['class']});
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true}); else start();
})();
