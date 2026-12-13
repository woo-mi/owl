(() => {
  'use strict';
  // Each version owns its prototype files; only this navigation is shared.
  const base = new URL('.', document.currentScript.src);
  const versions = [
    { id: 'v1', path: 'marketing/', label: 'V1' },
    { id: 'v2', path: 'marketing-v2/', label: 'V2' },
    { id: 'v3', path: 'marketing-v3/', label: 'V3' }
  ];
  const current = versions.find(version => version.id === document.body.dataset.marketingVersion);
  if (!current) return;
  const currentLabel = current.label || current.id;

  const control = document.createElement('nav');
  control.className = 'prototype-versions';
  control.setAttribute('aria-label', 'Marketing versions');
  control.innerHTML = `
    <div class="prototype-control">
      <button class="prototype-version-trigger" type="button" aria-label="Switch prototype version, ${currentLabel}" aria-haspopup="menu" aria-expanded="false" aria-controls="marketing-version-menu">
        <span>${currentLabel}</span>
        <svg class="prototype-version-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m4 7 6 6 6-6"/></svg>
      </button>
      <ul id="marketing-version-menu" class="prototype-version-menu prototype-variant-menu" role="menu" aria-label="Marketing versions" hidden></ul>
    </div>`;
  document.body.append(control);
  const trigger = control.querySelector('button');
  const menu = control.querySelector('[role="menu"]');
  const options = versions.map(version => {
    const item = document.createElement('li');
    item.setAttribute('role', 'none');
    const link = document.createElement('a');
    link.className = 'prototype-version-option';
    link.href = new URL(version.path, base).href;
    link.textContent = version.label || version.id;
    link.setAttribute('role', 'menuitem');
    link.tabIndex = -1;
    if (version.id === current.id) link.setAttribute('aria-current', 'page');
    item.append(link);
    menu.append(item);
    return link;
  });

  function setOpen(open, restoreFocus = false) {
    menu.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (open) options[versions.indexOf(current)].focus({ preventScroll: true });
    else if (restoreFocus) trigger.focus({ preventScroll: true });
  }

  trigger.addEventListener('click', () => setOpen(menu.hidden));
  trigger.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    setOpen(true);
    options[event.key === 'ArrowDown' ? 0 : options.length - 1].focus({ preventScroll: true });
  });
  options.forEach(option => option.addEventListener('click', event => {
    if (!option.hasAttribute('aria-current')) return;
    event.preventDefault();
    setOpen(false, true);
  }));
  menu.addEventListener('keydown', event => {
    const index = options.indexOf(document.activeElement);
    let next;
    if (event.key === 'ArrowDown') next = (index + 1) % options.length;
    else if (event.key === 'ArrowUp') next = (index + options.length - 1) % options.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = options.length - 1;
    else if (event.key === ' ') {
      event.preventDefault();
      options[index]?.click();
    } else if (event.key === 'Tab') setOpen(false, true);
    if (next !== undefined) {
      event.preventDefault();
      options[next].focus({ preventScroll: true });
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!control.contains(event.target)) setOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (!control.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || menu.hidden) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    setOpen(false, true);
  }, true);
})();
