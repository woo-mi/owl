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
  const normalizeVersion = version => ['connected', 'no', 'claude-style'].includes(version) ? version : 'connected';
  const readVersion = () => normalizeVersion(new URL(location.href).searchParams.get('version'));
  const isClaudeStyle = () => readVersion() === 'claude-style';
  const confirmationStorageKey = 'owl-new-onboarding-claude-confirm-writes';
  function readConfirmationPreference() {
    try { return localStorage.getItem(confirmationStorageKey) !== 'false'; }
    catch { return true; }
  }
  let confirmBeforeWrite = readConfirmationPreference();
  const confirmationPanel = document.querySelector('#write-confirmation');
  const confirmationSwitch = document.querySelector('#confirm-before-write');
  const confirmationDescription = document.querySelector('#write-confirmation-description');
  const confirmationNote = document.querySelector('#connect-confirmation-note');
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
    getWriteConfirmation: () => isClaudeStyle() ? confirmBeforeWrite : null,
    onDisconnect(app) {
      app.connected = false;
      render();
      notice(`${app.name} disconnected`);
      const reconnect = suggestions.querySelector(`[data-app="${app.id}"] .card-action`);
      (reconnect || document.querySelector('#browse-all')).focus({preventScroll:true});
    }
  });
  for (const kind of ['read', 'write']) {
    document.querySelector(`#current-${kind}-heading`).append(permissions.createColumnHeader(kind));
  }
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
    const row = document.createElement('tr');
    row.dataset.app = app.id;
    const appCell = document.createElement('th');
    appCell.scope = 'row';
    const identity = document.createElement('div');
    identity.className = 'current-app-identity';
    identity.append(appIcon(app), appTitle(app));
    appCell.append(identity);
    const statusCell = document.createElement('td');
    statusCell.className = 'connection-status-cell';
    statusCell.append(connectedStatus(app));
    row.append(appCell, ...permissions.createTableCells(app), statusCell);
    return row;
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
    document.querySelector('#current-write-heading').replaceChildren(permissions.createColumnHeader('write'));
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
    alwaysAllowSwitch.setAttribute('aria-checked', String(app.alwaysAllow));
    connectDialog.showModal();
  }
  function notice(message) {
    const element = document.querySelector('#notice');
    clearTimeout(noticeTimer); element.textContent = message; element.hidden = false;
    noticeTimer = setTimeout(() => { element.hidden = true; }, 3200);
  }
  function syncWriteConfirmation() {
    const claude = isClaudeStyle();
    confirmationPanel.hidden = !claude;
    confirmationSwitch.setAttribute('aria-checked', String(confirmBeforeWrite));
    confirmationDescription.textContent = confirmBeforeWrite
      ? 'Owl will ask for your approval before creating, editing, moving, or deleting anything.'
      : 'Owl can make changes in apps with Write enabled without asking first.';
    confirmationNote.hidden = !claude;
    confirmationNote.textContent = confirmBeforeWrite
      ? 'Always confirm before writing is on. Owl will ask for approval before every change in this app.'
      : 'Always confirm before writing is off. With Write enabled, Owl can make changes in this app without asking first.';
    alwaysAllowSwitch.closest('.connection-always-allow').hidden = claude;
    if (claude) connectionsDescription.textContent = 'Connect your apps and choose what your Owl can read or change.';
    else connectionsDescription.innerHTML = originalConnectionsDescription;
  }
  confirmationSwitch.addEventListener('click', () => {
    confirmBeforeWrite = !confirmBeforeWrite;
    try { localStorage.setItem(confirmationStorageKey, String(confirmBeforeWrite)); } catch {}
    syncWriteConfirmation();
    render();
  });
  window.addEventListener('storage', event => {
    if (event.key !== confirmationStorageKey && event.key !== null) return;
    confirmBeforeWrite = readConfirmationPreference();
    if (!isClaudeStyle()) return;
    syncWriteConfirmation();
    render();
  });
  alwaysAllowSwitch.addEventListener('click', () => {
    alwaysAllowSwitch.setAttribute('aria-checked', String(alwaysAllowSwitch.getAttribute('aria-checked') !== 'true'));
  });
  document.querySelector('#confirm-connect').addEventListener('click', () => {
    if (!pendingApp) return;
    if (!isClaudeStyle()) pendingApp.alwaysAllow = alwaysAllowSwitch.getAttribute('aria-checked') === 'true';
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
    syncWriteConfirmation();
    apps.forEach(app => { app.connected = selected !== 'no' && initialConnections.has(app.id); });
    render();
  }
  window.addEventListener('connections:version-change', event => {
    applyVersion(event.detail?.version);
    window.scrollTo({top:0,behavior:'instant'});
  });
  applyVersion(readVersion());
})();
