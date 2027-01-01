/* V2 starts as an independent copy of the current appearance screen. */
(() => {
  'use strict';
  const screen = document.querySelector('#appearance-view');
  const template = `
      <header class="heading">
        <h1 id="appearance-title" tabindex="-1">Make your Owl</h1>
        <p>Customize your Owl with a look that feels like you.</p>
      </header>
      <div class="owl-appearance-identity">
        <div class="owl-appearance-name-row" hidden>
          <button id="appearance-edit-name" class="owl-appearance-name-pill" type="button" aria-label="Edit Owl name">Ayush's Owl</button>
          <input id="appearance-name" type="text" aria-label="Owl name" maxlength="32" autocomplete="off" spellcheck="false" hidden>
          <p id="appearance-name-error" role="alert" hidden>Enter an owl name.</p>
        </div>
        <div class="eye-stage"><div class="owl-appearance-preview" role="img" aria-label="Your Owl preview"></div>
          <button type="button" class="eye-activity"></button>
        </div>
      </div>
      <div class="owl-appearance-controls">
        <div class="owl-appearance-tabs" role="tablist" aria-label="Customize owl features"></div>
        <p id="appearance-guidance" class="sr-only"></p>
        <div id="appearance-options" class="owl-appearance-options" role="tabpanel" aria-describedby="appearance-guidance"></div>
        <div class="owl-appearance-palette" id="appearance-colors" role="tabpanel" aria-labelledby="appearance-tab-color"></div>
      </div>
      <div class="footer-spacer"></div>
      <footer class="flow-footer">
        <button id="appearance-skip" class="footer-action secondary" type="button">Skip for now</button>
        <ol class="progress" aria-label="Setup progress: step 3 of 4">
          <li aria-label="Step 1: Connect your apps, completed"></li>
          <li aria-label="Step 2: Name your Owl, completed"></li>
          <li class="is-current" aria-current="step" aria-label="Step 3: Owl appearance"></li>
          <li aria-label="Step 4: Owl preferences"></li>
        </ol>
        <button id="appearance-continue" class="footer-action primary" type="button">Continue</button>
      </footer>
    `;
  let events;
  const art = window.Enlightened;
  const tabs = art.parts.map(part => ({...part,id:part.key,guidance:'Choose a '+part.label.toLowerCase()+' style.'}));
  tabs.push({id:'color',label:'Color set',guidance:'Choose a color set.',names:[]});
  tabs.push({id:'preset',label:'Preset',guidance:'Choose a complete owl design.',names:[]});
  function selectedPreset() {
    return art.presets.find(design=>Object.keys(art.defaults).every(key=>design[key]===draft.studio[key]));
  }
  function renderPresets(choices) {
    if (!choices.querySelector('[data-preset]')) {
      choices.innerHTML = art.presets.map((design,i) => {
        const description = art.parts.map(part=>part.names[design[part.key]]).join(', ');
        return `<button type="button" class="owl-appearance-option" data-preset="${i}" aria-label="Owl ${i+1}, ${description}, ${design.code}" title="${description}, ${design.code}">${art.render(design)}</button>`;
      }).join('');
    }
    const active = selectedPreset();
    choices.querySelectorAll('[data-preset]').forEach((button,i)=>{
      const selected = art.presets[i] === active;
      button.setAttribute('aria-pressed',String(selected));
    });
  }
  function palette() {
    const active = draft.studio.color;
    const button = i => {
      const {colors:[base,accent,face,ink,iris,bill],codes} = art.colorSets[i];
      const stripe = [base,accent,face,face === '#1D1C12' ? ink : iris,bill];
      const stops = [0,24,45,76,90,100];
      const gradient = stripe.map((hex,j)=>hex+' '+stops[j]+'% '+stops[j+1]+'%').join(',');
      return `<button type="button" class="owl-appearance-option owl-appearance-color" data-appearance-color="${i}" aria-label="Color set ${codes.join(' · ')}" title="${codes.join(' · ')}" aria-pressed="${active===i}"><span style="background:linear-gradient(140deg,${gradient});box-shadow:inset 0 0 0 1px #0001"></span></button>`;
    };
    const container = screen.querySelector('.owl-appearance-palette');
    const opening = container.hidden;
    container.hidden = currentTab !== 'color';
    if (container.hidden) return;
    if (opening) container.scrollTop = 0;
    if (!container.childElementCount) container.innerHTML = art.colorSets.map((_,i)=>button(i)).join('');
    Array.from(container.children).forEach((tile,i)=>tile.setAttribute('aria-pressed',String(i===active)));
  }
  let nameButton, nameInput, nameError;
  let draft, original, currentTab = 'head', editingName = false;
  const copy = value => ({name:value.name,color:value.color,studio:{...value.studio}});
  function build() {
    screen.innerHTML = template;
    events = new AbortController();
    nameButton = screen.querySelector('#appearance-edit-name');
    nameInput = screen.querySelector('#appearance-name');
    nameError = screen.querySelector('#appearance-name-error');
    screen.querySelector('.owl-appearance-tabs').innerHTML = tabs.map(tab => `<button type="button" id="appearance-tab-${tab.id}" role="tab" data-appearance-tab="${tab.id}" aria-controls="${tab.id === 'color' ? 'appearance-colors' : 'appearance-options'}" aria-selected="false" tabindex="-1">${tab.label}</button>`).join('');
    screen.addEventListener('click', onClick, {signal:events.signal});
    screen.addEventListener('keydown', onKeydown, {signal:events.signal});
    nameInput.addEventListener('input', clearNameError, {signal:events.signal});
    nameInput.addEventListener('blur', () => finishName(), {signal:events.signal});
  }
  const activities = ['Default','Analyzing','Thinking · Working','Building','Researching'];
  let eye = 0, cycle;
  function paintEyes() {
    const preview = screen.querySelector('.owl-appearance-preview');
    // Activity is temporary. Preserve the user's design and plain preset eyes.
    preview.innerHTML = art.render({...draft.studio,eye});
    const label = screen.querySelector('.eye-activity');
    label.textContent = eye === 0 ? '' : activities[eye]+'...';
    label.title = cycle ? 'Pause eye animation' : 'Play eye animation';
    label.setAttribute('aria-label',activities[eye]+'. '+label.title);
    preview.classList.toggle('eyes-paused',!cycle);
    if (cycle) {
      for (const pattern of preview.querySelectorAll('svg > g > g > path:first-child')) {
        const fade = pattern.animate(cycle.effect.getKeyframes(),cycle.effect.getTiming().duration);
        fade.startTime = cycle.startTime ?? document.timeline.currentTime;
      }
    }
  }
  function stopCycle() {
    cycle?.cancel();
    cycle = null;
  }
  function playCycle() {
    stopCycle();
    const stage = screen.querySelector('.eye-stage');
    // One clock for both fades, independent of SVG redraws during customization.
    const frames = [{opacity:0},{opacity:1,offset:.09},{opacity:1,offset:.91},{opacity:0}];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    cycle = stage.querySelector('.eye-activity').animate(reduced ? [{opacity:1},{opacity:1}] : frames,eye === 0 ? 3000 : 5000);
    cycle.onfinish = ()=>{
      if (screen.hidden) return stopCycle();
      eye = (eye+1)%activities.length;
      playCycle();
      paintEyes();
    };
  }
  function close() {
    stopCycle();
    events?.abort();
  }

  function renderName() {
    nameButton.textContent = draft.name;
    nameButton.hidden = editingName;
    nameInput.hidden = !editingName;
  }
  function clearNameError() {
    nameInput.removeAttribute('aria-invalid');
    nameInput.removeAttribute('aria-describedby');
    nameError.hidden = true;
  }
  function finishName({cancel = false, focus = false} = {}) {
    if (!editingName) return true;
    const name = nameInput.value.trim();
    if (!cancel && !name) {
      nameInput.setAttribute('aria-invalid','true');
      nameInput.setAttribute('aria-describedby','appearance-name-error');
      nameError.hidden = false;
      if (focus) nameInput.focus({preventScroll:true});
      return false;
    }
    if (!cancel) draft.name = name;
    editingName = false;
    clearNameError();
    renderName();
    if (focus) nameButton.focus({preventScroll:true});
    return true;
  }
  function render({notify = false} = {}) {
    const tab = tabs.find(item => item.id === currentTab);
    screen.dataset.appearanceTab = currentTab;
    screen.querySelectorAll('[data-appearance-tab]').forEach(button => {
      const selected = button.dataset.appearanceTab === currentTab;
      button.setAttribute('aria-selected',String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
    screen.querySelector('#appearance-guidance').textContent = tab.guidance;
    const choices = screen.querySelector('.owl-appearance-options');
    choices.setAttribute('aria-labelledby',`appearance-tab-${currentTab}`);
    choices.hidden = currentTab === 'color';
    if (currentTab === 'preset') renderPresets(choices);
    else choices.innerHTML = tab.names.map((label,id) => `<button type="button" class="owl-appearance-option" data-appearance-option="${id}" aria-pressed="${draft.studio[tab.key]===id}" aria-label="${label}"><span class="owl-appearance-option-art" aria-hidden="true">${art.icon(tab.key,id,draft.studio)}</span><span class="owl-appearance-option-label">${label}</span></button>`).join('');
    palette();
    const preview = screen.querySelector('.owl-appearance-preview');
    paintEyes();
    preview.setAttribute('aria-label','Owl: '+art.parts.map(t=>t.names[draft.studio[t.key]]).join(', ')+', '+(selectedPreset()?.code ?? art.colorSets[draft.studio.color].codes[0]));
    renderName();
    if (notify) window.dispatchEvent(new CustomEvent('owl-appearance:change',{detail:copy(draft)}));
  }
  function open({name,studio,color} = {}, {initialAppearance} = {}) {
    close();
    build();

    const design = art.normalize(studio);
    draft = {name:name?.trim() || "Ayush's Owl",color:art.colorSets[design.color].colors[0],studio:design};
    original = copy(initialAppearance || draft);
    currentTab = 'head';
    editingName = false;
    clearNameError();
    eye = 0;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) playCycle();
    window.addEventListener('owl-flow:change', event=>{
      if (event.detail.step !== 'appearance') stopCycle();
    },{signal:events.signal});
    render();
  }
  function onClick(event) {
    if (event.target.closest('.eye-activity')) {
      if (cycle) stopCycle();
      else playCycle();
      paintEyes();
      return;
    }
    if (event.target.closest('#appearance-edit-name')) {
      editingName = true;
      nameInput.value = draft.name;
      clearNameError();
      renderName();
      nameInput.focus({preventScroll:true});
      nameInput.select();
      return;
    }
    const tab = event.target.closest('button[data-appearance-tab]');
    if (tab) { currentTab = tab.dataset.appearanceTab;render();return; }
    const preset = event.target.closest('[data-preset]');
    if (preset) {
      draft.studio = art.normalize(art.presets[Number(preset.dataset.preset)]);
      eye = draft.studio.eye;
      draft.color = art.colorSets[draft.studio.color].colors[0];
      render({notify:true});
      return;
    }
    const option = event.target.closest('[data-appearance-option]');
    if (option) {
      const id = option.dataset.appearanceOption;
      draft.studio[tabs.find(item => item.id === currentTab).key] = Number(id);
      render({notify:true});
      screen.querySelector(`[data-appearance-option="${id}"]`).focus({preventScroll:true});
      return;
    }
    const color = event.target.closest('[data-appearance-color]');
    if (color) {
      draft.studio.color = Number(color.dataset.appearanceColor);
      draft.color = art.colorSets[draft.studio.color].colors[0];
      render({notify:true});
      screen.querySelector('[data-appearance-color="'+draft.studio.color+'"]').focus({preventScroll:true});
      return;
    }
    if (event.target.closest('#appearance-continue')) {
      if (!finishName({focus:true})) return;
      window.dispatchEvent(new CustomEvent('owl-appearance:save',{detail:copy(draft)}));
    }
    if (event.target.closest('#appearance-skip')) {
      window.dispatchEvent(new CustomEvent('owl-appearance:save',{detail:copy(original)}));
    }
  }
  function onKeydown(event) {
    if (event.target === nameInput && !event.isComposing && ['Enter','Escape'].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      finishName({cancel:event.key==='Escape',focus:true});
      return;
    }
    const tab = event.target.closest('button[data-appearance-tab]');
    if (!tab || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const index = tabs.findIndex(item => item.id === currentTab);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    currentTab = tabs[next].id;
    render();
    screen.querySelector(`[data-appearance-tab="${currentTab}"]`).focus({preventScroll:true});
  }
  window.OwlAppearanceV2 = Object.freeze({open, close, snapshot:() => draft && copy(draft)});
})();
