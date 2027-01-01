/* Keep the New Onboarding Owl in its chat continuations. */
(() => {
  'use strict';
  const art = window.Owl3DArtwork;
  const assetBase = new URL('../../new-onboarding/assets/', document.currentScript.src);
  const isContinuation = () => {
    const query = new URL(location.href).searchParams;
    return query.get('version') === 'connected' && query.get('step') === 'chat';
  };
  // Entering chat through an unrelated legacy onboarding visit keeps its own Owl.
  const continuationEntry = isContinuation();

  function read() {
    if (!continuationEntry || !isContinuation()) return null;
    try {
      const handoff = new URL(location.href).searchParams.get('chatVersion') !== 'live'
        ? window.OwlChatReady?.readHandoff() : null;
      const isV3 = new URL(location.href).searchParams.get('chatVersion') === 'v3';
      let saved = handoff?.studio ? handoff : isV3
        ? JSON.parse(localStorage.getItem('customize-flow-appearance')) || {studio:window.Enlightened.defaults,color:'#1D1C12'}
        : JSON.parse(localStorage.getItem('new-onboarding-appearance'));
      if (isV3) saved = window.Enlightened.restoreDesign(saved);
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
      const features = saved.studio && typeof saved.studio === 'object' && !Array.isArray(saved.studio) ? saved.studio : {};
      const studio = art.normalize(features);
      if (['santa', 'cowboy'].includes(features.horns)) studio.horns = features.horns;
      return {
        name: typeof saved.name === 'string' && saved.name.trim() ? saved.name.trim().slice(0, 32) : "Ayush's Owl",
        color: typeof saved.color === 'string' && /^#[0-9a-f]{6}$/i.test(saved.color) ? saved.color.toUpperCase() : '#959595',
        studio
      };
    } catch {
      return null;
    }
  }

  function render(appearance) {
    const hat = appearance.studio.horns;
    const hasHat = hat === 'santa' || hat === 'cowboy';
    const markup = art.render({...appearance.studio, horns: hasHat ? 'none' : hat}, appearance.color);
    if (!hasHat) return markup;
    // The underlying artwork is identical; keep hats outside its color filter.
    const template = document.createElement('template');
    template.innerHTML = markup;
    const owl = template.content.firstElementChild;
    owl.setAttribute('data-owl-horns', hat);
    owl.setAttribute('viewBox', hat === 'cowboy' ? '-16 -29 96 97' : '-3 -17 78 85');
    const accessory = document.createElementNS('http://www.w3.org/2000/svg', 'image');
    const attributes = hat === 'cowboy'
      ? {href: 'cowboy-hat-beige.png', x: '-16', y: '-30', width: '100', height: '61.196', preserveAspectRatio: 'none', style: 'filter:drop-shadow(0 .65px .6px #24170e30)'}
      : {href: 'santa-hat-plush.png', x: '0', y: '-16', width: '73', height: '48.667'};
    accessory.setAttribute('data-owl-part', `${hat}-hat`);
    Object.entries(attributes).forEach(([key, value]) => accessory.setAttribute(key, key === 'href' ? new URL(value, assetBase).href : value));
    owl.append(accessory);
    return owl.outerHTML;
  }

  window.NewOnboardingChatAppearance = Object.freeze({read, render});
})();
