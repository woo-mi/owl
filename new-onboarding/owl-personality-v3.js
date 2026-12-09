(() => {
  'use strict';
  const settings = {slack:false, email:false, slackRecipient:'', emailAddress:'', length:'short', personality:'direct'};
  const destinations = {
    slack:{setting:'slackRecipient', label:'Slack recipient', placeholder:'e.g. DM to @ayush', type:'text', autocomplete:'off'},
    email:{setting:'emailAddress', label:'Email address', placeholder:'e.g. you@company.com', type:'email', autocomplete:'email'}
  };
  const identity = {name:"Ayush's Owl", studio:null, color:window.OwlStudioArtwork.defaultColor};
  const examples = {
    direct: {
      short:'Tell me what you want to work on. I’ll help you plan the next step.',
      standard:'Tell me what you want to work on. I’ll help you break it down, choose a priority, and plan the next step.',
      detailed:'Tell me what you want to work on. I’ll help you define the goal, break the work into clear steps, and identify what you need. Then we’ll choose the next action.'
    },
    friendly: {
      short:'What would you like to work on? I’m happy to help you find the next step.',
      standard:'What would you like to work on? We can break it down together and make a clear plan for your next step.',
      detailed:'Tell me what you’d like to work on. We’ll look at your goal, break it into manageable steps, and choose a good place to start. I’ll help you keep the plan clear along the way.'
    }
  };
  let host;
  let events;
  const snapshot = () => ({...settings});
  const choices = (key, items) => items.map(([value,label]) => `<label class="personality-radio"><input type="radio" name="owl-personality-${key}" value="${value}" data-personality-setting="${key}"><span>${label}</span></label>`).join('');
  const deliveryRow = (key, label) => {
    const destination = destinations[key];
    return `<div class="personality-delivery-row">
      <div class="personality-delivery-copy" data-personality-edit="${key}">
        <div class="personality-delivery-heading">
          <p class="personality-field-label" id="personality-${key}-label">${label}</p>
          <button type="button" class="personality-secondary personality-destination-trigger" id="personality-${key}-hint" aria-label="Add ${destination.label.toLowerCase()}" aria-controls="personality-${key}-destination">${destination.placeholder}</button>
          <input class="personality-destination" id="personality-${key}-destination" type="${destination.type}" aria-label="${destination.label}" placeholder="${destination.placeholder}" autocomplete="${destination.autocomplete}" autocapitalize="none" spellcheck="false" data-personality-destination="${key}" hidden disabled>
          <button class="personality-switch" type="button" role="switch" aria-checked="false" aria-labelledby="personality-${key}-label" aria-controls="personality-${key}-destination" data-personality-delivery="${key}"><span class="personality-switch-track" aria-hidden="true"><span></span></span></button>
        </div>
      </div>
    </div>`;
  };

  function build() {
    host = document.getElementById('personality-view');
    if (!host) return false;
    events = new AbortController();
    host.setAttribute('aria-labelledby', 'personality-title');
    host.innerHTML = `<header class="heading">
      <h1 id="personality-title" tabindex="-1">How should we work together?</h1>
      <p>Choose how I reply and where I send important updates.</p>
    </header>
    <div class="owl-personality-identity">
      <div id="personality-owl-preview" class="owl-personality-preview" role="img" aria-label="Your Owl preview"></div>
      <span id="personality-name-pill" class="owl-personality-name-pill"></span>
    </div>
    <div class="owl-personality-settings">
      <section class="personality-delivery" aria-labelledby="personality-delivery-title">
        <h2 id="personality-delivery-title" class="personality-section-title">Delivery</h2>
        ${deliveryRow('slack','Slack')}${deliveryRow('email','Email')}
      </section>
      <section class="personality-replies" aria-labelledby="personality-replies-title">
        <h2 id="personality-replies-title" class="personality-section-title">Reply style</h2>
        <fieldset class="personality-choice-group personality-inline-group"><legend class="sr-only">Length</legend>
          <p class="personality-field-label" aria-hidden="true">Length</p>
          <div class="personality-radio-options">${choices('length',[['short','Short'],['standard','Standard'],['detailed','Detailed']])}</div>
        </fieldset>
        <fieldset class="personality-choice-group personality-inline-group"><legend class="sr-only">Personality</legend>
          <p class="personality-field-label" aria-hidden="true">Personality</p>
          <div class="personality-radio-options">${choices('personality',[['direct','Direct'],['friendly','Friendly']])}</div>
        </fieldset>
        <div class="personality-example"><p class="personality-example-label">Example reply</p><p id="personality-example-copy" aria-live="polite" aria-atomic="true"></p></div>
      </section>
    </div>
    <div class="footer-spacer"></div>
    <footer class="flow-footer personality-footer">
      <button id="personality-skip" class="footer-action secondary" type="button">Skip for now</button>
      <ol class="progress" aria-label="Setup progress: step 4 of 4"><li aria-label="Step 1 completed"></li><li aria-label="Step 2 completed"></li><li aria-label="Step 3 completed"></li><li class="is-current" aria-current="step" aria-label="Step 4: Owl preferences"></li></ol>
      <button id="personality-continue" class="footer-action primary" type="button">Continue</button>
    </footer>`;
    host.addEventListener('click', event => {
      const edit = event.target.closest('[data-personality-edit]');
      if (edit && !event.target.closest('[data-personality-destination], [data-personality-delivery]')) {
        const key = edit.dataset.personalityEdit;
        if (!settings[key]) {
          settings[key] = true;
          renderDelivery(key);
        }
        host.querySelector(`#personality-${key}-destination`).focus({preventScroll:true});
      }
      const toggle = event.target.closest('[data-personality-delivery]');
      if (toggle) {
        const key = toggle.dataset.personalityDelivery;
        settings[key] = !settings[key];
        renderDelivery(key);
        if (settings[key]) host.querySelector(`#personality-${key}-destination`).focus({preventScroll:true});
      }
      const action = event.target.closest('#personality-continue, #personality-skip');
      if (action) window.dispatchEvent(new CustomEvent(action.id === 'personality-continue' ? 'owl-personality:save' : 'owl-personality:skip', {detail:snapshot()}));
    }, {signal:events.signal});
    host.addEventListener('input', event => {
      const input = event.target.closest('[data-personality-destination]');
      if (input) settings[destinations[input.dataset.personalityDestination].setting] = input.value;
    }, {signal:events.signal});
    host.addEventListener('change', event => {
      const input = event.target.closest('[data-personality-setting]');
      if (!input?.checked) return;
      settings[input.dataset.personalitySetting] = input.value;
      renderExample();
    }, {signal:events.signal});
    return true;
  }
  function renderDelivery(key) {
    const enabled = settings[key];
    const input = host.querySelector(`#personality-${key}-destination`);
    host.querySelector(`[data-personality-delivery="${key}"]`).setAttribute('aria-checked', String(enabled));
    host.querySelector(`#personality-${key}-hint`).hidden = enabled;
    input.hidden = !enabled;
    input.disabled = !enabled;
    input.value = settings[destinations[key].setting];
  }
  function renderExample() {
    host.querySelector('#personality-example-copy').textContent = examples[settings.personality][settings.length];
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
    Object.keys(destinations).forEach(renderDelivery);
    host.querySelectorAll('[data-personality-setting]').forEach(input => { input.checked = settings[input.dataset.personalitySetting] === input.value; });
    renderExample();
  }
  function close() {
    events?.abort();
    host = undefined;
  }
  window.OwlPersonalityV3 = Object.freeze({open, snapshot, close});
})();
