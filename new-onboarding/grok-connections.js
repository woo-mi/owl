(() => {
  'use strict';

  const storageKey = 'owl-new-onboarding-grok-app-permissions';
  const policies = [
    ['auto-review', 'Auto-review'],
    ['ask-first', 'Ask first'],
    ['always-allow', 'Always allow'],
    ['never-allow', 'Never allow']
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

  window.createGrokConnectionsController = ({onDisconnect, onNotice} = {}) => {
    const dialog = node('dialog', 'grok-app-dialog');
    dialog.id = 'grok-app-dialog';
    dialog.setAttribute('aria-labelledby', 'grok-app-title');
    dialog.innerHTML = `
      <header class="grok-dialog-toolbar">
        <button class="grok-dialog-back grok-icon-button" type="button" aria-label="Back to connections"></button>
        <h2 id="grok-app-title"></h2>
        <button class="grok-dialog-close grok-icon-button" type="button" aria-label="Close app details"></button>
      </header>
      <div class="grok-dialog-body">
        <header class="grok-app-summary">
          <img class="grok-app-icon" alt="" width="52" height="52">
          <h3 class="grok-app-name"></h3>
          <button class="grok-uninstall" type="button">Uninstall</button>
        </header>
        <p class="grok-app-description"></p>
        <section class="grok-detail-section" aria-labelledby="grok-accounts-heading">
          <h3 class="grok-section-label" id="grok-accounts-heading">Accounts</h3>
          <div class="grok-detail-card grok-account-row">
            <span class="grok-account-email"></span><span class="grok-connected-badge">Connected</span>
          </div>
        </section>
        <section class="grok-detail-section" aria-labelledby="grok-connectors-heading">
          <h3 class="grok-section-label" id="grok-connectors-heading">Apps <span class="grok-tool-count">1</span></h3>
          <div class="grok-detail-card grok-connector-row"><div class="grok-connector-copy"><strong></strong><small>Connector</small></div></div>
        </section>
        <section class="grok-detail-section grok-permissions" aria-labelledby="grok-permissions-heading">
          <h3 class="grok-section-label" id="grok-permissions-heading">Tool permissions</h3>
          <label class="grok-always-allow-row">
            <input id="grok-always-allow" class="grok-checkbox" type="checkbox" aria-label="Always allow" aria-describedby="grok-allow-description">
            <span class="grok-always-allow-copy"><strong>Always allow</strong><small>Allow this app to run tools without asking first.</small></span>
          </label>
          <p id="grok-allow-description" class="grok-permission-note">Always allow skips your own Ask first rules for this app. Your team’s rules still apply.</p>
          <div class="grok-policy-groups"></div>
        </section>
        <section class="grok-detail-section" aria-labelledby="grok-information-heading">
          <h3 class="grok-section-label" id="grok-information-heading">Information</h3>
          <dl class="grok-detail-card grok-information-list">
            <div><dt>Capabilities</dt><dd>1 app</dd></div>
            <div><dt>Category</dt><dd>Connected app</dd></div>
          </dl>
        </section>
      </div>`;
    document.body.append(dialog);
    const body = dialog.querySelector('.grok-dialog-body');
    const title = dialog.querySelector('#grok-app-title');
    const allow = dialog.querySelector('#grok-always-allow');
    const closeButton = dialog.querySelector('.grok-dialog-close');
    const backButton = dialog.querySelector('.grok-dialog-back');
    const groups = dialog.querySelector('.grok-policy-groups');
    backButton.append(icon('m14 5-7 7 7 7'));
    closeButton.append(icon('m6 6 12 12M18 6 6 18'));
    dialog.querySelector('.grok-connector-row').prepend(icon('M8 3v5m8-5v5M6 8h12v4a6 6 0 0 1-12 0V8Zm6 10v4'));

    let activeApp = null;
    let returnFocus = null;
    let stored = readStored();

    function readStored() {
      try {
        const parsed = JSON.parse(localStorage.getItem(storageKey));
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      } catch { return {}; }
    }
    function settingsFor(app) {
      const saved = stored[app.id];
      const valid = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
      const policy = (value, fallback) => policies.some(([id]) => id === value) ? value : fallback;
      return {
        alwaysAllow: valid.alwaysAllow === true,
        reads: policy(valid.reads, 'auto-review'),
        writes: policy(valid.writes, app.id === 'linear' ? 'never-allow' : 'ask-first')
      };
    }
    function save(app, updates) {
      stored[app.id] = {...settingsFor(app), ...updates};
      try { localStorage.setItem(storageKey, JSON.stringify(stored)); } catch {}
      if (activeApp?.id === app.id) syncControls();
    }
    function syncControls() {
      if (!activeApp) return;
      const settings = settingsFor(activeApp);
      allow.checked = settings.alwaysAllow;
      groups.querySelectorAll('select').forEach(select => {
        select.value = settings.alwaysAllow ? 'always-allow' : settings[select.dataset.kind];
        select.disabled = settings.alwaysAllow;
      });
    }
    function createStatus() {
      const status = node('span', 'grok-connected-status');
      const check = node('span', 'grok-connected-check');
      check.setAttribute('aria-hidden', 'true');
      check.append(icon('m5 12 4 4L19 6'));
      status.append(check, node('span', '', 'Connected'));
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
      image.src = `assets/connections/${app.icon}`;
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
      const expander = node('button', 'grok-policy-expander');
      expander.type = 'button';
      expander.setAttribute('aria-expanded', 'false');
      expander.setAttribute('aria-controls', `grok-${kind}-tools`);
      expander.append(icon('m9 5 7 7-7 7'), node('span', '', label), node('span', 'grok-tool-count', tools.length));
      const select = node('select', 'grok-policy-select');
      select.dataset.kind = kind;
      select.setAttribute('aria-label', `${label} permission`);
      policies.forEach(([value, text]) => {
        const option = node('option', '', text);
        option.value = value;
        select.append(option);
      });
      const list = node('ul', 'grok-tool-list');
      list.id = `grok-${kind}-tools`;
      list.hidden = true;
      tools.forEach(tool => list.append(node('li', '', tool)));
      expander.addEventListener('click', () => {
        list.hidden = !list.hidden;
        expander.setAttribute('aria-expanded', String(!list.hidden));
      });
      select.addEventListener('change', () => {
        if (!activeApp) return;
        save(activeApp, {[kind]:select.value});
        onNotice?.(`${activeApp.name}: ${label.toLowerCase()} set to ${select.selectedOptions[0].textContent}`);
      });
      row.append(expander, select);
      group.append(row, list);
      return group;
    }
    function open(app, trigger) {
      if (dialog.open) close({restoreFocus:false});
      activeApp = app;
      returnFocus = trigger || document.activeElement;
      const data = capabilities[app.id] || {description:`Connect your work in ${app.name}.`, reads:['Search information', 'Read details'], writes:['Create items', 'Update items']};
      title.textContent = app.name;
      dialog.querySelector('.grok-app-name').textContent = app.name;
      dialog.querySelector('.grok-app-icon').src = `assets/connections/${app.icon}`;
      dialog.querySelector('.grok-app-description').textContent = data.description;
      dialog.querySelector('.grok-account-email').textContent = document.querySelector('.account-copy strong')?.textContent.trim() || 'Connected account';
      dialog.querySelector('.grok-connector-copy strong').textContent = app.name;
      dialog.querySelector('.grok-uninstall').setAttribute('aria-label', `Uninstall ${app.name}`);
      groups.replaceChildren(createPolicyGroup('reads', data.reads), createPolicyGroup('writes', data.writes));
      syncControls();
      dialog.showModal();
      body.scrollTop = 0;
      dialog.scrollTop = 0;
      closeButton.focus({preventScroll:true});
    }
    function close({restoreFocus = true} = {}) {
      const trigger = returnFocus;
      activeApp = null;
      returnFocus = null;
      if (dialog.open) dialog.close();
      if (restoreFocus && trigger?.isConnected) trigger.focus({preventScroll:true});
    }
    allow.addEventListener('change', () => {
      if (!activeApp) return;
      save(activeApp, {alwaysAllow:allow.checked});
      onNotice?.(`${activeApp.name}: Always allow ${allow.checked ? 'on' : 'off'}`);
    });
    backButton.addEventListener('click', () => close());
    closeButton.addEventListener('click', () => close());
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
    dialog.querySelector('.grok-uninstall').addEventListener('click', () => {
      const app = activeApp;
      if (!app) return;
      close({restoreFocus:false});
      onDisconnect?.(app);
    });
    window.addEventListener('storage', event => {
      if (event.key !== storageKey && event.key !== null) return;
      stored = readStored();
      syncControls();
    });

    return {
      createRow, createStatus, open, close,
      getAlwaysAllow: app => settingsFor(app).alwaysAllow,
      setAlwaysAllow: (app, value) => save(app, {alwaysAllow:value === true})
    };
  };
})();
