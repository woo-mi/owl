/* Keep the header, sidebar, and accessible names on the same Owl identity. */
(() => {
  'use strict';
  const headerName = document.querySelector('#chief-profile .agent-profile-name');
  const sidebarOwl = document.querySelector('#sidebar [data-nav="Owls"]');
  const newChat = document.querySelector('#sidebar [data-nav="New"]');

  function syncIdentity() {
    const name = headerName?.textContent.trim();
    if (!name || !sidebarOwl) return;
    const label = sidebarOwl.querySelector('.nav-label');
    if (label && label.textContent !== name) label.textContent = name;
    for (const attribute of ['aria-label', 'title']) {
      const previous = sidebarOwl.getAttribute(attribute) || '';
      const unread = previous.match(/,.*$/)?.[0] || '';
      sidebarOwl.setAttribute(attribute, name + unread);
    }
  }

  if (newChat) {
    newChat.setAttribute('aria-label', 'New Chat');
    newChat.title = 'New Chat';
  }
  syncIdentity();
  if (headerName) {
    new MutationObserver(syncIdentity).observe(headerName, {childList:true, characterData:true, subtree:true});
  }
  window.addEventListener('ftux-index-change', syncIdentity);
  window.addEventListener('mvp-view-change', () => queueMicrotask(syncIdentity));
  window.addEventListener('mvp-variant-change', () => queueMicrotask(syncIdentity));
})();
