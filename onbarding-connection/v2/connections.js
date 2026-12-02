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
    {id:'jira',name:'Jira',icon:'jira.png'},
    {id:'asana',name:'Asana',icon:'asana.png'},
    {id:'slack',name:'Slack',icon:'slack.png',recommended:false},
    {id:'gong',name:'Gong',icon:'gong.png',recommended:false}
  ].map(app => ({...app,writeEnabled:true,alwaysAllow:false}));
  const initialConnections = new Set(['notion','google-drive','linear']);
  const readVersion = () => new URL(location.href).searchParams.get('version') === 'no' ? 'no' : 'connected';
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
  function card(app, compact = false) {
    const article = document.createElement('article');
    article.className = `integration-card${app.connected ? ' is-current' : ''}`;
    article.dataset.app = app.id;
    const icon = document.createElement('img');
    icon.className = `app-icon${initialConnections.has(app.id) ? ' app-icon-small' : ''}`; icon.src = `assets/connections/${app.icon}`; icon.alt = ''; icon.width = 34; icon.height = 34;
    const title = document.createElement('span'); title.className = 'app-name'; title.textContent = app.name;
    const expandable = app.connected && !compact;
    const action = document.createElement(app.connected && compact ? 'span' : 'button');
    action.className = `card-action${app.connected ? ' is-connected' : ''}${expandable ? ' permission-trigger' : ''}`;
    if (app.connected) {
      action.innerHTML = '<span>Connected</span>';
      if (expandable) {
        action.type = 'button';
        action.setAttribute('aria-label', `${app.name} permissions`);
        action.insertAdjacentHTML('beforeend', '<svg class="permission-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>');
        permissions.attach(action, app);
      } else action.setAttribute('aria-label', `${app.name} connected`);
    } else {
      action.type = 'button'; action.textContent = 'Connect'; action.setAttribute('aria-label', `Connect ${app.name}`);
      action.addEventListener('click', () => openConnection(app, compact));
    }
    article.append(icon,title,action); return article;
  }
  function render() {
    permissions.close({immediate:true});
    const connectedApps = apps.filter(app => app.connected);
    current.replaceChildren(...connectedApps.map(app => card(app)));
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
  alwaysAllowSwitch.addEventListener('click', () => {
    alwaysAllowSwitch.setAttribute('aria-checked', String(alwaysAllowSwitch.getAttribute('aria-checked') !== 'true'));
  });
  document.querySelector('#confirm-connect').addEventListener('click', () => {
    if (!pendingApp) return;
    pendingApp.alwaysAllow = alwaysAllowSwitch.getAttribute('aria-checked') === 'true';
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
    else if (name === 'Owls' || name === 'New Chat' || name === 'Chat') window.location.href = '../../reply-ux-pattern/';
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
    const selected = version === 'no' ? 'no' : 'connected';
    dismissConnectionDialogs();
    search.value = '';
    account.hidden = selected === 'no';
    document.body.dataset.connectionsVersion = selected;
    apps.forEach(app => { app.connected = selected === 'connected' && initialConnections.has(app.id); });
    render();
  }
  window.addEventListener('connections:version-change', event => {
    applyVersion(event.detail?.version);
    window.scrollTo({top:0,behavior:'instant'});
  });
  applyVersion(readVersion());
})();
