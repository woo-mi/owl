(() => {
  'use strict';
  const versions = ['v1-animation', 'v4-one-owl', 'v4-one-owl-silver', 'v5-text-only-silver', 'v5-text-only-yellow', 'v5-text-only-yellow-small', 'v5-text-only-yellow-jump', 'interface', 'claude-style', 'dots', 'v5-text-only', 'v5-text-only-black', 'v1', 'v2', 'v3', 'v4', 'v5', 'v2-one-owl', 'v6'];
  const labels = {v1:'V1', 'v1-animation':'V1 animation', v2:'V2', 'v2-one-owl':'V2 one owl', v3:'V3', v4:'V4', 'v4-one-owl':'V4 one owl', 'v4-one-owl-silver':'V4 one owl — Silver', v5:'V5', 'v5-text-only':'V5 text only', 'v5-text-only-black':'V5 text only — Black', 'v5-text-only-silver':'V5 text only — Silver (original)', 'v5-text-only-yellow':'V5 text only — Yellow', 'v5-text-only-yellow-small':'V5 text only — Yellow (small)', 'v5-text-only-yellow-jump':'V5 text only — Yellow (jumping)', interface:'Interface — Blue', 'claude-style':'Claude style', dots:'Dots', v6:'V6'};
  const readVersion = () => {
    const version = new URL(location.href).searchParams.get('introVersion');
    return versions.includes(version) ? version : 'claude-style';
  };
  const readDevice = () => new URL(location.href).searchParams.get('introDevice') === 'mobile' ? 'mobile' : 'desktop';
  let selected = readVersion();
  document.body.dataset.introDevice = readDevice();
  const control = document.createElement('nav');
  control.id = 'intro-version-picker';
  control.setAttribute('aria-label', 'Owl introduction prototype versions');
  control.innerHTML = `<div class="intro-device-picker" role="group" aria-label="Introduction device" hidden>
    <button type="button" data-intro-device="desktop" aria-pressed="true">Desktop</button>
    <button type="button" data-intro-device="mobile" aria-pressed="false">Mobile</button>
  </div>
  <button class="connections-version-trigger" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="intro-version-menu">
    <span class="connections-version-label"></span><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m4 7 6 6 6-6"/></svg>
  </button>
  <ul id="intro-version-menu" class="connections-version-menu" role="menu" aria-label="Owl introduction versions" hidden>
    ${versions.map(version => `<li role="none"><button type="button" role="menuitemradio" aria-checked="false" tabindex="-1" data-intro-version="${version}">${labels[version]}</button></li>`).join('')}
  </ul>`;
  document.body.prepend(control);
  const trigger = control.querySelector('.connections-version-trigger');
  const label = control.querySelector('.connections-version-label');
  const menu = control.querySelector('[role="menu"]');
  const options = [...menu.querySelectorAll('button')];
  const deviceControl = control.querySelector('.intro-device-picker');
  const deviceOptions = [...deviceControl.querySelectorAll('button')];

  function setOpen(open, restoreFocus = false) {
    menu.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (open) options.find(option => option.dataset.introVersion === selected)?.focus({preventScroll:true});
    else if (restoreFocus) trigger.focus({preventScroll:true});
  }
  function sync() {
    selected = readVersion();
    const device = readDevice();
    document.body.dataset.introDevice = device;
    deviceControl.hidden = selected !== 'claude-style';
    deviceOptions.forEach(option => option.setAttribute('aria-pressed', String(option.dataset.introDevice === device)));
    label.textContent = labels[selected];
    trigger.setAttribute('aria-label', `Introduction version, ${labels[selected]}`);
    options.forEach(option => option.setAttribute('aria-checked', String(option.dataset.introVersion === selected)));
  }
  function select(version) {
    const url = new URL(location.href);
    const changed = selected !== version;
    if (changed) {
      url.searchParams.set('introVersion', version);
      history.pushState(history.state, '', url.pathname + url.search + url.hash);
    }
    sync();
    setOpen(false, true);
    if (changed) window.dispatchEvent(new CustomEvent('owl-intro:version-change', {detail:{version}}));
  }
  function selectDevice(device) {
    const changed = readDevice() !== device;
    if (changed) {
      const url = new URL(location.href);
      if (device === 'mobile') url.searchParams.set('introDevice', 'mobile');
      else url.searchParams.delete('introDevice');
      history.pushState(history.state, '', url.pathname + url.search + url.hash);
    }
    sync();
    setOpen(false);
    if (changed) window.dispatchEvent(new CustomEvent('owl-intro:version-change', {detail:{version:selected, device}}));
  }
  deviceOptions.forEach(option => option.addEventListener('click', () => selectDevice(option.dataset.introDevice)));
  trigger.addEventListener('click', () => setOpen(menu.hidden));
  trigger.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    setOpen(true);
    if (event.key === 'ArrowUp') options.at(-1).focus();
  });
  options.forEach(option => option.addEventListener('click', () => select(option.dataset.introVersion)));
  menu.addEventListener('keydown', event => {
    let index = options.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') index = (index + 1) % options.length;
    else if (event.key === 'ArrowUp') index = (index + options.length - 1) % options.length;
    else if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = options.length - 1;
    else if (['1', '2', '3', '4', '5', '6'].includes(event.key)) index = versions.indexOf(`v${event.key}`);
    else {
      if (event.key === 'Tab') setOpen(false, true);
      return;
    }
    event.preventDefault();
    options[index].focus({preventScroll:true});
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
  ['popstate', 'owl-flow:change', 'owl-intro:version-change', 'owl-intro:screen-change'].forEach(event => {
    window.addEventListener(event, () => { sync();setOpen(false); });
  });
  sync();
})();
