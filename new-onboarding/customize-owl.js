(() => {
  'use strict';
  const main = document.querySelector('#main');
  const productChat = new URL('../connect-your-apps/v3/?version=connected&step=chat&chatVersion=v3', document.currentScript.src);
  const introView = document.querySelector('#intro-onboarding');
  const connectionsView = document.querySelector('#connections-view');
  const customizeView = document.querySelector('#customize-view');
  const appearanceView = document.querySelector('#appearance-view');
  const personalityView = document.querySelector('#personality-view');
  const readyView = document.querySelector('#ready-view');
  const homeView = document.querySelector('#home-view');
  const chatView = document.querySelector('#chat-view');
  const advanceLinks = [...document.querySelectorAll('[data-customize-link]')];
  const nameInput = document.querySelector('#owl-name');
  const status = document.querySelector('#hatch-status');
  const defaultName = 'Owl';
  const currentName = () => nameInput.value.trim() || defaultName;
  const suggestedNames = ['Tommy','Minimi','Mochi','Pip','Olive','Luna','Teddy','Coco','Milo','Sunny','Clover','Peanut'];
  const hatchButton = document.querySelector('#hatch-owl');
  const eggStage = document.querySelector('#egg-stage');
  const hatchedStage = document.querySelector('#hatched-owl-stage');
  const sidebarOwl = document.querySelector('#sidebar [data-nav="Owls"]');
  sidebarOwl?.parentElement.prepend(sidebarOwl);
  const APPEARANCE_STORAGE_KEY = 'new-onboarding-appearance';
  let currentStep;
  let savedOwl = readAppearance();
  // A remembered appearance does not mean the egg has hatched in this visit.
  let hasCustomizedThisVisit = false;
  let savedSetup;
  let hatchRequest = 0;
  let savedPreferences = window.OwlPersonality.snapshot();
  const routeAnimations = new Set();
  const pausedRouteAnimations = new Set();
  const entryStep = new URL(location.href).searchParams.get('step');
  if (savedOwl && ['appearance','personality','ready','00','chat'].includes(entryStep)) nameInput.value = savedOwl.name;

  function renderSidebarOwl(appearance) {
    const icon = sidebarOwl?.querySelector('.nav-icon');
    if (!icon) return;
    const art = window.Owl3DArtwork;
    icon.innerHTML = art.render(appearance?.studio || {...art.defaults,horns:'none'},appearance?.color || '#959595');
    const name = appearance?.name?.trim() || 'Owls';
    sidebarOwl.querySelector('.nav-label').textContent = name;
    sidebarOwl.setAttribute('aria-label',name);
    sidebarOwl.title = name;
  }

  function introSidebarAppearance() {
    if (document.body.dataset.introVersion === 'dots') return {
      name:'Owls', color:'#B7B9B7',
      studio:{head:'round',eyes:'solid',goggles:'classic',horns:'none'}
    };
    if (['interface', 'claude-style'].includes(document.body.dataset.introVersion)) return {
      name:'Owls', color:'#1E86FC',
      studio:{head:'round',eyes:'solid',goggles:'classic',horns:'none'}
    };
    if (['v5-text-only-yellow-small', 'v5-text-only-yellow-jump'].includes(document.body.dataset.introVersion)) return {
      name:'Owls', color:'#D6C54D',
      studio:{head:'round',eyes:'solid',goggles:'classic',horns:'none'}
    };
    if (document.body.dataset.introVersion === 'v1-animation') return {
      name:'Owls', color:'#2B63DC',
      studio:{head:'rounded',eyes:'solid',goggles:'classic',horns:'feathered'}
    };
    return hasCustomizedThisVisit ? savedSetup || savedOwl : {
      name:'Owls', color:window.Owl3DArtwork.defaultColor,
      studio:{...window.Owl3DArtwork.defaults,horns:'none'}
    };
  }

  function normalizeAppearance(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    const studio = value.studio && typeof value.studio === 'object' && !Array.isArray(value.studio) ? value.studio : {};
    const color = typeof value.color === 'string' ? value.color.trim().toUpperCase() : '';
    return {
      name:typeof value.name === 'string' && value.name.trim() ? value.name.trim().slice(0,32) : defaultName,
      color:/^#[0-9A-F]{6}$/.test(color) ? color : window.Owl3DArtwork.defaultColor,
      studio:window.Owl3DArtwork.normalize(studio)
    };
  }

  function readAppearance() {
    try {
      const stored = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
      return stored ? normalizeAppearance(JSON.parse(stored)) : undefined;
    } catch {
      return undefined;
    }
  }

  function saveAppearance(value) {
    const appearance = normalizeAppearance(value);
    if (!appearance) return;
    savedOwl = appearance;
    hasCustomizedThisVisit = true;
    nameInput.value = appearance.name;
    sizeName();
    // Keep setup details while replacing any older appearance saved with them.
    if (savedSetup) savedSetup = {...savedSetup,...appearance,studio:{...appearance.studio}};
    try {
      window.localStorage.setItem(APPEARANCE_STORAGE_KEY,JSON.stringify(appearance));
    } catch {
      // The current flow still works when browser storage is unavailable.
    }
  }
  /* TRANSITION STORYBOARD
   *   0ms   the selected Owl moves from its 175px preview toward the 90px slot
   * 140ms   personality controls fade up beneath it
   * 560ms   the smaller Owl settles; all controls are ready
   */
  const TRANSITION = {shrink:560,controlsDelay:140,controlsReveal:300,easing:'cubic-bezier(.22,1,.36,1)',offset:10};
  /* HATCH HANDOFF STORYBOARD (after the shell reveal)
   *   0ms   the revealed Owl keeps its position while the next page mounts
   * 144ms   the name, heading, and feature controls begin to appear
   * 496ms   the same Owl settles into the customization preview
   */
  const HATCH_HANDOFF = {
    travel:496, // continuous move at the egg's 1.25x playback pace
    revealDelay:144, // let the Owl lead before introducing controls
    revealDuration:240, // calm reveal of the surrounding page
    departureDelay:1640, // 2050 animation ms / 1.25, matching the shell opening
    departureDuration:192, // remove the old text and button together
    offset:8, // small vertical movement for page content
    easing:'cubic-bezier(.22,1,.36,1)', // smooth arrival without bouncing
  };
  function clearTransition() {
    window.OwlChatTransition?.cancel();
    hatchRequest++;
    hatchButton.disabled = false;
    customizeView.inert = false;
    customizeView.removeAttribute('aria-busy');
    routeAnimations.forEach(animation => animation.cancel());
    routeAnimations.clear();
    pausedRouteAnimations.clear();
    main.dataset.transitionStage = '0';
  }
  function animateHatchHandoff(sourceBounds) {
    if (!sourceBounds?.width || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const target = appearanceView.querySelector('.owl-appearance-preview');
    const bounds = target.getBoundingClientRect();
    if (!bounds.width) return;
    main.dataset.transitionStage = '1';
    const arrival = target.animate([
      {transformOrigin:'top left',transform:`translate(${sourceBounds.left-bounds.left}px,${sourceBounds.top-bounds.top}px) scale(${sourceBounds.width/bounds.width})`},
      {transformOrigin:'top left',transform:'translate(0,0) scale(1)'}
    ],{duration:HATCH_HANDOFF.travel,easing:HATCH_HANDOFF.easing});
    routeAnimations.add(arrival);
    appearanceView.querySelectorAll('.heading,.owl-appearance-name-row,.owl-appearance-controls,.flow-footer').forEach(element => {
      routeAnimations.add(element.animate([
        {opacity:0,transform:`translateY(${HATCH_HANDOFF.offset}px)`},
        {opacity:1,transform:'translateY(0)'}
      ],{duration:HATCH_HANDOFF.revealDuration,delay:HATCH_HANDOFF.revealDelay,easing:HATCH_HANDOFF.easing,fill:'backwards'}));
    });
    arrival.finished.then(() => {
      if (!routeAnimations.has(arrival)) return;
      routeAnimations.forEach(animation => animation.cancel());
      routeAnimations.clear();
      main.dataset.transitionStage = '2';
    }).catch(() => {});
  }
  function animatePersonality(sourceBounds) {
    if (!sourceBounds?.width || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const target = document.querySelector('#personality-owl-preview');
    if (!target) return;
    const bounds = target.getBoundingClientRect();
    const bodyBounds = (target.querySelector('[data-owl-body]') || target).getBoundingClientRect();
    const scale = sourceBounds.width / bodyBounds.width;
    const translateX = sourceBounds.left - bounds.left - (bodyBounds.left - bounds.left) * scale;
    const translateY = sourceBounds.top - bounds.top - (bodyBounds.top - bounds.top) * scale;
    main.dataset.transitionStage = '1';
    const animation = target.animate([
      {transformOrigin:'top left',transform:`translate(${translateX}px,${translateY}px) scale(${scale})`},
      {transformOrigin:'top left',transform:'translate(0,0) scale(1)'}
    ],{duration:TRANSITION.shrink,easing:TRANSITION.easing});
    routeAnimations.add(animation);
    const settings = personalityView.querySelector('.owl-personality-settings');
    if (settings) routeAnimations.add(settings.animate([
      {opacity:0,transform:`translateY(${TRANSITION.offset}px)`},
      {opacity:1,transform:'translateY(0)'}
    ],{duration:TRANSITION.controlsReveal,delay:TRANSITION.controlsDelay,easing:TRANSITION.easing,fill:'backwards'}));
    animation.finished.then(() => {
      if (routeAnimations.has(animation)) {
        main.dataset.transitionStage = '2';
        routeAnimations.clear();
      }
    }).catch(() => {});
  }

  function saveChatSetup() {
    if (currentStep === 'personality') savedPreferences = {...window.OwlPersonality.snapshot()};
    const appearance = normalizeAppearance({...savedOwl, name:currentName()});
    saveAppearance(appearance);
    const setup = {...window.OwlReady.snapshot(), ...appearance, preferences:{...savedPreferences}};
    try {
      sessionStorage.setItem('owl-ready-chat-handoff', JSON.stringify(setup));
    } catch {
      // The chat still opens with its default context when storage is unavailable.
    }
    return setup;
  }

  function openProductChat(chatVersion = 'v3') {
    // A direct chat bookmark should retain profile edits from the preceding flow.
    let hasHandoff = false;
    try { hasHandoff = Boolean(JSON.parse(sessionStorage.getItem('owl-ready-chat-handoff'))); } catch {}
    if (currentStep !== undefined || !hasHandoff) saveChatSetup();
    const destination = new URL(productChat);
    destination.searchParams.set('theme', window.OwlIntroTheme?.read() || 'light');
    destination.searchParams.set('introDevice', window.OwlOnboardingDevice?.read() || 'desktop');
    if (['live','no-work','v3','v4'].includes(chatVersion)) destination.searchParams.set('chatVersion', chatVersion);
    window.location.replace(destination.href);
  }

  function startOwlLoading() {
    const setup = saveChatSetup();
    readyView.hidden = true;
    window.OwlReady.close();
    currentStep = null;
    window.OwlHome.open(setup);
  }

  function renderRoute(focusHeading = false) {
    const url = new URL(location.href);
    const requestedStep = url.searchParams.get('step');
    const step = ['intro','connections','customize','appearance','personality','ready','00','chat'].includes(requestedStep) ? requestedStep : 'intro';
    // All chat entry points use the shared product chat; explicit versions stay selectable.
    if (step === 'chat') {
      openProductChat(url.searchParams.get('chatVersion') || 'v3');
      return;
    }
    // Restore loading before chat, including older Ready bookmarks.
    if (step === 'ready') {
      startOwlLoading();
      return;
    }
    const isCustomize = step === 'customize';
    const isGrokStyle = !['connected','no','claude-style'].includes(url.searchParams.get('version'));
    if (isCustomize && isGrokStyle && !nameInput.value.trim()) suggestName();
    const changed = currentStep !== step;
    if (changed) { clearTransition();window.OwlReady.close();window.OwlChat.close();window.OwlHome.close(); }
    if (changed && step !== 'connections') window.dispatchEvent(new CustomEvent('connections:leave'));
    introView.hidden = step !== 'intro';
    connectionsView.hidden = step !== 'connections';
    customizeView.hidden = !isCustomize;
    appearanceView.hidden = step !== 'appearance';
    personalityView.hidden = step !== 'personality';
    readyView.hidden = step !== 'ready';
    homeView.hidden = step !== '00';
    chatView.hidden = step !== 'chat';
    document.body.dataset.flowStep = step;
    const titleId = {intro:'intro-title',connections:'page-title',customize:'customize-title',appearance:'appearance-title',personality:'personality-title',ready:'ready-title','00':'home-title',chat:'chat-title'}[step];
    main.setAttribute('aria-labelledby',titleId);
    document.title = (step === 'intro' ? 'Get started with Owl' : isCustomize ? 'Name your Owl' : step === 'connections' ? 'Connect your apps' : step === 'personality' ? 'How should we work together?' : step === 'ready' ? 'Your Owl is ready' : step === 'chat' ? 'Chat' : step === '00' ? savedSetup?.name || currentName() : 'Make your Owl') + ' · New Onboarding';
    const activeNav = 'Owls';
    document.querySelectorAll('#sidebar nav [data-nav]').forEach(item => {
      const active = item.dataset.nav === activeNav;
      item.classList.toggle('is-active',active);
      if (active) item.setAttribute('aria-current','page');
      else item.removeAttribute('aria-current');
    });
    const owlNavUrl = new URL(location.href);
    if (step === 'intro') owlNavUrl.searchParams.delete('step');
    else owlNavUrl.searchParams.set('step','00');
    sidebarOwl.href = owlNavUrl.pathname + owlNavUrl.search;
    url.searchParams.set('step', 'connections');
    introView.querySelectorAll('[data-intro-continue]').forEach(control => { if (control.matches('a')) control.href = url.pathname + url.search; });
    url.searchParams.set('step', 'customize');
    advanceLinks.forEach(link => { link.href = url.pathname + url.search; });
    if (changed) {
      if (isCustomize && !hasCustomizedThisVisit) window.OwlEgg?.start();
      else window.OwlEgg?.stop();
      if (step === 'appearance') {
        // A new customization uses the selected appearance version's default.
        // Keep remembered artwork for home until this draft is saved.
        const appearance = hasCustomizedThisVisit ? savedOwl : {
          color:window.Owl3DArtwork.defaultColor,
          studio:{...window.Owl3DArtwork.defaults}
        };
        window.OwlAppearance.open({...appearance,name:currentName()});
        renderSidebarOwl(window.OwlAppearance.snapshot());
      }
      if (step === 'personality') {
        savedOwl ||= {name:currentName(),color:window.OwlStudioArtwork.defaultColor,studio:{...window.OwlStudioArtwork.defaults}};
        window.OwlPersonality.open({...savedOwl,name:currentName()});
      }
      if (step === 'ready') {
        savedOwl ||= {name:currentName(),color:window.OwlStudioArtwork.defaultColor,studio:{...window.OwlStudioArtwork.defaults}};
        window.OwlReady.open({...savedOwl,name:currentName(),preferences:savedPreferences});
      }
      if (step === '00') window.OwlHome.open({name:savedSetup?.name || nameInput.value.trim() || savedOwl?.name || defaultName,color:savedSetup?.color || savedOwl?.color,studio:savedSetup?.studio || savedOwl?.studio});
      if (step === 'chat') window.OwlChat.open(savedSetup || {...savedOwl,name:nameInput.value.trim() || savedOwl?.name || defaultName,preferences:savedPreferences});
      const useCustomizedOwl = hasCustomizedThisVisit || ['personality','ready','00','chat'].includes(step);
      if (step !== 'appearance' && step !== 'intro') renderSidebarOwl(useCustomizedOwl ? savedSetup || savedOwl : undefined);
    }
    if (step === 'intro') renderSidebarOwl(introSidebarAppearance());
    if (step === 'chat') window.OwlChat.setVersion(new URL(location.href).searchParams.get('chatVersion') === 'no-work' ? 'no-work' : 'live');
    eggStage.hidden = hasCustomizedThisVisit;
    hatchedStage.hidden = !hasCustomizedThisVisit;
    if (hasCustomizedThisVisit && savedOwl) hatchedStage.innerHTML = window.OwlStudioArtwork.render(savedOwl.studio,savedOwl.color);
    hatchButton.textContent = hasCustomizedThisVisit ? 'Customize your Owl' : 'Hatch your Owl';
    currentStep = step;
    window.dispatchEvent(new CustomEvent('owl-flow:change', {detail:{step}}));
    if (focusHeading) {
      document.getElementById(titleId).focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
    }
  }

  function navigate(step, {shrinkOwl = false, hatchBounds = null, chatVersion = null, chatEntry = null} = {}) {
    if (step === 'chat') { openProductChat(chatVersion || 'v3');return; }
    const sourceBounds = shrinkOwl ? (appearanceView.querySelector('[data-owl-body]') || appearanceView.querySelector('.owl-appearance-preview')).getBoundingClientRect() : null;
    const url = new URL(location.href);
    if (step !== 'intro') url.searchParams.set('step', step);
    else url.searchParams.delete('step');
    if (chatVersion) url.searchParams.set('chatVersion', chatVersion);
    if (url.href !== location.href) history.pushState(history.state, '', url.pathname + url.search + url.hash);
    renderRoute(true);
    if (shrinkOwl) animatePersonality(sourceBounds);
    if (hatchBounds) animateHatchHandoff(hatchBounds);
    if (chatEntry) window.OwlChatTransition?.start(chatEntry, chatView);
  }

  introView.addEventListener('click', event => {
    const control = event.target.closest('[data-intro-continue]');
    if (!control || !introView.contains(control)) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate('connections');
  });
  advanceLinks.forEach(link => link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate('customize');
  }));
  document.querySelector('.start-chatting')?.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate('chat');
  });
  window.addEventListener('popstate', () => renderRoute(true));
  window.addEventListener('pageshow', event => {
    if (event.persisted && currentStep === 'customize' && !hasCustomizedThisVisit) window.OwlEgg?.start();
  });
  window.addEventListener('connections:version-change', () => renderRoute());
  window.addEventListener('owl-intro:version-change', () => {
    if (currentStep === 'intro') renderSidebarOwl(introSidebarAppearance());
  });
  window.addEventListener('owl-chat:version-change', () => renderRoute());
  window.addEventListener('owl-ready:version-change', () => renderRoute());
  window.addEventListener('owl-home:start-chat', () => {
    if (currentStep !== '00') return;
    navigate('chat');
  });
  window.OwlFlow = {intro:() => navigate('intro'), connections:() => navigate('connections'), home:() => navigate(currentStep === 'intro' ? 'intro' : '00'), chat:() => navigate('chat')};

  function sizeName() { nameInput.size = Math.min(24, Math.max(8, (nameInput.value || nameInput.placeholder).length)); }
  function suggestName() {
    const previousName = currentName().toLowerCase();
    const choices = suggestedNames.filter(name => name.toLowerCase() !== previousName);
    nameInput.value = choices[Math.floor(Math.random() * choices.length)];
    sizeName();
  }
  nameInput.addEventListener('input', sizeName);
  nameInput.addEventListener('blur', () => {
    nameInput.value = nameInput.value.trim();
    sizeName();
  });
  nameInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault();nameInput.blur();document.querySelector('#hatch-owl').focus(); }
  });
  document.querySelector('#edit-owl-name').addEventListener('click', () => { nameInput.focus();nameInput.select(); });
  document.querySelector('#shuffle-owl-name').addEventListener('click', () => {
    if (document.body.dataset.connectionsVersion !== 'grok-style' || customizeView.inert || hatchButton.disabled) return;
    suggestName();
  });
  hatchButton.addEventListener('click', async () => {
    if (hatchButton.disabled) return;
    if (hasCustomizedThisVisit) { navigate('appearance');return; }
    const request = ++hatchRequest;
    hatchButton.disabled = true;
    customizeView.inert = true;
    customizeView.setAttribute('aria-busy','true');
    status.textContent = 'Your Owl is hatching.';
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      customizeView.querySelectorAll('.heading,.owl-personalization').forEach(element => {
        routeAnimations.add(element.animate([
          {opacity:1,transform:'translateY(0)'},
          {opacity:0,transform:`translateY(${HATCH_HANDOFF.offset}px)`}
        ],{duration:HATCH_HANDOFF.departureDuration,delay:HATCH_HANDOFF.departureDelay,easing:HATCH_HANDOFF.easing,fill:'forwards'}));
      });
    }
    try {
      const artwork = window.OwlStudioArtwork.render(window.OwlStudioArtwork.defaults,window.OwlStudioArtwork.defaultColor);
      const result = await window.OwlEgg.hatch({artwork});
      if (request !== hatchRequest || currentStep !== 'customize') return;
      if (!result.completed) { clearTransition();return; }
      status.textContent = 'Your Owl has hatched.';
      navigate('appearance',{hatchBounds:result.bounds});
    } catch {
      if (request !== hatchRequest) return;
      clearTransition();
      window.OwlEgg.start();
      status.textContent = 'Please try hatching your Owl again.';
    }
  });
  window.addEventListener('owl-appearance:change',event => renderSidebarOwl(event.detail));
  window.addEventListener('owl-appearance:save',event => {
    saveAppearance(event.detail);
    navigate('personality',{shrinkOwl:true});
  });
  window.addEventListener('owl-personality:save',event => {
    savedPreferences = {...event.detail};
    navigate('ready');
  });
  window.addEventListener('owl-personality:skip',() => navigate('customize'));
  window.addEventListener('owl-ready:save',event => {
    savedSetup = event.detail;
    saveAppearance(savedSetup);
    navigate('00');
  });
  window.addEventListener('owl-ready:skip',() => navigate('chat'));
  window.addEventListener('pagehide',clearTransition);
  window.addEventListener('pageshow', event => {
    if (event.persisted) renderRoute();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      routeAnimations.forEach(animation => {
        if (animation.playState !== 'running') return;
        animation.pause();
        pausedRouteAnimations.add(animation);
      });
    } else {
      pausedRouteAnimations.forEach(animation => {
        if (routeAnimations.has(animation) && animation.playState === 'paused') animation.play();
      });
      pausedRouteAnimations.clear();
    }
  });
  window.addEventListener('owl-egg:complete', () => {
    if (!hatchButton.disabled) status.textContent = 'Your Owl is ready to hatch.';
  });
  sizeName();
  renderRoute();
})();
