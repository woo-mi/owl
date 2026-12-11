/* ─────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD
 *    0ms   anchor menu; fade 0 → 1, translate 4px → 0, scale .98 → 1
 *  180ms   menu and chevron settle; controls are ready immediately
 *  160ms   switch thumb and track settle after each change
 *  120ms   inert menu finishes fading out, then is hidden
 * ───────────────────────────────────────────────────────── */
(() => {
  'use strict';

  const TIMING = {
    openMenu: 180,      // opening duration
    closeMenu: 120,     // closing duration
    announceChange: 20 // separate repeated live-region announcements
  };
  const MENU = {
    width: 335,
    gap: 8,
    viewportInset: 12,
    initialScale: .98,
    offsetY: 4,
    easing: 'cubic-bezier(.22,1,.36,1)'
  };
  const STAGE = { closed: 0, opening: 1, open: 2, closing: 3 };
  const INFO_COPY = {
    standard: {
      read: 'Your Owl can always look things up in connected apps.',
      write: 'Allow creating new items, editing existing items, and moving or deleting them.'
    },
    table: {
      read: 'Read access lets Owl read information in this app. It cannot be changed here for connected apps.',
      write: 'Allow Owl to create, edit, move, or delete items in this app. Turn on Always confirm to approve every change.'
    }
  };
  let controllerCount = 0;

  window.createPermissionsController = ({ onDisconnect } = {}) => {
    const prefix = `app-permissions-${++controllerCount}`;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const popup = document.createElement('section');
    popup.className = 'permissions-popover';
    popup.id = prefix;
    popup.hidden = true;
    popup.tabIndex = -1;
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-modal', 'false');
    popup.setAttribute('aria-labelledby', `${prefix}-title`);
    const heading = document.createElement('h2');
    heading.className = 'permissions-sr-only';
    heading.id = `${prefix}-title`;
    popup.append(heading);
    document.body.append(popup);

    const announcement = document.createElement('p');
    announcement.className = 'permissions-sr-only';
    announcement.setAttribute('role', 'status');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    document.body.append(announcement);

    let stage = STAGE.closed;
    let active = null;
    let animation = null;
    let animationRevision = 0;
    let announcementTimer;
    let positionFrame = 0;
    let settingsDialog = null;
    let settings = null;
    let settingsRows = null;
    const attached = new WeakSet();
    let activeInfo = null;
    let infoCount = 0;

    function closeInfo() {
      if (!activeInfo) return;
      const {panel, button} = activeInfo;
      activeInfo = null;
      if (panel.matches(':popover-open')) panel.hidePopover();
      panel.hidden = true;
      button.setAttribute('aria-expanded', 'false');
    }

    function infoLayout(button) {
      const ancestors = [];
      for (let element = button.parentElement; element; element = element.parentElement) {
        ancestors.push({element, left:element.scrollLeft, top:element.scrollTop});
      }
      return {width:innerWidth, height:innerHeight, left:scrollX, top:scrollY, ancestors};
    }
    function infoLayoutChanged() {
      const layout = activeInfo?.layout;
      return !layout || layout.width !== innerWidth || layout.height !== innerHeight ||
        layout.left !== scrollX || layout.top !== scrollY ||
        layout.ancestors.some(({element, left, top}) => element.scrollLeft !== left || element.scrollTop !== top);
    }
    function attachInfoInteraction(wrap, topLayer) {
      const button = wrap.querySelector('.permission-info-button');
      const panel = wrap.querySelector('.permission-info-panel');
      function showInfo() {
        if (activeInfo?.button !== button) closeInfo();
        panel.hidden = false;
        if (topLayer && !panel.matches(':popover-open')) panel.showPopover();
        button.setAttribute('aria-expanded', 'true');
        const anchor = button.getBoundingClientRect();
        const box = panel.getBoundingClientRect();
        const inset = 12;
        const top = anchor.top - box.height - 8;
        panel.style.left = `${Math.max(inset, Math.min(anchor.left + anchor.width / 2 - box.width / 2, innerWidth - box.width - inset))}px`;
        panel.style.top = `${top >= inset ? top : Math.min(anchor.bottom + 8, innerHeight - box.height - inset)}px`;
        activeInfo = {button, panel, wrap, layout:topLayer ? infoLayout(button) : null};
      }
      wrap.addEventListener('pointerenter', showInfo);
      wrap.addEventListener('pointerleave', () => {
        if (activeInfo?.button === button && !wrap.contains(document.activeElement)) closeInfo();
      });
      wrap.addEventListener('focusin', showInfo);
      wrap.addEventListener('focusout', event => {
        if (activeInfo?.button === button && !wrap.contains(event.relatedTarget)) closeInfo();
      });
      button.addEventListener('click', showInfo);
    }

    function createInfo(kind, {variant = 'standard', topLayer = false} = {}) {
      const read = kind === 'read';
      const label = read ? 'Read' : 'Write';
      const id = `${prefix}-info-${kind}-${++infoCount}`;
      const wrap = document.createElement('span');
      wrap.className = 'permission-info';
      wrap.innerHTML = `
          <button class="permission-info-button" type="button" aria-label="${label} information" aria-controls="${id}-info" aria-expanded="false">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 7v4"/><circle cx="8" cy="4.75" r=".65" fill="currentColor" stroke="none"/></svg>
          </button>
          <span id="${id}-info" class="permission-info-panel" role="region" aria-label="${label} information" hidden>
            <span class="permission-info-description"></span>
            ${read ? '<a class="permissions-manage" href="https://canary.gowisdom.ai/settings/my-connections">Manage</a>' : ''}
          </span>`;
      wrap.querySelector('.permission-info-description').textContent = (INFO_COPY[variant] || INFO_COPY.standard)[read ? 'read' : 'write'];
      if (topLayer) wrap.querySelector('.permission-info-panel').setAttribute('popover', 'manual');
      attachInfoInteraction(wrap, topLayer);
      return wrap;
    }
    function createColumnHeader(kind, options) {
      const heading = document.createElement('div');
      heading.className = 'permission-column-heading';
      const label = document.createElement('span');
      label.textContent = kind === 'read' ? 'Read' : 'Write';
      heading.append(label, createInfo(kind, options));
      return heading;
    }

    function createTableCells(app) {
      return ['read', 'write'].map(kind => {
        const read = kind === 'read';
        const label = read ? 'Read' : 'Write';
        const id = `${prefix}-${app.id}-${kind}`;
        const cell = document.createElement('td');
        cell.className = 'permission-cell';
        const control = document.createElement('div');
        control.className = 'permissions-row permission-table-control';
        const toggle = document.createElement('button');
        toggle.id = id;
        toggle.className = 'permissions-switch';
        toggle.type = 'button';
        toggle.setAttribute('role', 'switch');
        toggle.setAttribute('aria-label', `${app.name} ${label}`);
        toggle.setAttribute('aria-checked', String(read || app.writeEnabled === true));
        toggle.setAttribute('aria-describedby', `${id}-description`);
        toggle.disabled = read;
        const thumb = document.createElement('span');
        thumb.className = 'permissions-switch-thumb';
        toggle.append(thumb);
        const description = document.createElement('span');
        description.id = `${id}-description`;
        description.className = 'permissions-sr-only';
        description.textContent = read
          ? `Your Owl can always look things up in ${app.name}.`
          : writeDescription(app);
        if (!read) toggle.addEventListener('click', () => {
          app.writeEnabled = app.writeEnabled !== true;
          toggle.setAttribute('aria-checked', String(app.writeEnabled));
          description.textContent = writeDescription(app);
          announce(`${app.name} write access ${app.writeEnabled ? 'on' : 'off'}.`);
        });
        control.append(toggle, description);
        cell.append(control);
        return cell;
      });
    }

    document.addEventListener('pointerdown', event => {
      if (activeInfo && !activeInfo.wrap.contains(event.target)) closeInfo();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && activeInfo) {
        const button = activeInfo.button;
        button.focus({preventScroll: true});
        closeInfo();
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    const closeInfoOnLayoutChange = () => { if (activeInfo && infoLayoutChanged()) closeInfo(); };
    window.addEventListener('resize', closeInfoOnLayoutChange);
    window.addEventListener('scroll', closeInfoOnLayoutChange, true);

    function announce(text) {
      clearTimeout(announcementTimer);
      announcement.textContent = '';
      announcementTimer = setTimeout(() => {
        announcement.textContent = text;
      }, TIMING.announceChange);
    }

    function writeDescription(app) {
      const noun = app.id === 'notion' ? 'pages' : app.id === 'google-drive' ? 'files' : app.id === 'linear' ? 'issues' : 'items';
      return `Allow creating new ${noun}, editing existing ${noun}, and moving or deleting them`;
    }

    function createRows(container, id, getApp, manage) {
      const rows = document.createElement('div');
      rows.className = 'permissions-rows';
      rows.innerHTML = `
        <div class="permissions-row">
          <button id="${id}-read" class="permissions-switch" type="button" role="switch" aria-checked="true" aria-labelledby="${id}-read-label" aria-describedby="${id}-read-description" disabled><span class="permissions-switch-thumb"></span></button>
          <div class="permissions-copy">
            <span id="${id}-read-label" class="permissions-label permissions-label-disabled">Read</span>
            <p id="${id}-read-description" class="permissions-description"></p>
            ${manage ? '<a class="permissions-manage" href="https://canary.gowisdom.ai/settings/my-connections">Manage</a>' : ''}
          </div>
        </div>
        <div class="permissions-row">
          <button id="${id}-write" class="permissions-switch" type="button" role="switch" aria-checked="false" aria-labelledby="${id}-write-label" aria-describedby="${id}-write-description"><span class="permissions-switch-thumb"></span></button>
          <div class="permissions-copy">
            <label id="${id}-write-label" class="permissions-label permissions-write-label" for="${id}-write">Write</label>
            <p id="${id}-write-description" class="permissions-description"></p>
          </div>
        </div>`;
      container.append(rows);
      const write = rows.querySelector(`#${id}-write`);
      const readDescription = rows.querySelector(`#${id}-read-description`);
      const description = rows.querySelector(`#${id}-write-description`);
      write.addEventListener('click', () => {
        const app = getApp();
        if (!app) return;
        app.writeEnabled = app.writeEnabled !== true;
        write.setAttribute('aria-checked', String(app.writeEnabled));
        description.textContent = writeDescription(app);
        announce(`${app.name} write access ${app.writeEnabled ? 'on' : 'off'}.`);
      });
      return {
        update(app) {
          if (typeof app.writeEnabled !== 'boolean') app.writeEnabled = false;
          readDescription.textContent = `Your Owl can always look things up in ${app.name}.`;
          description.textContent = writeDescription(app);
          write.setAttribute('aria-checked', String(app.writeEnabled));
        }
      };
    }

    const rows = createRows(popup, prefix, () => active?.app, true);

    function visible(element) {
      return element?.isConnected && !element.closest('[hidden], [inert]') && element.getClientRects().length > 0;
    }

    function stopAnimation() {
      ++animationRevision;
      animation?.cancel();
      animation = null;
    }

    function close({ immediate = false, restoreFocus = false } = {}) {
      closeInfo();
      if (settingsDialog?.open) {
        if (settings) settings.restoreFocus = restoreFocus;
        settingsDialog.close();
      }
      if (stage === STAGE.closed) return;
      const trigger = active?.trigger;
      trigger?.setAttribute('aria-expanded', 'false');
      if (restoreFocus && visible(trigger)) trigger.focus({ preventScroll: true });
      const currentStyle = getComputedStyle(popup);
      const start = { opacity: currentStyle.opacity, transform: currentStyle.transform };
      popup.inert = true;
      stopAnimation();
      stage = STAGE.closing;
      const revision = animationRevision;
      const finish = () => {
        if (revision !== animationRevision) return;
        animation?.cancel();
        popup.hidden = true;
        popup.inert = false;
        stage = STAGE.closed;
        active = null;
        animation = null;
      };
      if (immediate || reducedMotion.matches || !popup.animate) {
        finish();
        return;
      }
      animation = popup.animate([
        start,
        { opacity: 0, transform: `translateY(${popup.dataset.side === 'above' ? -MENU.offsetY : MENU.offsetY}px) scale(${MENU.initialScale})` }
      ], { duration: TIMING.closeMenu, easing: 'ease-out', fill: 'forwards' });
      animation.finished.then(finish).catch(() => {});
    }

    function position() {
      positionFrame = 0;
      if (!active || stage === STAGE.closed || stage === STAGE.closing) return;
      const trigger = active.trigger;
      const box = trigger.getBoundingClientRect();
      const viewport = window.visualViewport;
      const viewportLeft = viewport?.offsetLeft || 0;
      const viewportTop = viewport?.offsetTop || 0;
      const viewportWidth = viewport?.width || innerWidth;
      const viewportHeight = viewport?.height || innerHeight;
      const right = viewportLeft + viewportWidth;
      const bottom = viewportTop + viewportHeight;
      if (!visible(trigger) || box.bottom <= viewportTop || box.top >= bottom || box.right <= viewportLeft || box.left >= right) {
        close({ immediate: true });
        return;
      }
      const card = trigger.closest('.integration-card')?.getBoundingClientRect() || box;
      const width = Math.min(MENU.width, viewportWidth - MENU.viewportInset * 2);
      popup.style.width = `${Math.max(0, width)}px`;
      popup.style.maxHeight = `${Math.max(0, viewportHeight - MENU.viewportInset * 2)}px`;
      const height = popup.getBoundingClientRect().height;
      const below = bottom - card.bottom - MENU.gap - MENU.viewportInset;
      const above = card.top - viewportTop - MENU.gap - MENU.viewportInset;
      const flip = below < height && above > below;
      const top = flip ? card.top - MENU.gap - height : card.bottom + MENU.gap;
      popup.dataset.side = flip ? 'above' : 'below';
      popup.style.transformOrigin = flip ? 'right bottom' : 'right top';
      popup.style.left = `${Math.min(Math.max(card.right - width, viewportLeft + MENU.viewportInset), right - width - MENU.viewportInset)}px`;
      popup.style.top = `${Math.max(viewportTop + MENU.viewportInset, Math.min(top, bottom - height - MENU.viewportInset))}px`;
    }

    function schedulePosition() {
      if (active && !positionFrame) positionFrame = requestAnimationFrame(position);
    }

    function open(trigger, app) {
      if (active?.trigger === trigger && stage !== STAGE.closed && stage !== STAGE.closing) {
        close({ restoreFocus: true });
        return;
      }
      const reversing = active?.trigger === trigger && stage === STAGE.closing;
      const currentStyle = reversing ? getComputedStyle(popup) : null;
      const start = currentStyle ? { opacity: currentStyle.opacity, transform: currentStyle.transform } : null;
      active?.trigger.setAttribute('aria-expanded', 'false');
      stopAnimation();
      active = { trigger, app };
      stage = STAGE.opening;
      popup.inert = false;
      heading.textContent = `${app.name} permissions`;
      rows.update(app);
      popup.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      position();
      if (stage === STAGE.closed) return;
      popup.focus({ preventScroll: true });
      const revision = animationRevision;
      if (reducedMotion.matches || !popup.animate) {
        stage = STAGE.open;
        return;
      }
      animation = popup.animate([
        start || { opacity: 0, transform: `translateY(${popup.dataset.side === 'above' ? -MENU.offsetY : MENU.offsetY}px) scale(${MENU.initialScale})` },
        { opacity: 1, transform: 'translateY(0) scale(1)' }
      ], { duration: TIMING.openMenu, easing: MENU.easing });
      animation.finished.then(() => {
        if (revision === animationRevision) { stage = STAGE.open; animation = null; }
      }).catch(() => {});
    }

    function ensureSettings() {
      if (settingsDialog) return;
      settingsDialog = document.createElement('dialog');
      settingsDialog.className = 'permissions-settings-dialog';
      settingsDialog.setAttribute('aria-labelledby', `${prefix}-settings-title`);
      settingsDialog.setAttribute('aria-describedby', `${prefix}-settings-description`);
      settingsDialog.innerHTML = `
        <h2 id="${prefix}-settings-title" class="permissions-settings-title"></h2>
        <p id="${prefix}-settings-description" class="permissions-settings-description"></p>
        <div class="permissions-settings-controls"></div>
        <div class="permissions-settings-actions">
          <button type="button" class="permissions-disconnect">Disconnect</button>
          <button type="button" class="permissions-settings-close">Close</button>
        </div>`;
      document.body.append(settingsDialog);
      settingsRows = createRows(settingsDialog.querySelector('.permissions-settings-controls'), `${prefix}-settings`, () => settings?.app, false);
      settingsDialog.querySelector('.permissions-settings-close').addEventListener('click', () => settingsDialog.close());
      settingsDialog.querySelector('.permissions-disconnect').addEventListener('click', () => {
        const app = settings?.app;
        if (!app) return;
        settings.restoreFocus = false;
        settingsDialog.close();
        close({ immediate: true });
        if (onDisconnect) onDisconnect(app);
        announce(`${app.name} disconnected.`);
      });
      settingsDialog.addEventListener('click', event => {
        if (event.target !== settingsDialog) return;
        const b = settingsDialog.getBoundingClientRect();
        if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) settingsDialog.close();
      });
      settingsDialog.addEventListener('close', () => {
        if (settingsDialog.open) return;
        const previous = settings;
        settings = null;
        if (previous?.restoreFocus && visible(previous.trigger)) previous.trigger.focus({ preventScroll: true });
      });
    }

    function openSettings(app, trigger) {
      close({ immediate: true });
      ensureSettings();
      settings = { app, trigger, restoreFocus: true };
      settingsDialog.querySelector('.permissions-settings-title').textContent = `${app.name} connection`;
      settingsDialog.querySelector('.permissions-settings-description').textContent = `Manage how your Owl can use ${app.name}.`;
      settingsRows.update(app);
      settingsDialog.showModal();
      settingsDialog.querySelector('.permissions-settings-close').focus({ preventScroll: true });
    }

    function nextPageControl(trigger) {
      const controls = [...document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')]
        .filter(el => el.tabIndex >= 0 && !el.disabled && visible(el) && !popup.contains(el) && !settingsDialog?.contains(el));
      const index = controls.indexOf(trigger);
      return index < 0 ? null : controls[index + 1] || trigger;
    }

    popup.addEventListener('keydown', event => {
      if (event.key !== 'Tab' || !active) return;
      const controls = [...popup.querySelectorAll('button:not(:disabled),a[href]')].filter(visible);
      const first = controls[0];
      const last = controls.at(-1);
      const back = event.shiftKey && (document.activeElement === first || document.activeElement === popup);
      const forward = !event.shiftKey && document.activeElement === last;
      if (!back && !forward) return;
      event.preventDefault();
      const target = back ? active.trigger : nextPageControl(active.trigger);
      close({ immediate: true });
      target?.focus({ preventScroll: true });
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !active || stage === STAGE.closed) return;
      event.preventDefault();
      event.stopPropagation();
      close({ restoreFocus: true });
    }, true);
    document.addEventListener('pointerdown', event => {
      if (active && !popup.contains(event.target) && !active.trigger.contains(event.target)) close();
    });
    document.addEventListener('focusin', event => {
      if (active && !popup.contains(event.target) && !active.trigger.contains(event.target)) close();
    });
    document.addEventListener('click', event => {
      if (event.target.closest('a[href]')) close({ immediate: true });
    });
    window.addEventListener('resize', schedulePosition);
    window.addEventListener('scroll', schedulePosition, true);
    window.visualViewport?.addEventListener('resize', schedulePosition);
    window.visualViewport?.addEventListener('scroll', schedulePosition);
    window.addEventListener('pet-sidebar-change', schedulePosition);
    for (const name of ['popstate', 'hashchange', 'connections:leave']) {
      window.addEventListener(name, () => close({ immediate: true }));
    }

    return {
      createInfo,
      closeInfo,
      createColumnHeader,
      createTableCells,
      attach(trigger, app) {
        if (attached.has(trigger)) return;
        attached.add(trigger);
        trigger.dataset.permissionsTrigger = '';
        trigger.dataset.permissionsApp = app.id;
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.setAttribute('aria-controls', prefix);
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-label', `${app.name} connected, manage permissions`);
        trigger.addEventListener('click', () => open(trigger, app));
        trigger.addEventListener('keydown', event => {
          if (event.key !== 'ArrowDown') return;
          event.preventDefault();
          if (active?.trigger === trigger && stage !== STAGE.closing) popup.focus({ preventScroll: true });
          else open(trigger, app);
        });
      },
      close
    };
  };
})();
