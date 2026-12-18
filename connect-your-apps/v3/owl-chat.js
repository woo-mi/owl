(() => {
  'use strict';

  const routines = [
    {id:'morning-brief',name:'Morning brief',description:'Your day and open follow-ups',schedule:'Weekdays · 9 AM IST'},
    {id:'missed-follow-ups',name:'Catch missed follow-ups',description:'Work worth revisiting',schedule:'Weekdays · 4 PM IST'},
    {id:'weekly-recap',name:'Weekly action-item recap',description:'Decisions and open to-dos',schedule:'Friday · 4 PM IST'}
  ];
  const art = window.Owl3DArtwork;
  const context = {name:"Ayush's Owl",studio:null,color:art.defaultColor,preferences:{},identity:{},selection:[]};
  const freshConversation = () => ({draft:'',attachments:[],messages:[],routineDrafts:{},routineCardChoice:null});
  const conversations = {live:freshConversation(),'no-work':freshConversation(),v3:freshConversation(),v4:freshConversation()};
  const normalizeVersion = value => ['live','no-work','v3','v4'].includes(value) ? value : 'v3';
  let version = normalizeVersion(new URL(location.href).searchParams.get('chatVersion'));
  let host,composer,input,sendButton,attachmentInput,infoDialog,draftDialog,status;
  let draftRoutineId = null;
  let dialogOpener = null;
  let restoreDialogFocus = true;
  let scrollFrame = 0;
  let attachmentId = 0;
  let composerObserver;

  const current = () => conversations[version];
  const isContextChat = () => version === 'v3' || version === 'v4';
  const svg = (paths,extra='') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${paths}</svg>`;
  const icons = {
    chevron:svg('<path d="m9 6 6 6-6 6"/>'),
    plus:svg('<path d="M5 12h14M12 5v14"/>'),
    mic:svg('<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/>'),
    arrow:svg('<path d="m5 12 7-7 7 7M12 5v15"/>'),
    link:svg('<path d="M10 13a5 5 0 0 0 7 .1l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7-.1l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
    close:svg('<path d="m6 6 12 12M18 6 6 18"/>')
  };
  const bullet = text => `<div class="owl-chat-bullet"><span aria-hidden="true">•</span><p>${text}</p></div>`;
  const contextBubble = () => `<section class="owl-chat-bubble owl-chat-context" aria-label="Saved context"><h2>Saved context</h2><p>Product owner at WisdomAI</p>${bullet('Launch readiness and customer follow-ups.')}${bullet('Short review notes. Working with Kapil on the launch review.')}<button class="owl-chat-link" data-chat-action="context" type="button">View what Owl kept</button></section>`;
  const personalIdentityBubble = () => `<section class="owl-chat-bubble owl-chat-context" aria-label="Personal identity"><h2>Personal identity</h2><p>Product at WisdomAI</p>${bullet('Working on launch readiness and customer follow-ups')}<p>You can review it on <button class="owl-chat-link" data-chat-action="profile" type="button" aria-haspopup="dialog">profile</button>.</p></section>`;
  const whatMattersNowBubble = () => `<section class="owl-chat-bubble owl-chat-context" aria-label="What matters now"><h2>What matters now</h2><p>Wednesday’s launch review</p>${bullet('Get Wednesday’s launch review ready. Bring positioning, demo readiness and next owners together.')}<p>I can do more when you connect more apps <button class="owl-chat-link" data-chat-action="connections" type="button">here</button>.</p></section>`;
  function routineCard() {
    const scheduleIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 11h16"/></svg>';
    const choice = current().routineCardChoice;
    return `<article class="owl-chat-approval-card" aria-labelledby="chat-approval-title"${choice ? ' aria-describedby="chat-approval-answer" tabindex="-1" data-selected="true"' : ''}>
      ${choice ? `<div class="request-selected"><div class="selected-context"><h2 class="selected-question" id="chat-approval-title">${scheduleIcon}<span>Morning brief</span></h2><p>Weekdays · 9 AM IST · Only you</p></div><p class="selected-answer" id="chat-approval-answer">${choice === 'use' ? 'Added' : 'Skipped'}</p></div>` : `<header class="request-source">${scheduleIcon}<span>Routine</span></header>
      <div class="request-body"><dl class="request-fields">
        <div class="request-field"><dt>Type</dt><dd><h2 id="chat-approval-title">Morning brief</h2></dd></div>
        <div class="request-field"><dt>Description</dt><dd>Today’s priorities and follow-ups. Review your commitments and open action items to plan the day.</dd></div>
        <div class="request-field"><dt>Schedule</dt><dd>Weekdays · 9 AM IST</dd></div>
        <div class="request-field"><dt>Visibility</dt><dd>Only you</dd></div>
      </dl><div class="request-actions" aria-label="Routine controls"><button class="action secondary" data-chat-action="skip-routine" type="button">Skip</button><button class="action primary" data-chat-action="use-routine" type="button">Use</button></div></div>`}
    </article>`;
  }

  function routineListBubble() {
    const heading = version === 'v4' ? 'Recommended routines' : 'Start with a useful routine';
    return `<section class="owl-chat-bubble owl-chat-routines" aria-label="${heading}"><h2>${heading}</h2><div class="owl-chat-routine-list">${routines.map(routine => `<div class="owl-chat-routine"><p>${routine.name}</p><div class="owl-chat-bullet"><span aria-hidden="true">•</span><div class="owl-chat-routine-detail"><span>${routine.description} · ${routine.schedule}</span><button class="owl-chat-link" data-chat-draft="${routine.id}" type="button">${version === 'v4' ? 'Use' : 'Add draft'}</button></div></div></div>`).join('')}</div></section>`;
  }

  const opening = () => version === 'live'
    ? `<p class="owl-chat-bubble">Your context and setup are saved with your Owl.</p>
       <p class="owl-chat-bubble">What would you like to work on first?</p>
       ${contextBubble()}
       <section class="owl-chat-bubble" aria-label="Saved goal"><h2>Saved goal</h2>${bullet('Launch readiness and customer follow-ups.')}<button class="owl-chat-link" data-chat-action="goal" type="button">View goal</button></section>
       <section class="owl-chat-bubble" aria-label="Your routines"><h2>Your routines</h2>${bullet('Morning brief, Weekdays · 9 AM IST')}${bullet('Weekly action-item recap, Friday · 4 PM IST')}</section>
       <p class="owl-chat-bubble owl-chat-note">Let's draft your <button class="owl-chat-link" data-chat-action="note" type="button">${icons.link}<span>launch review note</span></button></p>`
    : `<p class="owl-chat-bubble">${isContextChat() ? 'Hi Woomi, I have saved your context and setup.' : 'Your reviewed context is saved with your Owl.'}</p>
       ${isContextChat() ? personalIdentityBubble() + whatMattersNowBubble() : ''}
       ${version === 'v3' ? '<p class="owl-chat-bubble">Would you like to start with setting up the recommended routine?</p>' : ''}
       ${version === 'v3' ? `<div class="owl-chat-approval-slot">${routineCard()}</div>` : ''}
       ${version === 'no-work' ? '<p class="owl-chat-bubble">Start with a simple routine, or tell me what you need.</p>' : ''}
       ${version === 'no-work' ? contextBubble() : ''}
       ${version === 'v3' ? '' : routineListBubble()}`;

  function setStatus(message) { status.textContent = message; }

  function closeDialogs(restoreFocus = false) {
    restoreDialogFocus = restoreFocus;
    if (infoDialog?.open) infoDialog.close();
    if (draftDialog?.open) draftDialog.close();
    draftRoutineId = null;
    window.OwlChatReady?.closeDialog(restoreFocus);
  }

  function prepareDialog(dialog) {
    closeDialogs(false);
    dialogOpener = document.activeElement;
    restoreDialogFocus = true;
    dialog.showModal();
  }

  function showInfo(kind) {
    const title = infoDialog.querySelector('#chat-info-title');
    const body = infoDialog.querySelector('.owl-chat-info-body');
    body.replaceChildren();
    let lines;
    if (kind === 'goal') {
      title.textContent = 'Saved goal';
      lines = ['Launch readiness and customer follow-ups.','Bring positioning, demo readiness and next owners together.'];
    } else {
      title.textContent = kind === 'profile' ? window.NewOnboardingChatAppearance?.read()?.name || context.name : 'Saved context';
      lines = [context.identity.role || 'Product owner at WisdomAI',context.identity.workSummary || 'Launch readiness and customer follow-ups.',context.identity.currentPriority || 'Short review notes. Working with Kapil on the launch review.'];
    }
    lines.forEach(text => { const p = document.createElement('p');p.textContent = text;body.append(p); });
    prepareDialog(infoDialog);
  }

  function showDraft(id) {
    const routine = routines.find(item => item.id === id);
    if (!routine) return;
    const draft = current().routineDrafts[id] || routine;
    const form = draftDialog.querySelector('form');
    form.elements.namedItem('name').value = draft.name;
    form.elements.namedItem('schedule').value = draft.schedule;
    form.querySelectorAll('input').forEach(field => field.setCustomValidity(''));
    prepareDialog(draftDialog);
    draftRoutineId = id;
    form.elements.namedItem('name').focus();
  }

  function updateDraftButtons() {
    host.querySelectorAll('[data-chat-draft]').forEach(button => {
      const added = Boolean(current().routineDrafts[button.dataset.chatDraft]);
      button.textContent = version === 'v4' ? (added ? 'Added' : 'Use') : (added ? 'Draft added' : 'Add draft');
      const actionLabel = version === 'v4' ? (added ? 'Edit' : 'Use') : (added ? 'Edit draft for' : 'Add draft for');
      button.setAttribute('aria-label',`${actionLabel} ${routines.find(item => item.id === button.dataset.chatDraft).name}`);
    });
  }

  function attachmentElement(attachment,{removable=false}={}) {
    const item = document.createElement('div');
    item.className = 'owl-chat-attachment';
    if (attachment.url) {
      const image = document.createElement('img');
      image.src = attachment.url;
      image.alt = '';
      item.append(image);
    }
    const name = document.createElement('span');
    name.textContent = attachment.name;
    item.append(name);
    if (removable) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.dataset.chatRemove = attachment.id;
      remove.setAttribute('aria-label',`Remove ${attachment.name}`);
      remove.innerHTML = icons.close;
      item.append(remove);
    }
    return item;
  }

  function messageElement(message) {
    const row = document.createElement('div');
    row.className = `owl-chat-message${message.role === 'user' ? ' is-user' : ''}`;
    const bubble = document.createElement('div');
    bubble.className = 'owl-chat-bubble';
    if (message.text) { const text = document.createElement('p');text.textContent = message.text;bubble.append(text); }
    message.attachments?.forEach(attachment => bubble.append(attachmentElement(attachment)));
    const time = document.createElement('p');
    time.className = 'owl-chat-timestamp';
    time.textContent = `${message.role === 'user' ? 'You' : 'Demo reply'} · ${message.time}`;
    row.append(bubble,time);
    return row;
  }

  function resizeInput() {
    input.style.height = '17px';
    input.style.height = `${Math.min(120,Math.max(17,input.scrollHeight))}px`;
    input.style.overflowY = input.scrollHeight > 120 ? 'auto' : 'hidden';
  }

  function renderComposer() {
    input.value = current().draft;
    const attachments = host.querySelector('#chat-draft-attachments');
    attachments.replaceChildren(...current().attachments.map(attachment => attachmentElement(attachment,{removable:true})));
    attachments.hidden = !current().attachments.length;
    sendButton.disabled = !current().draft.trim() && !current().attachments.length;
    resizeInput();
  }

  function renderConversation() {
    host.dataset.chatVersion = version;
    window.OwlChatReady.unmount();
    if (isContextChat()) context.identity = window.OwlChatReady.normalizeIdentity(context.identity);
    const openingHost = host.querySelector('#chat-opening');
    openingHost.innerHTML = opening();
    if (version === 'no-work') {
      const readyHost = document.createElement('div');
      readyHost.className = 'owl-chat-ready-mount';
      openingHost.append(readyHost);
      window.OwlChatReady.mount(readyHost,context,{
        change:changes => Object.assign(context,changes),
        status:setStatus
      });
    }
    host.querySelector('#chat-live-messages').replaceChildren(...current().messages.map(messageElement));
    updateDraftButtons();
    renderComposer();
    if (isContextChat()) {
      cancelAnimationFrame(scrollFrame);
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        if (!host.hidden) host.scrollIntoView({block:'end',behavior:'instant'});
      });
    }
  }

  function send() {
    const conversation = current();
    const text = conversation.draft.trim();
    if (!text && !conversation.attachments.length) return;
    const time = new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
    const messages = [
      {role:'user',text,time,attachments:conversation.attachments},
      {role:'owl',text:'Let’s turn that into a clear next step. What would you like to accomplish?',time}
    ];
    conversation.messages.push(...messages);
    conversation.draft = '';
    conversation.attachments = [];
    const log = host.querySelector('#chat-live-messages');
    messages.forEach(message => log.append(messageElement(message)));
    renderComposer();
    setStatus('Message added to this local prototype chat.');
    input.focus({preventScroll:true});
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      if (!host.hidden) log.lastElementChild.scrollIntoView({block:'end',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    });
  }

  function build() {
    host = document.getElementById('chat-view');
    if (!host) return false;
    host.innerHTML = `<header class="owl-chat-header"><div class="owl-chat-avatar" aria-hidden="true"></div><div class="owl-chat-profile"></div></header>
      <div class="owl-chat-conversation"><p class="owl-chat-date">Sat, Oct 3, 2026</p><div id="chat-opening" class="owl-chat-opening"></div><p class="owl-chat-timestamp">9:38 AM</p><div id="chat-live-messages" class="owl-chat-live-messages" role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions"></div></div>
      <div class="owl-chat-composer-wrap"><div id="chat-draft-attachments" class="owl-chat-draft-attachments" aria-label="Local attachments" hidden></div><form class="owl-chat-composer" aria-label="Message composer"><button id="chat-attach" class="owl-chat-icon-button owl-chat-attach" type="button" aria-label="Attach a local file" title="Add files">${icons.plus}</button><textarea id="chat-message" rows="1" maxlength="8000" aria-label="Message your Owl" placeholder="Message Owl"></textarea><div class="owl-chat-composer-actions"><button id="chat-dictate" class="owl-chat-icon-button" type="button" aria-label="Try sample dictation" title="Try sample dictation">${icons.mic}</button><button id="chat-send" class="owl-chat-send" type="submit" aria-label="Send message" disabled>${icons.arrow}</button></div></form><input id="chat-attachment-input" type="file" multiple hidden><p id="chat-local-status" class="sr-only" role="status" aria-live="polite"></p></div>
      <dialog id="chat-info-dialog" class="owl-chat-dialog" aria-labelledby="chat-info-title"><button class="dialog-close" data-chat-dismiss type="button" aria-label="Close details">${icons.close}</button><h2 id="chat-info-title"></h2><div class="owl-chat-info-body"></div><div class="dialog-actions"><button class="dialog-button primary" data-chat-dismiss type="button">Close</button></div></dialog>
      <dialog id="chat-draft-dialog" class="owl-chat-dialog" aria-labelledby="chat-draft-title"><form><button class="dialog-close" data-chat-dismiss type="button" aria-label="Close routine draft">${icons.close}</button><h2 id="chat-draft-title">Routine draft</h2><p class="owl-chat-draft-note">This draft stays in this prototype.</p><label class="owl-chat-draft-field">Name<input name="name" maxlength="120" required></label><label class="owl-chat-draft-field">Schedule<input name="schedule" maxlength="120" required></label><div class="dialog-actions"><button class="dialog-button" data-chat-dismiss type="button">Cancel</button><button class="dialog-button primary" type="submit">Save draft</button></div></form></dialog>`;
    composer = host.querySelector('.owl-chat-composer');
    input = host.querySelector('#chat-message');
    sendButton = host.querySelector('#chat-send');
    attachmentInput = host.querySelector('#chat-attachment-input');
    infoDialog = host.querySelector('#chat-info-dialog');
    draftDialog = host.querySelector('#chat-draft-dialog');
    status = host.querySelector('#chat-local-status');
    const composerWrap = host.querySelector('.owl-chat-composer-wrap');
    composerObserver = new ResizeObserver(() => {
      if (host.hidden) return;
      // Layout pixels stay correct when the mobile preview scales the canvas.
      const height = composerWrap.offsetHeight;
      if (height > 0) host.style.setProperty('--chat-composer-height',`${Math.ceil(height)}px`);
    });
    composerObserver.observe(composerWrap);
    composer.addEventListener('submit',event => { event.preventDefault();send(); });
    input.addEventListener('input',() => {
      current().draft = input.value;
      sendButton.disabled = !input.value.trim() && !current().attachments.length;
      resizeInput();
    });
    input.addEventListener('keydown',event => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault();send(); }
    });
    host.addEventListener('click',event => {
      const action = event.target.closest('[data-chat-action]');
      if (action?.dataset.chatAction === 'note') {
        current().draft = 'Draft my launch review note.';
        renderComposer();
        input.focus();
      } else if (['use-routine','skip-routine'].includes(action?.dataset.chatAction)) {
        const useRoutine = action.dataset.chatAction === 'use-routine';
        current().routineCardChoice = useRoutine ? 'use' : 'skip';
        if (useRoutine) {
          current().routineDrafts['morning-brief'] = {...routines.find(routine => routine.id === 'morning-brief')};
          updateDraftButtons();
        }
        const slot = action.closest('.owl-chat-approval-slot');
        slot.innerHTML = routineCard();
        slot.querySelector('article').focus({preventScroll:true});
        setStatus(useRoutine ? 'Morning brief added in this prototype.' : 'Morning brief skipped.');
      } else if (action?.dataset.chatAction === 'connections') {
        const destination = new URL('../../new-onboarding/?step=connections', location.href);
        const theme = document.body.dataset.theme;
        if (theme === 'dark' || theme === 'light') destination.searchParams.set('theme', theme);
        const requestedDevice = new URL(location.href).searchParams.get('introDevice');
        const device = window.OwlOnboardingDevice?.read() || (['mobile', 'desktop'].includes(requestedDevice)
          ? requestedDevice : window.matchMedia('(max-width: 700px)').matches ? 'mobile' : 'desktop');
        destination.searchParams.set('introDevice', device);
        window.location.href = destination.href;
      } else if (action) showInfo(action.dataset.chatAction);
      const draft = event.target.closest('[data-chat-draft]');
      if (draft) showDraft(draft.dataset.chatDraft);
      if (event.target.closest('#chat-profile-button')) showInfo('profile');
      if (event.target.closest('[data-chat-dismiss]')) closeDialogs(true);
      if (event.target.closest('#chat-attach')) attachmentInput.click();
      if (event.target.closest('#chat-dictate')) {
        const sample = 'Help me prepare my launch review.';
        current().draft = current().draft ? `${current().draft}\n${sample}` : sample;
        renderComposer();
        input.focus();
        setStatus('Sample voice draft added. Edit it before sending.');
      }
      const remove = event.target.closest('[data-chat-remove]');
      if (remove) {
        const item = current().attachments.find(attachment => attachment.id === remove.dataset.chatRemove);
        if (item?.url) URL.revokeObjectURL(item.url);
        current().attachments = current().attachments.filter(attachment => attachment.id !== remove.dataset.chatRemove);
        renderComposer();
        host.querySelector('#chat-attach').focus();
      }
    });
    attachmentInput.addEventListener('change',() => {
      [...attachmentInput.files].forEach(file => current().attachments.push({id:String(++attachmentId),name:file.name,url:file.type.startsWith('image/') ? URL.createObjectURL(file) : null}));
      attachmentInput.value = '';
      renderComposer();
      setStatus('Files attached locally. Nothing has been uploaded.');
      input.focus();
    });
    [infoDialog,draftDialog].forEach(dialog => {
      dialog.addEventListener('close',() => {
        if (restoreDialogFocus && !host.hidden && dialogOpener?.isConnected) dialogOpener.focus({preventScroll:true});
      });
      dialog.addEventListener('click',event => {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDialogs(true);
      });
    });
    draftDialog.querySelector('form').addEventListener('input',event => event.target.setCustomValidity?.(''));
    draftDialog.querySelector('form').addEventListener('submit',event => {
      event.preventDefault();
      if (!draftRoutineId) return;
      const draft = {};
      for (const key of ['name','schedule']) {
        const field = event.currentTarget.elements.namedItem(key);
        draft[key] = field.value.trim();
        if (!draft[key]) { field.setCustomValidity('Please enter a value.');field.reportValidity();return; }
      }
      current().routineDrafts[draftRoutineId] = draft;
      updateDraftButtons();
      closeDialogs(true);
      setStatus('Routine draft saved in this prototype.');
    });
    return true;
  }

  function renderIdentity() {
    const continuation = window.NewOnboardingChatAppearance?.read();
    host.querySelector('.owl-chat-avatar').innerHTML = continuation
      ? window.NewOnboardingChatAppearance.render(continuation)
      : art.render(context.studio || art.defaults,context.color);
    const onlineDot = '<svg class="owl-chat-status-dot" width="8" height="8" viewBox="0 0 8 8" aria-hidden="true" focusable="false"><circle cx="4" cy="4" r="4" fill="#22a06b"/></svg>';
    const profileChevron = '<span class="owl-chat-profile-chevron" aria-hidden="true"><svg viewBox="0 0 6.25 12.5" preserveAspectRatio="none"><path d="M0 12.5l6.25-6.25-6.25-6.25" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg></span>';
    const compactLabel = version !== 'live';
    host.querySelector('.owl-chat-profile').innerHTML = `<h1 id="chat-title" tabindex="-1"><button id="chat-profile-button" type="button" aria-haspopup="dialog"${compactLabel ? ' aria-describedby="chat-profile-online"' : ''}>${compactLabel ? onlineDot : ''}<span class="owl-chat-profile-name"></span>${compactLabel ? profileChevron : icons.chevron}</button></h1>${compactLabel ? '<span id="chat-profile-online" class="sr-only">Online</span>' : `<p class="owl-chat-status">${onlineDot}<span>Active now</span></p>`}`;
    host.querySelector('.owl-chat-profile-name').textContent = continuation?.name || context.name;
  }

  function applyReadyHandoff() {
    if (version === 'live') return;
    const handoff = window.OwlChatReady.readHandoff();
    if (!handoff) return;
    Object.assign(context,handoff);
    if (handoff.studio) context.studio = art.normalize(handoff.studio);
  }

  function open({name,studio,color,preferences,identity,selection} = {}) {
    if (!host?.isConnected && !build()) return;
    if (typeof name === 'string' && name.trim()) context.name = name.trim();
    if (studio) context.studio = art.normalize(studio);
    if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) context.color = color;
    if (preferences && typeof preferences === 'object') context.preferences = {...preferences};
    if (identity && typeof identity === 'object') context.identity = {...identity};
    if (Array.isArray(selection)) context.selection = [...selection];
    applyReadyHandoff();
    renderIdentity();
    renderConversation();
  }

  function setVersion(next) {
    const normalized = normalizeVersion(next);
    if (version === normalized) return version;
    close();
    version = normalized;
    applyReadyHandoff();
    if (host?.isConnected) { renderIdentity();renderConversation(); }
    return version;
  }

  function close() {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
    closeDialogs(false);
  }

  window.OwlChat = Object.freeze({open,setVersion,close});
})();
