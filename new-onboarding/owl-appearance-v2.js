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
        <div class="owl-appearance-preview" role="img" aria-label="Your Owl preview"></div>
      </div>
      <div class="owl-appearance-controls">
        <div class="owl-appearance-tabs" role="tablist" aria-label="Customize owl features"></div>
        <p id="appearance-guidance" class="sr-only"></p>
        <div id="appearance-options" class="owl-appearance-options" role="tabpanel" aria-describedby="appearance-guidance"></div>
        <div class="owl-appearance-palette" role="group" aria-label="Owl color"></div>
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
  const art = window.Owl3DArtwork;
  const optionArt = window.OwlStudioArtwork;
  const tabs = [
    {id:'heads',key:'head',label:'Heads',guidance:'Choose a head style.'},
    {id:'eyes',key:'eyes',label:'Eyes',guidance:'Choose an eye style.'},
    {id:'goggles',key:'goggles',label:'Goggle',guidance:'Choose a goggle style.'},
    {id:'horns',key:'horns',label:'Horn',guidance:'Choose a horn style.'}
  ];
  // Representative casing midtones sampled from the supplied eight-color
  // reference after converting its embedded display profile to sRGB.
  const colors = [
    ['Cyan','#31B5D1'],['Silver','#B7B9B7'],
    ['Pink','#E76DD8'],['Green','#30B178'],
    ['Blue','#2B63DC'],['Orange','#D95C30'],
    ['Lavender','#7D82DB'],['Yellow','#D6C54D']
  ];
  const defaultColor = () => !['connected','no','claude-style'].includes(new URL(location.href).searchParams.get('version')) ? '#2B63DC' : '#D6C54D';
  let nameButton, nameInput, nameError;
  let draft, original, currentTab = 'heads', editingName = false;
  const copy = value => ({name:value.name,color:value.color,studio:{...value.studio}});
  function build() {
    screen.innerHTML = template;
    events = new AbortController();
    nameButton = screen.querySelector('#appearance-edit-name');
    nameInput = screen.querySelector('#appearance-name');
    nameError = screen.querySelector('#appearance-name-error');
    screen.querySelector('.owl-appearance-tabs').innerHTML = tabs.map(tab => `<button type="button" id="appearance-tab-${tab.id}" role="tab" data-appearance-tab="${tab.id}" aria-controls="appearance-options" aria-selected="false" tabindex="-1">${tab.label}</button>`).join('');
    const colorButton = ([label,color]) => `<button type="button" class="owl-appearance-color" data-appearance-color="${color}" aria-label="${label}" aria-pressed="false" title="${label}"><span style="background:${color}"></span></button>`;
    screen.querySelector('.owl-appearance-palette').innerHTML = [colors.slice(0,4),colors.slice(4)].map(row => `<div class="owl-appearance-color-row">${row.map(colorButton).join('')}</div>`).join('');
    screen.addEventListener('click', onClick, {signal:events.signal});
    screen.addEventListener('keydown', onKeydown, {signal:events.signal});
    nameInput.addEventListener('input', clearNameError, {signal:events.signal});
    nameInput.addEventListener('blur', () => finishName(), {signal:events.signal});
  }
  function close() {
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
    const optionColor = currentTab === 'goggles' ? '#' + [1,3,5].map(index => Math.round(parseInt(draft.color.slice(index,index+2),16)*.65+255*.35).toString(16).padStart(2,'0')).join('') : draft.color;
    choices.innerHTML = art.options[currentTab].map(({id,label}) => `<button type="button" class="owl-appearance-option" data-appearance-option="${id}" aria-pressed="${draft.studio[tab.key]===id}" aria-label="${label}"><span class="owl-appearance-option-art" aria-hidden="true">${optionArt.renderOption(currentTab,id,optionColor)}</span><span class="owl-appearance-option-label">${label}</span></button>`).join('');
    screen.querySelector('.owl-appearance-palette').hidden = currentTab !== 'heads';
    screen.querySelectorAll('[data-appearance-color]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.appearanceColor === draft.color)));
    const preview = screen.querySelector('.owl-appearance-preview');
    preview.innerHTML = art.render(draft.studio,draft.color,{preserveBodySize:true});
    const colorName = colors.find(([,color]) => color === draft.color)?.[0] || 'Yellow';
    preview.setAttribute('aria-label',`${colorName} Owl: ${tabs.map(item => art.options[item.id].find(option => option.id === draft.studio[item.key]).label + ' ' + item.label.toLowerCase()).join(', ')}`);
    renderName();
    if (notify) window.dispatchEvent(new CustomEvent('owl-appearance:change',{detail:copy(draft)}));
  }
  function open({name,studio,color} = {}, {initialAppearance} = {}) {
    close();
    build();
    draft = {name:name?.trim() || "Ayush's Owl",color:colors.some(([,value]) => value === color) ? color : defaultColor(),studio:art.normalize(studio)};
    original = copy(initialAppearance || draft);
    currentTab = 'heads';
    editingName = false;
    clearNameError();
    render();
  }
  function onClick(event) {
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
    const option = event.target.closest('[data-appearance-option]');
    if (option) {
      const id = option.dataset.appearanceOption;
      draft.studio[tabs.find(item => item.id === currentTab).key] = id;
      render({notify:true});
      screen.querySelector(`[data-appearance-option="${id}"]`).focus({preventScroll:true});
      return;
    }
    const color = event.target.closest('[data-appearance-color]');
    if (color) { draft.color = color.dataset.appearanceColor;render({notify:true});return; }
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
