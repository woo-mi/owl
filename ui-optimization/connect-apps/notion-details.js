(() => {
  'use strict';

  const storageKey = 'owl-ui-connect-apps-permissions';
  const assetBase = new URL('../../new-onboarding/assets/connections/', document.currentScript.src);
  const policies = [
    ['always-allow', 'Always allow'],
    ['auto-review', 'Auto-review'],
    ['ask-first', 'Needs approval'],
    ['never-allow', 'Blocked']
  ];
  // Representative capabilities for this interaction prototype.
  const capabilities = {
    notion: {description:'Search, read, and manage your pages and databases.', reads:['Search pages', 'Read page content', 'View databases'], writes:['Create pages', 'Edit page content', 'Update database items']},
    'google-drive': {description:'Find, read, and organize your files and documents.', reads:['Search files', 'Read documents', 'View file details'], writes:['Create files', 'Update documents', 'Move files']},
    linear: {description:'Find issues, follow projects, and manage your team’s work.', reads:['Search issues', 'Read issue details', 'View projects'], writes:['Create issues', 'Update issues', 'Add comments']},
    'google-calendar': {description:'View your schedule and manage calendar events.', reads:['View calendars', 'Find events', 'Check availability'], writes:['Create events', 'Update events', 'Respond to invitations']},
    github: {description:'Search repositories, follow issues, and work on pull requests.', reads:['Search repositories', 'Read issues', 'View pull requests'], writes:['Create issues', 'Add comments', 'Update pull requests']},
    brex: {description:'Review expenses, receipts, and company spending.', reads:['View expenses', 'Read receipts', 'View spending limits'], writes:['Create expenses', 'Update expense details', 'Upload receipts']},
    gitlab: {description:'Explore projects, follow issues, and manage merge requests.', reads:['Search projects', 'Read issues', 'View merge requests'], writes:['Create issues', 'Add comments', 'Update merge requests']},
    jira: {description:'Search issues and manage work across your projects.', reads:['Search issues', 'Read issue details', 'View projects'], writes:['Create issues', 'Update issues', 'Add comments']},
    asana: {description:'Follow projects and manage tasks with your team.', reads:['Search tasks', 'Read task details', 'View projects'], writes:['Create tasks', 'Update tasks', 'Add comments']},
    slack: {description:'Find conversations and stay in touch with your team.', reads:['Search messages', 'Read conversations', 'View channels'], writes:['Send messages', 'Edit messages', 'Add reactions']},
    gong: {description:'Review customer conversations and follow up on meetings.', reads:['Search calls', 'Read transcripts', 'View call details'], writes:['Add comments', 'Update call details', 'Create follow-up notes']}
  };
  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const toolId = label => label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const appCapabilities = app => capabilities[app.id] || {description:`Connect your work in ${app.name}.`, reads:['Search information', 'Read details'], writes:['Create items', 'Update items']};
  const policyLabel = value => policies.find(([id]) => id === value)?.[1] || 'Mixed';
  const icon = path => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.5');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    shape.setAttribute('d', path);
    svg.append(shape);
    return svg;
  };

  window.createGrokConnectionsController = ({onNotice, permissions, accountEmail = 'woo-mi@wisdom.ai'} = {}) => {
    const dialog = node('dialog', 'grok-app-dialog');
    dialog.id = 'grok-app-dialog';
    dialog.setAttribute('aria-labelledby', 'grok-app-title');
    dialog.setAttribute('aria-describedby', 'grok-app-description');
    dialog.innerHTML = `
      <button class="grok-dialog-close grok-icon-button" type="button" aria-label="Close app details"></button>
      <div class="grok-dialog-body">
        <header class="grok-app-summary">
          <img class="grok-app-icon" alt="" width="44" height="44">
          <div class="grok-app-copy">
            <h2 class="grok-app-name" id="grok-app-title"></h2>
            <p class="grok-app-description" id="grok-app-description"></p>
          </div>
        </header>
        <section class="grok-detail-section" aria-labelledby="grok-accounts-heading">
          <h3 class="grok-section-label" id="grok-accounts-heading">Accounts</h3>
          <div class="grok-detail-card grok-account-row">
            <span class="grok-account-email"></span><span class="grok-connected-badge"></span>
          </div>
        </section>
        <section class="grok-detail-section grok-permissions" aria-labelledby="grok-permissions-heading">
          <h3 class="grok-section-label" id="grok-permissions-heading">Tool permissions</h3>
          <label class="grok-always-allow-row">
            <input id="grok-always-allow" class="grok-checkbox" type="checkbox" aria-label="Always allow" aria-describedby="grok-allow-description">
            <span class="grok-always-allow-copy"><strong>Always allow</strong><small id="grok-allow-description">Allow this app to run tools without asking first.</small></span>
          </label>
          <div class="grok-policy-groups"></div>
        </section>
        <section class="grok-detail-section" aria-labelledby="grok-information-heading">
          <h3 class="grok-section-label" id="grok-information-heading">Information</h3>
          <dl class="grok-detail-card grok-information-list">
            <div><dt>Capabilities</dt><dd>1 app</dd></div>
            <div><dt>Category</dt><dd>Connected app</dd></div>
          </dl>
        </section>
      </div>
      <footer class="grok-dialog-actions">
        <button class="grok-dialog-cancel onboarding-button secondary" type="button">Cancel</button>
        <button class="grok-dialog-manage onboarding-button primary" type="button">Manage</button>
      </footer>`;
    document.body.append(dialog);
    const body = dialog.querySelector('.grok-dialog-body');
    const title = dialog.querySelector('#grok-app-title');
    const allow = dialog.querySelector('#grok-always-allow');
    const closeButton = dialog.querySelector('.grok-dialog-close');
    const groups = dialog.querySelector('.grok-policy-groups');
    const menu = node('div', 'grok-policy-menu');
    menu.id = 'grok-policy-menu';
    menu.setAttribute('popover', 'manual');
    menu.setAttribute('role', 'menu');
    menu.hidden = true;
    menu.style.position = 'fixed';
    menu.style.inset = 'auto';
    menu.style.margin = '0';
    menu.style.overflowY = 'auto';
    const menuOptions = policies.map(([value, label]) => {
      const option = node('button', 'grok-policy-option');
      option.type = 'button';
      option.dataset.policy = value;
      option.setAttribute('role', 'menuitemradio');
      option.setAttribute('aria-checked', 'false');
      option.tabIndex = -1;
      option.append(node('span', '', label), icon('m5 12 4 4L19 6'));
      option.addEventListener('click', () => choosePolicy(value));
      menu.append(option);
      return option;
    });
    dialog.append(menu);
    closeButton.append(icon('m6 6 12 12M18 6 6 18'));
    dialog.querySelector('.grok-connected-badge').append(createConnectedChip());

    let activeApp = null;
    let draft = null;
    let returnFocus = null;
    let stored = readStored();
    let menuTrigger = null;
    let menuLayout = null;
    let typeahead = '';
    let typeaheadTimer;

    function readStored(fallback = {}) {
      try {
        const parsed = JSON.parse(localStorage.getItem(storageKey));
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      } catch { return fallback; }
    }
    function settingsFor(app) {
      const saved = stored[app.id];
      const valid = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
      const policy = (value, fallback) => policies.some(([id]) => id === value) ? value : fallback;
      const savedTools = valid.toolPolicies && typeof valid.toolPolicies === 'object' ? valid.toolPolicies : {};
      const toolPolicies = Object.fromEntries(['reads', 'writes'].map(kind => {
        const overrides = savedTools[kind] && typeof savedTools[kind] === 'object' && !Array.isArray(savedTools[kind]) ? savedTools[kind] : {};
        return [kind, Object.fromEntries(appCapabilities(app)[kind].flatMap(label => {
          const id = toolId(label);
          const value = policy(overrides[id], null);
          return value ? [[id, value]] : [];
        }))];
      }));
      return {
        alwaysAllow: valid.alwaysAllow === true,
        reads: policy(valid.reads, 'auto-review'),
        writes: policy(valid.writes, app.id === 'linear' ? 'never-allow' : 'ask-first'),
        toolPolicies
      };
    }
    function save(app, updates) {
      // Merge against the latest committed apps, not the dialog's opening snapshot.
      stored = readStored(stored);
      stored[app.id] = {...settingsFor(app), ...updates};
      try { localStorage.setItem(storageKey, JSON.stringify(stored)); } catch {}
      if (activeApp?.id === app.id && !draft) syncControls();
    }
    function updateDraft(updates) {
      if (!activeApp || !draft) return;
      draft = {...draft, ...updates};
      syncControls();
    }
    function syncControls() {
      if (!activeApp) return;
      const settings = draft || settingsFor(activeApp);
      const menuHadFocus = menu.contains(document.activeElement);
      closeMenu({restoreFocus:menuHadFocus});
      allow.checked = settings.alwaysAllow;
      groups.querySelectorAll('.grok-policy-trigger').forEach(trigger => {
        const value = effectivePolicy(settings, trigger.dataset.kind, trigger.dataset.tool);
        const label = policyLabel(value);
        trigger.querySelector('.grok-policy-label').textContent = label;
        trigger.setAttribute('aria-label', `${trigger.dataset.policyName} permission: ${label}`);
      });
    }
    function effectivePolicy(settings, kind, tool) {
      if (settings.alwaysAllow) return 'always-allow';
      if (tool) return settings.toolPolicies[kind][tool] || settings[kind];
      const values = appCapabilities(activeApp)[kind].map(label => settings.toolPolicies[kind][toolId(label)] || settings[kind]);
      return values.every(value => value === values[0]) ? values[0] : 'mixed';
    }
    function closeMenu({restoreFocus = true} = {}) {
      const trigger = menuTrigger;
      menuTrigger = null;
      menuLayout = null;
      clearTimeout(typeaheadTimer);
      typeahead = '';
      if (menu.matches(':popover-open')) menu.hidePopover();
      menu.hidden = true;
      trigger?.setAttribute('aria-expanded', 'false');
      if (restoreFocus && trigger?.isConnected && !trigger.disabled) trigger.focus({preventScroll:true});
    }
    function positionMenu() {
      const anchor = menuTrigger.getBoundingClientRect();
      const inset = 12;
      const gap = 6;
      menu.style.maxHeight = `${Math.max(0, innerHeight - inset * 2)}px`;
      const naturalHeight = menu.getBoundingClientRect().height;
      const below = innerHeight - anchor.bottom - inset - gap;
      const above = anchor.top - inset - gap;
      const openBelow = below >= naturalHeight || below >= above;
      menu.style.maxHeight = `${Math.max(0, openBelow ? below : above)}px`;
      const bounds = menu.getBoundingClientRect();
      const top = openBelow ? anchor.bottom + gap : anchor.top - gap - bounds.height;
      menu.style.left = `${Math.max(inset, Math.min(anchor.right - bounds.width, innerWidth - bounds.width - inset))}px`;
      menu.style.top = `${Math.max(inset, Math.min(top, innerHeight - bounds.height - inset))}px`;
    }
    function captureMenuLayout(trigger) {
      const ancestors = [];
      for (let element = trigger.parentElement; element; element = element.parentElement) {
        ancestors.push({element, left:element.scrollLeft, top:element.scrollTop});
      }
      return {width:innerWidth, height:innerHeight, left:scrollX, top:scrollY, ancestors};
    }
    function menuLayoutChanged() {
      return menuLayout && (menuLayout.width !== innerWidth || menuLayout.height !== innerHeight ||
        menuLayout.left !== scrollX || menuLayout.top !== scrollY ||
        menuLayout.ancestors.some(({element, left, top}) => element.scrollLeft !== left || element.scrollTop !== top));
    }
    function focusOption(index) {
      menuOptions.forEach((option, optionIndex) => { option.tabIndex = optionIndex === index ? 0 : -1; });
      menuOptions[index].focus({preventScroll:true});
      const item = menuOptions[index].getBoundingClientRect();
      const bounds = menu.getBoundingClientRect();
      if (item.top < bounds.top + 8) menu.scrollTop -= bounds.top + 8 - item.top;
      else if (item.bottom > bounds.bottom - 8) menu.scrollTop += item.bottom - bounds.bottom + 8;
    }
    function openMenu(trigger, edge) {
      if (!activeApp || trigger.disabled) return;
      permissions.closeInfo();
      if (menuTrigger === trigger && !edge) { closeMenu(); return; }
      closeMenu({restoreFocus:false});
      menuTrigger = trigger;
      trigger.setAttribute('aria-expanded', 'true');
      const selected = effectivePolicy(draft || settingsFor(activeApp), trigger.dataset.kind, trigger.dataset.tool);
      menu.setAttribute('aria-label', `${trigger.dataset.policyName} permission`);
      menuOptions.forEach(option => option.setAttribute('aria-checked', String(option.dataset.policy === selected)));
      menu.hidden = false;
      menu.showPopover();
      positionMenu();
      // A click can follow automatic scrolling whose event has not fired yet.
      // Dismiss only when the layout changes after this menu was positioned.
      menuLayout = captureMenuLayout(trigger);
      const selectedIndex = menuOptions.findIndex(option => option.dataset.policy === selected);
      focusOption(edge === 'first' ? 0 : edge === 'last' ? menuOptions.length - 1 : Math.max(0, selectedIndex));
    }
    function choosePolicy(value) {
      if (!activeApp || !draft || !menuTrigger || menuTrigger.disabled) return;
      const {kind, tool} = menuTrigger.dataset;
      if (draft.alwaysAllow && value === 'always-allow') {
        closeMenu();
        return;
      }
      // Editing one policy replaces the global override while preserving the
      // effective Always allow policy for the other groups and tools.
      const settings = draft.alwaysAllow ? {
        ...draft,
        alwaysAllow: false,
        reads: 'always-allow',
        writes: 'always-allow',
        toolPolicies: {reads: {}, writes: {}}
      } : draft;
      const toolPolicies = {...settings.toolPolicies, [kind]:{...settings.toolPolicies[kind]}};
      if (tool) {
        if (value === settings[kind]) delete toolPolicies[kind][tool];
        else toolPolicies[kind][tool] = value;
        updateDraft({...settings, toolPolicies});
      } else {
        toolPolicies[kind] = {};
        updateDraft({...settings, [kind]:value, toolPolicies});
      }
    }
    function createPolicyTrigger(kind, tool) {
      const trigger = node('button', 'grok-policy-trigger');
      trigger.type = 'button';
      trigger.dataset.kind = kind;
      trigger.dataset.policyName = tool || (kind === 'reads' ? 'Reads' : 'Writes');
      if (tool) trigger.dataset.tool = toolId(tool);
      trigger.setAttribute('aria-haspopup', 'menu');
      trigger.setAttribute('aria-controls', menu.id);
      trigger.setAttribute('aria-expanded', 'false');
      trigger.append(node('span', 'grok-policy-label'), icon('m6 9 6 6 6-6'));
      trigger.addEventListener('click', () => openMenu(trigger));
      trigger.addEventListener('keydown', event => {
        if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
        event.preventDefault();
        openMenu(trigger, event.key === 'ArrowDown' ? 'first' : 'last');
      });
      return trigger;
    }
    function createConnectedChip() {
      const chip = node('span', 'grok-connected-chip');
      const dot = node('span', 'grok-connected-dot');
      dot.setAttribute('aria-hidden', 'true');
      chip.append(dot, node('span', 'grok-connected-label', 'Connected'));
      return chip;
    }
    function createStatus() {
      const status = node('span', 'grok-connected-status');
      status.append(createConnectedChip());
      return status;
    }
    function createRow(app) {
      const row = node('tr', 'grok-app-row');
      row.dataset.app = app.id;
      const cell = node('td', 'grok-app-cell');
      cell.colSpan = 2;
      const button = node('button', 'grok-connection-row');
      button.type = 'button';
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-controls', dialog.id);
      button.setAttribute('aria-label', `${app.name}, Connected. View app details`);
      const image = node('img', 'grok-row-icon');
      image.src = new URL(app.icon, assetBase).href;
      image.alt = '';
      image.width = 24;
      image.height = 24;
      button.append(image, node('span', 'grok-row-name', app.name), createStatus(app));
      button.addEventListener('click', () => open(app, button));
      cell.append(button);
      row.append(cell);
      return row;
    }
    function createPolicyGroup(kind, tools) {
      const label = kind === 'reads' ? 'Reads' : 'Writes';
      const group = node('div', 'grok-policy-group');
      const row = node('div', 'grok-policy-row');
      const heading = node('div', 'grok-policy-heading');
      const expander = node('button', 'grok-policy-expander');
      expander.type = 'button';
      expander.setAttribute('aria-expanded', 'false');
      expander.setAttribute('aria-controls', `grok-${kind}-tools`);
      expander.append(icon('m9 5 7 7-7 7'), node('span', '', label));
      const info = permissions.createInfo(kind === 'reads' ? 'read' : 'write', {variant:'table', topLayer:true});
      info.addEventListener('pointerenter', () => closeMenu({restoreFocus:false}));
      info.addEventListener('focusin', () => closeMenu({restoreFocus:false}));
      heading.append(expander, node('span', 'grok-tool-count', tools.length), info);
      const trigger = createPolicyTrigger(kind);
      const list = node('ul', 'grok-tool-list');
      list.id = `grok-${kind}-tools`;
      list.hidden = true;
      tools.forEach(tool => {
        const toolRow = node('li', 'grok-tool-row');
        toolRow.append(node('span', 'grok-tool-name', tool), createPolicyTrigger(kind, tool));
        list.append(toolRow);
      });
      expander.addEventListener('click', () => {
        closeMenu({restoreFocus:false});
        permissions.closeInfo();
        list.hidden = !list.hidden;
        expander.setAttribute('aria-expanded', String(!list.hidden));
      });
      row.append(heading, trigger);
      group.append(row, list);
      return group;
    }
    function open(app, trigger) {
      if (dialog.open) close({restoreFocus:false});
      dialog.style.removeProperty('--grok-dialog-height');
      stored = readStored(stored);
      activeApp = app;
      draft = settingsFor(app);
      returnFocus = trigger || document.activeElement;
      const data = appCapabilities(app);
      title.textContent = app.name;
      dialog.querySelector('.grok-app-icon').src = new URL(app.icon, assetBase).href;
      dialog.querySelector('.grok-app-description').textContent = data.description;
      dialog.querySelector('.grok-account-email').textContent = accountEmail;
      groups.replaceChildren(createPolicyGroup('reads', data.reads), createPolicyGroup('writes', data.writes));
      syncControls();
      dialog.showModal();
      // Preserve the collapsed size while expanded tool lists scroll inside.
      dialog.style.setProperty('--grok-dialog-height', `${dialog.getBoundingClientRect().height}px`);
      body.scrollTop = 0;
      dialog.scrollTop = 0;
      closeButton.focus({preventScroll:true});
    }
    function close({restoreFocus = true} = {}) {
      const trigger = returnFocus;
      closeMenu({restoreFocus:false});
      permissions.closeInfo();
      activeApp = null;
      draft = null;
      returnFocus = null;
      if (dialog.open) dialog.close();
      dialog.style.removeProperty('--grok-dialog-height');
      if (restoreFocus && trigger?.isConnected) trigger.focus({preventScroll:true});
    }
    allow.addEventListener('change', () => {
      updateDraft({alwaysAllow:allow.checked});
    });
    menu.addEventListener('keydown', event => {
      let index = menuOptions.indexOf(document.activeElement);
      if (event.key === 'Tab') {
        event.preventDefault();
        const controls = [...dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href], [tabindex="0"]')]
          .filter(element => !menu.contains(element) && element.getClientRects().length && !element.closest('[hidden]'));
        const origin = controls.indexOf(menuTrigger);
        const target = controls[(origin + (event.shiftKey ? -1 : 1) + controls.length) % controls.length];
        closeMenu({restoreFocus:false});
        target?.focus();
        return;
      }
      if (event.key === 'ArrowDown') index = (index + 1) % menuOptions.length;
      else if (event.key === 'ArrowUp') index = (index - 1 + menuOptions.length) % menuOptions.length;
      else if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = menuOptions.length - 1;
      else if (event.key.length === 1 && /[a-z]/i.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
        clearTimeout(typeaheadTimer);
        typeahead += event.key.toLowerCase();
        const search = [...new Set(typeahead)].length === 1 ? typeahead[0] : typeahead;
        index = menuOptions.map((_, offset) => (Math.max(index, 0) + offset + 1) % menuOptions.length)
          .find(next => menuOptions[next].textContent.toLowerCase().startsWith(search)) ?? index;
        typeaheadTimer = setTimeout(() => { typeahead = ''; }, 700);
      } else return;
      event.preventDefault();
      focusOption(Math.max(0, index));
    });
    document.addEventListener('keydown', event => {
      if (!menuTrigger || event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      closeMenu();
    }, true);
    document.addEventListener('pointerdown', event => {
      if (menuTrigger && !menu.contains(event.target) && !menuTrigger.contains(event.target)) closeMenu({restoreFocus:false});
    });
    document.addEventListener('focusin', event => {
      if (menuTrigger && !menu.contains(event.target) && event.target !== menuTrigger) closeMenu({restoreFocus:false});
    });
    window.addEventListener('resize', () => {
      if (menuTrigger && menuLayoutChanged()) closeMenu({restoreFocus:false});
    });
    window.addEventListener('scroll', event => {
      if (menuTrigger && !menu.contains(event.target) && menuLayoutChanged()) closeMenu({restoreFocus:false});
    }, true);
    closeButton.addEventListener('click', () => close());
    dialog.querySelector('.grok-dialog-cancel').addEventListener('click', () => close());
    dialog.querySelector('.grok-dialog-manage').addEventListener('click', () => {
      if (!activeApp || !draft) return;
      const app = activeApp;
      save(app, draft);
      close();
      onNotice?.(`${app.name} permissions updated`);
    });
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      close();
    });
    dialog.addEventListener('close', () => {
      // Also cover callers that close the native dialog directly.
      if (!dialog.open && activeApp) close();
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
        event.stopImmediatePropagation();
        close();
      }
    });
    window.addEventListener('storage', event => {
      if (event.key !== storageKey && event.key !== null) return;
      stored = readStored(stored);
      if (!draft) syncControls();
    });

    return {
      createRow, createStatus, open, close,
      getAlwaysAllow: app => settingsFor(app).alwaysAllow,
      setAlwaysAllow: (app, value) => save(app, {alwaysAllow:value === true})
    };
  };
})();
