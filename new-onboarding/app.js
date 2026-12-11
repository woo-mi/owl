(() => {
  'use strict';
  const apps = [
    {id:'notion',name:'Notion',icon:'notion.svg'},
    {id:'google-drive',name:'Google Drive',icon:'google-drive.png'},
    {id:'linear',name:'Linear',icon:'linear.svg'},
    {id:'google-calendar',name:'Google Calendar',icon:'google-calendar.png'},
    {id:'github',name:'GitHub',icon:'github.png'},
    {id:'brex',name:'Brex',icon:'brex.png'},
    {id:'gitlab',name:'GitLab',icon:'gitlab.png'},
    {id:'jira',name:'Jira',icon:'jira.png',recommended:false},
    {id:'asana',name:'Asana',icon:'asana.png',recommended:false},
    {id:'slack',name:'Slack',icon:'slack.png',recommended:false},
    {id:'gong',name:'Gong',icon:'gong.png',recommended:false}
  ].map(app => ({...app,writeEnabled:app.id !== 'linear',alwaysAllow:false}));
  const initialConnections = new Set(['notion','google-drive','linear']);
  const normalizeVersion = version => ['connected', 'no', 'claude-style', 'grok-style'].includes(version) ? version : 'grok-style';
  const readVersion = () => normalizeVersion(new URL(location.href).searchParams.get('version'));
  const isClaudeStyle = () => readVersion() === 'claude-style';
  const isGrokStyle = () => readVersion() === 'grok-style';
  const accessStorageKey = 'owl-new-onboarding-claude-app-access';
  const accessOptions = [
    {value:'confirm', label:'Always confirm', description:'Ask for approval before every change when Write is enabled.'},
    {value:'read', label:'Read', description:'Allow Owl to read information in this app.'},
    {value:'write', label:'Write', description:'Allow Owl to make changes in this app. Always confirm controls whether approval is required.'}
  ];
  const legacyAccessValues = {'confirm':'confirm', 'read-only':'read', 'allow':'write'};
  function readAppAccess() {
    let stored = {};
    let defaultWriteMode = 'confirm';
    try {
      const raw = localStorage.getItem(accessStorageKey);
      if (raw === null) {
        // Preserve the previous global choice when first moving to per-app access.
        if (localStorage.getItem('owl-new-onboarding-claude-confirm-writes') === 'false') defaultWriteMode = 'allow';
      } else {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) stored = parsed;
      }
    } catch {}
    return Object.fromEntries(apps.map(app => {
      const saved = stored[app.id];
      const defaultValue = app.id === 'linear' ? 'read' : legacyAccessValues[defaultWriteMode];
      // Keep the previously selected control checked when migrating single-choice values.
      const selected = typeof saved === 'string' && Object.hasOwn(legacyAccessValues, saved)
        ? legacyAccessValues[saved] : defaultValue;
      const selections = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
      return [app.id, Object.fromEntries(accessOptions.map(option => [option.value,
        typeof selections[option.value] === 'boolean' ? selections[option.value] : option.value === selected
      ]))];
    }));
  }
  let appAccess = readAppAccess();
  const connectAccessField = document.querySelector('#connect-access-field');
  const connectAccess = document.querySelector('#connect-access');
  const connectionsDescription = document.querySelector('#connections-view .heading p');
  const originalConnectionsDescription = connectionsDescription.innerHTML;
  const current = document.querySelector('#current-apps');
  const currentSection = document.querySelector('#current-section');
  const account = document.querySelector('.account');
  const suggestions = document.querySelector('#suggested-apps');
  const connectDialog = document.querySelector('#connect-dialog');
  const alwaysAllowSwitch = document.querySelector('#connect-always-allow');
  const catalogDialog = document.querySelector('#catalog-dialog');
  const catalogList = document.querySelector('#catalog-list');
  const search = document.querySelector('#catalog-search');
  let pendingApp = null;
  let noticeTimer;
  let returnToCatalog = false;
  const permissions = window.createPermissionsController({
    onDisconnect(app) {
      app.connected = false;
      render();
      notice(`${app.name} disconnected`);
      const reconnect = suggestions.querySelector(`[data-app="${app.id}"] .card-action`);
      (reconnect || document.querySelector('#browse-all')).focus({preventScroll:true});
    }
  });
  const grokConnections = window.createGrokConnectionsController({
    onDisconnect(app) {
      app.connected = false;
      render();
      notice(`${app.name} disconnected`);
      const reconnect = suggestions.querySelector(`[data-app="${app.id}"] .card-action`);
      (reconnect || document.querySelector('#browse-all')).focus({preventScroll:true});
    },
    onNotice: notice
  });
  function appIcon(app) {
    const icon = document.createElement('img');
    icon.className = `app-icon${initialConnections.has(app.id) ? ' app-icon-small' : ''}`;
    icon.src = `assets/connections/${app.icon}`;
    icon.alt = '';
    icon.width = 34;
    icon.height = 34;
    return icon;
  }
  function appTitle(app) {
    const title = document.createElement('span');
    title.className = 'app-name';
    title.textContent = app.name;
    return title;
  }
  function connectedStatus(app) {
    if (isGrokStyle()) return grokConnections.createStatus(app);
    const status = document.createElement('span');
    status.className = 'card-action is-connected';
    status.setAttribute('role', 'img');
    status.setAttribute('aria-label', `${app.name} connected`);
    status.title = 'Connected';
    const check = document.createElement('span');
    check.className = 'connected-check';
    check.setAttribute('aria-hidden', 'true');
    status.append(check);
    return status;
  }
  function connectedRow(app) {
    if (isGrokStyle()) return grokConnections.createRow(app);
    const row = document.createElement('tr');
    row.dataset.app = app.id;
    if (isClaudeStyle()) row.dataset.appAccess = app.id;
    const appCell = document.createElement('th');
    appCell.scope = 'row';
    const identity = document.createElement('div');
    identity.className = 'current-app-identity';
    identity.append(appIcon(app), appTitle(app));
    appCell.append(identity);
    const statusCell = document.createElement('td');
    statusCell.className = 'connection-status-cell';
    statusCell.append(connectedStatus(app));
    row.append(appCell, ...(isClaudeStyle() ? createAccessCells(app) : permissions.createTableCells(app)), statusCell);
    return row;
  }
  function saveAppAccess(app, selections) {
    appAccess[app.id] = selections;
    try { localStorage.setItem(accessStorageKey, JSON.stringify(appAccess)); } catch {}
  }
  function createAccessInput(option, {name, selections, onChange}) {
    const input = document.createElement('input');
    const isSwitch = option.value !== 'confirm';
    input.type = 'checkbox';
    if (isSwitch) input.setAttribute('role', 'switch');
    input.name = `${name}-${option.value}`;
    input.value = option.value;
    input.className = `app-access-checkbox${isSwitch ? ' app-access-switch' : ''}`;
    input.checked = selections[option.value];
    input.setAttribute('aria-description', option.description);
    input.addEventListener('change', () => {
      onChange?.(option.value, input.checked);
    });
    return input;
  }
  function populateAccessOptions(group, {name, label, selections, visibleLegend = false}) {
    const legend = document.createElement('legend');
    legend.className = visibleLegend ? 'app-access-legend' : 'permissions-sr-only';
    legend.textContent = label;
    group.replaceChildren(legend);
    accessOptions.forEach(option => {
      const choice = document.createElement('label');
      choice.className = 'app-access-choice';
      const input = createAccessInput(option, {name, selections});
      const text = document.createElement('span');
      text.className = 'app-access-option-label';
      text.textContent = option.label;
      choice.append(input, text);
      group.append(choice);
    });
  }
  function createAccessCells(app) {
    return accessOptions.map(option => {
      const cell = document.createElement('td');
      cell.className = 'app-access-cell';
      const choice = document.createElement('label');
      choice.className = 'app-access-choice';
      const input = createAccessInput(option, {
        name: `app-access-${app.id}`,
        selections: appAccess[app.id],
        onChange(value, checked) {
          saveAppAccess(app, {...appAccess[app.id], [value]:checked});
          notice(`${app.name}: ${option.label} ${checked ? 'on' : 'off'}`);
        }
      });
      input.disabled = option.value === 'read';
      const label = document.createElement('span');
      label.className = 'permissions-sr-only';
      label.textContent = `${app.name}: ${option.label}`;
      choice.append(input, label);
      cell.append(choice);
      return cell;
    });
  }
  function renderPermissionHeadings() {
    const table = current.closest('table');
    const columns = ['app', ...(isGrokStyle() ? [] : isClaudeStyle() ? ['access-confirm', 'access-read-only', 'access-allow'] : ['permission', 'permission']), 'status'];
    table.querySelector('colgroup').replaceChildren(...columns.map(name => {
      const col = document.createElement('col');
      col.className = `${name}-column`;
      return col;
    }));
    const appHeading = document.createElement('th');
    appHeading.scope = 'col';
    appHeading.textContent = 'Apps';
    const permissionHeadings = isGrokStyle() ? [] : isClaudeStyle()
      ? accessOptions.map(option => {
        const heading = document.createElement('th');
        heading.scope = 'col';
        heading.className = 'app-access-heading';
        if (option.value === 'confirm') heading.textContent = option.label;
        else {
          const info = permissions.createColumnHeader(option.value);
          info.querySelector('.permission-info-description').textContent = option.value === 'read'
            ? 'Read access lets Owl read information in this app. It cannot be changed here for connected apps.'
            : 'Allow Owl to create, edit, move, or delete items in this app. Turn on Always confirm to approve every change.';
          heading.append(info);
        }
        return heading;
      })
      : ['read', 'write'].map(kind => {
        const heading = document.createElement('th');
        heading.scope = 'col';
        heading.id = `current-${kind}-heading`;
        heading.append(permissions.createColumnHeader(kind));
        return heading;
      });
    const statusHeading = document.createElement('th');
    statusHeading.scope = 'col';
    const statusLabel = document.createElement('span');
    statusLabel.className = 'permissions-sr-only';
    statusLabel.textContent = 'Status';
    statusHeading.append(statusLabel);
    table.querySelector('thead tr').replaceChildren(appHeading, ...permissionHeadings, statusHeading);
  }
  function card(app, compact = false) {
    const article = document.createElement('article');
    article.className = `integration-card${app.connected ? ' is-current' : ''}`;
    article.dataset.app = app.id;
    const action = app.connected ? connectedStatus(app) : document.createElement('button');
    if (!app.connected) {
      action.className = 'card-action';
      action.type = 'button';
      action.textContent = 'Connect';
      action.setAttribute('aria-label', `Connect ${app.name}`);
      action.addEventListener('click', () => openConnection(app, compact));
    }
    article.append(appIcon(app), appTitle(app), action);
    return article;
  }
  function render() {
    permissions.close({immediate:true});
    renderPermissionHeadings();
    const connectedApps = apps.filter(app => app.connected);
    current.replaceChildren(...connectedApps.map(connectedRow));
    currentSection.hidden = connectedApps.length === 0;
    const suggestedApps = apps.filter(app => !app.connected && app.recommended !== false);
    suggestions.replaceChildren(...suggestedApps.map(app => card(app)));
    document.querySelector('#suggested-section').hidden = suggestedApps.length === 0;
    renderCatalog();
  }
  function renderCatalog() {
    permissions.close({immediate:true});
    const query = search.value.trim().toLowerCase();
    const matches = apps.filter(app => app.name.toLowerCase().includes(query));
    catalogList.replaceChildren(...matches.map(app => card(app,true)));
    document.querySelector('#catalog-empty').hidden = matches.length > 0;
  }
  function openConnection(app, fromCatalog) {
    permissions.close({immediate:true});
    pendingApp = app; returnToCatalog = fromCatalog;
    if (catalogDialog.open) catalogDialog.close();
    document.querySelector('#connect-title').textContent = `Connect ${app.name}`;
    document.querySelector('#connect-description').textContent = `Give your Owl access to ${app.name} so it can help with your work.`;
    document.querySelector('#connect-icon').src = `assets/connections/${app.icon}`;
    document.querySelector('#confirm-connect').textContent = `Connect ${app.name}`;
    alwaysAllowSwitch.setAttribute('aria-checked', String(isGrokStyle() ? grokConnections.getAlwaysAllow(app) : app.alwaysAllow));
    populateAccessOptions(connectAccess, {
      name: 'connect-access', label: 'Access', selections: appAccess[app.id], visibleLegend: true
    });
    connectDialog.showModal();
  }
  function notice(message) {
    const element = document.querySelector('#notice');
    clearTimeout(noticeTimer); element.textContent = message; element.hidden = false;
    noticeTimer = setTimeout(() => { element.hidden = true; }, 3200);
  }
  function syncAccessUi() {
    const claude = isClaudeStyle();
    document.querySelector('#current-heading').textContent = (claude || isGrokStyle()) ? 'Active' : 'Current';
    document.querySelector('#suggested-heading').textContent = claude ? 'Not Active' : 'Integrations for you';
    connectAccessField.hidden = !claude;
    alwaysAllowSwitch.closest('.connection-always-allow').hidden = claude;
    if (claude) {
      connectionsDescription.textContent = 'Choose what your Owl can do in each app.';
      // Migrate on entry so a stale tab's global switch cannot change these choices.
      try { localStorage.setItem(accessStorageKey, JSON.stringify(appAccess)); } catch {}
    }
    else if (isGrokStyle()) {
      connectionsDescription.textContent = 'Connect your apps to help your Owl do more. Select a connected app to manage its permissions.';
    }
    else connectionsDescription.innerHTML = originalConnectionsDescription;
  }
  window.addEventListener('storage', event => {
    if (event.key !== accessStorageKey && event.key !== null) return;
    appAccess = readAppAccess();
    if (!isClaudeStyle()) return;
    // Update existing controls without closing dialogs or stealing focus.
    current.querySelectorAll('[data-app-access]').forEach(group => {
      group.querySelectorAll('input').forEach(input => {
        input.checked = appAccess[group.dataset.appAccess][input.value];
      });
    });
  });
  alwaysAllowSwitch.addEventListener('click', () => {
    alwaysAllowSwitch.setAttribute('aria-checked', String(alwaysAllowSwitch.getAttribute('aria-checked') !== 'true'));
  });
  document.querySelector('#confirm-connect').addEventListener('click', () => {
    if (!pendingApp) return;
    if (isClaudeStyle()) {
      const selections = Object.fromEntries([...connectAccess.querySelectorAll('input')]
        .map(input => [input.value, input.checked]));
      saveAppAccess(pendingApp, selections);
    }
    else if (isGrokStyle()) grokConnections.setAlwaysAllow(pendingApp, alwaysAllowSwitch.getAttribute('aria-checked') === 'true');
    else pendingApp.alwaysAllow = alwaysAllowSwitch.getAttribute('aria-checked') === 'true';
    pendingApp.connected = true;
    const name = pendingApp.name;
    returnToCatalog = false;
    connectDialog.close(); render(); notice(`${name} connected`);
    document.querySelector('#browse-all').focus();
  });
  document.querySelector('#browse-all').addEventListener('click', () => { search.value = ''; renderCatalog(); catalogDialog.showModal(); search.focus(); });
  search.addEventListener('input', renderCatalog);
  document.querySelectorAll('[data-close-dialog]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
  connectDialog.addEventListener('close', () => { pendingApp = null; if (returnToCatalog) {returnToCatalog = false; catalogDialog.showModal();} });
  document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('click', event => {
    const box = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
  }));
  window.addEventListener('prototype:nav', event => {
    const name = event.detail?.name;
    if (name === 'Connections') { window.OwlFlow?.connections(); }
    else if (name === 'Owls') window.OwlFlow?.home();
    else if (name === 'New Chat' || name === 'Chat') window.OwlFlow?.chat();
    else notice(`${name} is available in the Owl workspace`);
  });
  function dismissConnectionDialogs() {
    permissions.close({immediate:true});
    grokConnections.close({restoreFocus:false});
    returnToCatalog = false;
    pendingApp = null;
    connectDialog.close();
    catalogDialog.close();
    clearTimeout(noticeTimer);
    document.querySelector('#notice').hidden = true;
  }
  window.addEventListener('connections:leave', dismissConnectionDialogs);
  function applyVersion(version) {
    const selected = normalizeVersion(version);
    dismissConnectionDialogs();
    search.value = '';
    account.hidden = selected === 'no';
    document.body.dataset.connectionsVersion = selected;
    syncAccessUi();
    apps.forEach(app => { app.connected = selected !== 'no' && initialConnections.has(app.id); });
    render();
  }
  window.addEventListener('connections:version-change', event => {
    applyVersion(event.detail?.version);
    window.scrollTo({top:0,behavior:'instant'});
  });
  applyVersion(readVersion());
})();
