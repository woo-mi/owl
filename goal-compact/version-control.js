(() => {
  'use strict';

  const versions = [
    { id: 'new-1', label: 'New v1' },
    { id: 'new-1-description', label: 'New v1 with description' },
    { id: 'new-2', label: 'New v2' },
    { id: '1-fix', label: 'V1 fix', name: 'Progress review' },
    { id: '4', name: 'Owl briefing', separatorAfter: true },
    { id: '1', name: 'Compact list' },
    { id: '3', name: 'Progress review' },
    { id: '2', name: 'Quarter timeline' },
    { id: '5', name: 'List with progress' }
  ];

  function start() {
    const api = window.goalPrototype;
    if (document.getElementById('goal-version-control') ||
        typeof api?.getVersion !== 'function' ||
        typeof api?.setVersion !== 'function') return;

    const control = document.createElement('nav');
    control.id = 'goal-version-control';
    control.className = 'goal-version-control';
    control.setAttribute('aria-label', 'Workspace layout controls');
    control.innerHTML = `
      <button type="button" class="goal-version-trigger" aria-haspopup="menu"
        aria-expanded="false" aria-controls="goal-version-menu">
        <span class="goal-version-label"></span>
        <svg class="goal-version-chevron" viewBox="0 0 20 20" fill="none"
          stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m4 7 6 6 6-6"/></svg>
      </button>
      <ul id="goal-version-menu" class="goal-version-menu" role="menu"
        aria-label="Workspace layout versions" hidden>
        ${versions.map(version => `<li role="none"><button type="button"
          class="goal-version-option" role="menuitemradio" aria-checked="false"
          tabindex="-1" data-goal-version="${version.id}">
          <span>${version.label || `V${version.id}`}${version.name ? ` · ${version.name}` : ''}</span><span class="goal-version-check" aria-hidden="true"></span>
        </button></li>${version.separatorAfter ? '<li class="goal-version-separator" role="separator"></li>' : ''}`).join('')}
      </ul>`;
    document.body.append(control);
    document.body.classList.add('has-goal-version-control');

    const trigger = control.querySelector('.goal-version-trigger');
    const label = control.querySelector('.goal-version-label');
    const menu = control.querySelector('.goal-version-menu');
    const options = [...control.querySelectorAll('[role="menuitemradio"]')];
    let currentVersion = '1-fix';

    function syncVersion(value) {
      const version = versions.find(item => item.id === String(value)) || versions.find(item => item.id === '1-fix');
      currentVersion = version.id;
      label.textContent = version.label || `V${version.id}`;
      trigger.setAttribute('aria-label', `Workspace layout version, ${version.label || `V${version.id}`}${version.name ? ` ${version.name}` : ''}`);
      options.forEach(option => {
        option.setAttribute('aria-checked', String(option.dataset.goalVersion === version.id));
      });
    }

    function setOpen(open, restoreFocus = false) {
      menu.hidden = !open;
      trigger.setAttribute('aria-expanded', String(open));
      if (open) {
        options.find(option => option.dataset.goalVersion === currentVersion)?.focus({ preventScroll: true });
      } else if (restoreFocus) {
        trigger.focus({ preventScroll: true });
      }
    }

    trigger.addEventListener('click', () => setOpen(menu.hidden));
    trigger.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      setOpen(true);
    });

    options.forEach(option => option.addEventListener('click', () => {
      api.setVersion(option.dataset.goalVersion);
      syncVersion(api.getVersion());
      setOpen(false, true);
    }));

    menu.addEventListener('keydown', event => {
      let index = options.indexOf(document.activeElement);
      if (event.key === 'ArrowDown') index = (index + 1) % options.length;
      else if (event.key === 'ArrowUp') index = (index + options.length - 1) % options.length;
      else if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = options.length - 1;
      else {
        if (event.key === 'Tab') setOpen(false, true);
        return;
      }
      event.preventDefault();
      options[index].focus({ preventScroll: true });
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

    window.addEventListener('goal-version-change', event => {
      syncVersion(event.detail?.version ?? api.getVersion());
    });
    syncVersion(api.getVersion());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
