(() => {
  'use strict';
  const defaultRole = 'Product Designer';
  const settings = {role:defaultRole, slack:false, email:false, slackRecipient:'', emailAddress:'', length:'short', personality:'direct'};
  const roles = [
    'Product Designer',
    'Data Analyst', 'Business Analyst', 'Data Scientist', 'Business Intelligence Analyst',
    'Data Engineer', 'Product Manager', 'Operations Manager', 'Finance Analyst',
    'Marketing Analyst', 'Sales Analyst', 'Customer Success Manager',
    'Executive (C-Suite, VP, Director)', 'Consultant', 'Researcher'
  ];
  const identity = {name:"Ayush's Owl", studio:null, color:window.OwlStudioArtwork.defaultColor};
  let host;
  let events;
  const snapshot = () => ({...settings, role:settings.role.trim() || defaultRole});

  function build() {
    host = document.getElementById('personality-view');
    if (!host) return false;
    events = new AbortController();
    host.setAttribute('aria-labelledby', 'personality-title');
    host.innerHTML = `<header class="heading">
      <h1 id="personality-title" tabindex="-1">What do you do?</h1>
      <p>Is this right? We support you to work out what matters to you.</p>
    </header>
    <section class="owl-role-section" aria-label="Your role">
      <label class="personality-role-editor">
        <span class="personality-role-dot" aria-hidden="true"></span>
        <span class="personality-role-field">
          <span class="personality-role-mirror" aria-hidden="true"></span>
          <input id="personality-role" class="personality-role-title" type="text" aria-label="Your role" placeholder="Type your role" autocomplete="organization-title" maxlength="120">
        </span>
      </label>
      <div class="personality-role-options" role="group" aria-label="Choose your role">
        ${roles.map(role => `<button class="personality-role-chip" type="button" aria-pressed="false" data-role="${role}">${role}</button>`).join('')}
      </div>
    </section>
    <div class="owl-personality-identity">
      <div id="personality-owl-preview" class="owl-personality-preview" role="img" aria-label="Your Owl preview"></div>
      <span id="personality-name-pill" class="owl-personality-name-pill"></span>
    </div>
    <footer class="flow-footer personality-footer">
      <button id="personality-skip" class="footer-action secondary" type="button">Skip for now</button>
      <ol class="progress" aria-label="Setup progress: step 4 of 4"><li aria-label="Step 1 completed"></li><li aria-label="Step 2 completed"></li><li aria-label="Step 3 completed"></li><li class="is-current" aria-current="step" aria-label="Step 4: Owl preferences"></li></ol>
      <button id="personality-continue" class="footer-action primary" type="button">Continue</button>
    </footer>`;
    host.addEventListener('click', event => {
      const chip = event.target.closest('[data-role]');
      if (chip) {
        settings.role = chip.dataset.role;
        renderRole();
      }
      const action = event.target.closest('#personality-continue, #personality-skip');
      if (action) window.dispatchEvent(new CustomEvent(action.id === 'personality-continue' ? 'owl-personality:save' : 'owl-personality:skip', {detail:snapshot()}));
    }, {signal:events.signal});
    const roleInput = host.querySelector('#personality-role');
    roleInput.addEventListener('input', () => {
      settings.role = roleInput.value;
      renderRoleWidth();
      renderChips();
    }, {signal:events.signal});
    roleInput.addEventListener('blur', () => {
      settings.role = roleInput.value.trim() || defaultRole;
      renderRole();
    }, {signal:events.signal});
    roleInput.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        roleInput.blur();
      }
    }, {signal:events.signal});
    return true;
  }
  function renderChips() {
    const role = settings.role.trim().toLowerCase();
    host.querySelectorAll('[data-role]').forEach(chip => {
      chip.setAttribute('aria-pressed', String(chip.dataset.role.toLowerCase() === role));
    });
  }
  function renderRole() {
    host.querySelector('#personality-role').value = settings.role;
    renderRoleWidth();
    renderChips();
  }
  function renderRoleWidth() {
    host.querySelector('.personality-role-mirror').textContent = settings.role || 'Type your role';
  }
  function open({name, studio, color} = {}) {
    if (!host?.isConnected && !build()) return;
    if (typeof name === 'string' && name.trim()) identity.name = name.trim();
    if (studio) identity.studio = window.OwlStudioArtwork.normalize(studio);
    if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) identity.color = color;
    host.querySelector('#personality-name-pill').textContent = identity.name;
    const preview = host.querySelector('#personality-owl-preview');
    preview.innerHTML = window.Owl3DArtwork.render(identity.studio || window.OwlStudioArtwork.defaults, identity.color);
    preview.setAttribute('aria-label', `${identity.name} preview`);
    renderRole();
  }
  function close() {
    events?.abort();
    host = undefined;
  }
  window.OwlPersonalityV3 = Object.freeze({open, snapshot, close});
})();
