(() => {
  'use strict';

  const assetBase = new URL('../new-onboarding/assets/', document.currentScript.src);
  const steps = [
    {eye:1, label:'Looking at your recent work', icon:'work'},
    {eye:4, label:'Looking at your past chats', icon:'chat'},
    {eye:2, label:'Looking at your agents', icon:'agents'},
    {eye:3, label:'Opening your connected apps', icon:'apps'},
    {eye:4, label:'Looking at your design docs', asset:'notion.svg'},
    {eye:1, label:"Checking this week's meetings", asset:'google-calendar.png'},
    {eye:4, label:'Reading your team discussions', asset:'slack.png'},
    {eye:2, label:'Going through issues assigned to you', asset:'linear.png'},
    {eye:4, label:'Reading your team wiki', icon:'wiki'},
    {eye:3, label:'Writing down what it learned', icon:'write'},
    {eye:1, label:'Double-checking its notes', icon:'check'}
  ];
  const paths = {
    work:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v3h4v-3"/>',
    chat:'<path d="M11 3a8 8 0 0 0-7 12l-1 4 4-1a8 8 0 0 0 3 .5M20 11a6 6 0 0 0-9 8 6 6 0 0 0 6 2l4 1-1-4a6 6 0 0 0 0-7Z"/>',
    agents:'<circle cx="7" cy="18" r="3"/><circle cx="17" cy="6" r="3"/><path d="M14 6H7a3 3 0 0 0-1 5l11 3a2 2 0 0 1-1 4h-6"/>',
    apps:'<path d="M8 3v5m8-5v5M6 8h12a1 1 0 0 1 1 1v5a7 7 0 0 1-14 0V9a1 1 0 0 1 1-1Zm6 13v2"/>',
    wiki:'<path d="M3 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H3V4Zm18 0h-6a3 3 0 0 0-3 3v14a4 4 0 0 1 4-2h5V4Z"/>',
    write:'<path d="m15 4 5 5M3 21l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 16l-1 5Zm11 0h7"/>',
    check:'<path d="m3 6 2 2 4-4m4 2h8M3 17l2 2 4-4m4 2h8"/>'
  };
  const visibleRows = 4;
  const rowHeight = 48;
  // 8.5% of the page's 20-second progress clock is approximately 1.7 seconds.
  const stepInterval = 8.5;
  let host;
  let list;
  let announcement;
  let rows = [];
  let activeStep = -1;

  function build() {
    const mount = document.getElementById('onboarding-details');
    if (!mount) return false;
    if (host === mount && list?.isConnected) return true;
    host = mount;
    host.classList.add('loading-details');
    const viewport = document.createElement('div');
    viewport.className = 'loading-detail-viewport';
    list = document.createElement('ol');
    list.className = 'loading-detail-list';
    list.setAttribute('role', 'list');
    list.setAttribute('aria-label', 'Learning progress');
    rows = steps.map(step => {
      const row = document.createElement('li');
      row.className = 'loading-detail-row';
      row.dataset.state = 'future';
      row.setAttribute('aria-hidden', 'true');
      const icon = document.createElement('span');
      icon.className = 'loading-detail-icon';
      icon.setAttribute('aria-hidden', 'true');
      if (step.asset) {
        const logo = document.createElement('img');
        logo.src = new URL(step.asset, assetBase).href;
        logo.alt = '';
        logo.width = 16;
        logo.height = 16;
        logo.draggable = false;
        icon.append(logo);
      } else {
        icon.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" focusable="false">${paths[step.icon]}</svg>`;
      }
      const label = document.createElement('span');
      label.className = 'loading-detail-label';
      label.textContent = step.label;
      row.append(icon, label);
      list.append(row);
      return row;
    });
    announcement = document.createElement('span');
    announcement.className = 'loading-detail-announcement';
    announcement.setAttribute('role', 'status');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    viewport.append(list);
    host.replaceChildren(viewport, announcement);
    activeStep = -1;
    return true;
  }

  function render(value) {
    if (!build()) return;
    const numericValue = Number(value);
    const progress = Number.isFinite(numericValue) ? Math.min(100, Math.max(0, numericValue)) : 0;
    const nextStep = Math.min(steps.length - 1, Math.floor(progress / stepInterval));
    if (nextStep === activeStep) return;
    const firstRender = activeStep < 0;
    activeStep = nextStep;
    host.dispatchEvent(new CustomEvent('loading-activity', {detail:steps[nextStep]}));
    rows.forEach((row, index) => {
      const age = nextStep - index;
      const visible = age >= 0 && age < visibleRows;
      row.dataset.state = index === nextStep ? 'current' : index < nextStep ? 'past' : 'future';
      row.dataset.age = String(Math.max(0, age));
      if (visible) row.removeAttribute('aria-hidden');
      else row.setAttribute('aria-hidden', 'true');
      if (index === nextStep) row.setAttribute('aria-current', 'step');
      else row.removeAttribute('aria-current');
    });
    list.style.transform = `translateY(${-Math.max(0, nextStep - visibleRows + 1) * rowHeight}px)`;
    announcement.textContent = steps[nextStep].label;
    if (firstRender) host.dataset.ready = 'true';
  }

  window.OnboardingDetails = Object.freeze({render});
})();
