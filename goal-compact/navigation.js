(() => {
  'use strict';
  function closeNavigation() {
    document.body.classList.remove('sidebar-open');
    document.querySelector('[data-toggle-sidebar]')?.setAttribute('aria-expanded', 'false');
  }
  document.addEventListener('click', event => {
    const toggle = event.target.closest('[data-toggle-sidebar]');
    if (toggle) {
      const open = document.body.classList.toggle('sidebar-open');
      toggle.setAttribute('aria-expanded', String(open));
      return;
    }
    const nav = event.target.closest('[data-nav], [data-global]');
    if (nav) {
      const name = nav.dataset.nav || nav.dataset.global;
      window.goalPrototype.navigate(['New', 'Owls', 'Chat'].includes(name) ? 'Owl Chat' : name);
      closeNavigation();
    } else if (!event.target.closest('.prototype-sidebar')) closeNavigation();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeNavigation();
    const current = event.target.closest('.workspace-nav-button');
    if (!current) return;
    const nav = [...document.querySelectorAll('.workspace-nav-button')];
    const position = nav.indexOf(current);
    let next = -1;
    if (event.key === 'ArrowDown') next = (position + 1) % nav.length;
    if (event.key === 'ArrowUp') next = (position + nav.length - 1) % nav.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = nav.length - 1;
    if (next >= 0) { event.preventDefault(); nav[next].focus(); }
  });
})();
