/* Plush Owl customization. The default previews use the existing Soft Owl
 * PNGs directly. Alternate faces compose matching plush head layers with
 * the original Owl's eye, beak, feather, and fur textures.
 */
(() => {
  'use strict';
  const studio = window.OwlStudioArtwork;
  const defaultColor = '#1E86FC';
  const SOURCE = 'assets/owl-soft-blue.png';
  const SANTA_HAT = 'assets/santa-hat-plush.png';
  const COWBOY_HAT = 'assets/cowboy-hat-beige.png';
  const HEADS = {
    round:{none:SOURCE,feathered:'assets/owl-soft-round-feathered-blue.png'},
    rounded:{none:'assets/owl-soft-rounded-blue.png',feathered:'assets/owl-soft-rounded-feathered-blue.png'},
    arch:{none:'assets/owl-soft-arch-blue.png',feathered:'assets/owl-soft-arch-feathered-blue.png'}
  };
  const COLORS = {
    '#A16C39':'hue-rotate(178.2deg) saturate(.506) brightness(.956)',
    '#FB2C3F':'hue-rotate(136.6deg) saturate(1.908) brightness(1.042)',
    '#FE6A10':'hue-rotate(166.6deg) saturate(.988) brightness(1.102)',
    '#F69312':'hue-rotate(-174.3deg) saturate(.886) brightness(1.304)',
    '#13C16F':'hue-rotate(-66.6deg) saturate(.872) brightness(1.172)',
    '#15B8A3':'hue-rotate(-47.1deg) saturate(.858) brightness(1.152)',
    '#1E86FC':'none',
    '#905AFA':'hue-rotate(41.1deg) saturate(1.378) brightness(.982)',
    '#FA70AB':'hue-rotate(114deg) saturate(.594) brightness(1.26)',
    '#959595':'grayscale(1) brightness(1.2)',
    // V2 shell colors calibrated from the nominal blue artwork (#1E86FC).
    '#31B5D1':'hue-rotate(-29.9172deg) saturate(0.683667) brightness(1.235667)',
    '#B7B9B7':'hue-rotate(-100.5416deg) saturate(0.008265) brightness(1.532991)',
    '#E76DD8':'hue-rotate(84.7591deg) saturate(0.606624) brightness(1.185318)',
    '#30B178':'hue-rotate(-64.7525deg) saturate(0.669919) brightness(1.133883)',
    '#2B63DC':'hue-rotate(20.0682deg) saturate(1.805666) brightness(0.862745)',
    '#D95C30':'hue-rotate(158.0483deg) saturate(0.795912) brightness(0.959280)',
    '#7D82DB':'hue-rotate(27.7816deg) saturate(0.537772) brightness(1.140805)',
    '#D6C54D':'hue-rotate(-154.9913deg) saturate(0.598919) brightness(1.560772)'
  };
  const lighterGoggleColors = new Set(['#31B5D1','#B7B9B7','#E76DD8','#30B178','#2B63DC','#D95C30','#7D82DB','#D6C54D']);
  let sequence = 0;
  const image = (src,extra = '') => `<image href="${src}" width="68" height="68" ${extra}/>`;

  function render(config, color = defaultColor, {preserveBodySize = false} = {}) {
    const state = studio.normalize(config);
    const primary = typeof color === 'string' && Object.hasOwn(COLORS,color.toUpperCase()) ? color.toUpperCase() : defaultColor;
    const id = 'owl-plush-' + (++sequence);
    const ref = name => `url(#${id}-${name})`;
    // Map the actual blue fur's red-to-blue range to the reference swatch.
    // Explicit SVG sRGB math avoids hue shifts from CSS filter pipelines;
    // neutral texture, dark eyes, and highlights keep their original values.
    const correctedTint = ['#30B178','#D6C54D','#D95C30'].includes(primary);
    const tintMatrix = correctedTint ? [1,3,5].map(index => {
      const tint = (parseInt(primary.slice(index,index+2),16)-14)/235;
      return `${1-tint} 0 ${tint} 0 0`;
    }).join(' ') + ' 0 0 0 1 0' : '';
    const tintDefinition = correctedTint ? `<defs><filter id="${id}-body-tint" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="${tintMatrix}"/></filter></defs>` : '';
    const bodyFilter = correctedTint ? ref('body-tint') : COLORS[primary];
    const attributes = `data-owl-renderer="3d" data-owl-material="plush" data-owl-head="${state.head}" data-owl-eyes="${state.eyes}" data-owl-goggles="${state.goggles}" data-owl-horns="${state.horns}" data-owl-color="${primary}"`;
    const hasSantaHat = state.horns === 'santa';
    const hasCowboyHat = state.horns === 'cowboy';
    const hasHat = hasSantaHat || hasCowboyHat;
    // Compact avatars fit the whole accessory; the appearance canvas reserves
    // headroom separately so selecting a hat does not shrink the Owl's body.
    // Keep accessories outside the Owl's color filter to retain their colors.
    const viewBox = !preserveBodySize && hasHat ? (hasCowboyHat ? '-16 -29 96 97' : '-3 -17 78 85') : '0 0 68 68';
    const hat = hasSantaHat ? `<image data-owl-part="santa-hat" href="${SANTA_HAT}" x="0" y="-16" width="73" height="48.667"/>`
      : hasCowboyHat ? `<image data-owl-part="cowboy-hat" href="${COWBOY_HAT}" x="-16" y="-30" width="100" height="61.196" preserveAspectRatio="none" style="filter:drop-shadow(0 .65px .6px #24170e30)"/>` : '';
    const wrap = body => {
      if (!lighterGoggleColors.has(primary) || state.goggles === 'none') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="none" aria-hidden="true" focusable="false" ${attributes} style="display:block;overflow:visible">${tintDefinition}<g data-owl-body style="filter:${bodyFilter}">${body}</g>${hat}</svg>`;
      // Select the pale fur from the original texture, then lift it toward
      // white after the body tint. Dark eyes/beak and saturated body stay out.
      const goggleLift = `<defs><filter id="${id}-goggle-lift" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  5 5 -5 0 0" result="pale-fur"/>
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 5 0 -2.5" result="light-fur"/>
        <feComposite in="pale-fur" in2="light-fur" operator="in"/>
        <feComposite in2="SourceAlpha" operator="in"/>
        <feComponentTransfer><feFuncA type="linear" slope=".35"/></feComponentTransfer>
      </filter>${state.eyes === 'ring' ? `<mask id="${id}-goggle-region" maskUnits="userSpaceOnUse" x="0" y="0" width="68" height="68" style="mask-type:luminance"><rect width="68" height="68" fill="white"/><circle cx="20.75" cy="32.55" r="6" fill="black"/><circle cx="47.1" cy="32.55" r="6" fill="black"/></mask>` : ''}</defs>`;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="none" aria-hidden="true" focusable="false" ${attributes} style="display:block;overflow:visible">${tintDefinition}${goggleLift}<g data-owl-body style="filter:${bodyFilter}"><g id="${id}-goggle-source">${body}</g></g><use href="#${id}-goggle-source" data-owl-part="goggle-light" filter="${ref('goggle-lift')}"${state.eyes === 'ring' ? ` mask="${ref('goggle-region')}"` : ''}/>${hat}</svg>`;
    };

    const classic = state.goggles === 'classic';
    const completeSource = HEADS[state.head][hasHat ? 'none' : state.horns];
    // Keep the approved artwork pixel-for-pixel for its original features.
    if (state.eyes === 'solid' && classic) {
      return wrap(image(completeSource,'data-owl-part="complete"'));
    }

    const blank = `assets/owl-soft-${state.head}-blank-blue.png`;
    const layers = studio.getLayers(state);
    const faceMask = layers.face.replaceAll('__SECONDARY__','#fff');
    const pupil = (x,y,size=10.4) => `<svg x="${x}" y="${y}" width="${size}" height="${size * 1.03}" viewBox="290 500 192 198" overflow="hidden"><image href="${SOURCE}" width="1254" height="1254" filter="${ref('dark-parts')}"/></svg>`;
    const solidEyes = `<g filter="${ref('depth')}">${pupil(15.55,27.2) + pupil(41.9,27.2)}</g>`;
    const ringEyes = [20.75,47.1].map(cx => `<circle cx="${cx}" cy="32.55" r="5.3" fill="${ref('eye-white')}" filter="${ref('depth')}"/>${pupil(cx-2.8,29.7,5.6)}`).join('');
    // Keep the original mirrored Squared contours and head-specific fit.
    const squaredEyes = `<g filter="${ref('depth')}">${layers.eyes.replaceAll('#191C1F',ref('eye-fur'))}</g>`;
    const eyes = {solid:solidEyes,ring:ringEyes,squared:squaredEyes}[state.eyes];
    // Reuse clean fur between the eyes, repairing only the original eye disks.
    // The complete classic PNG keeps its exact face, silhouette, beak and horns.
    const eyeRepairs = classic ? [20.85,47.12].map(cx => `<svg x="${cx-6.8}" y="25.75" width="13.6" height="13.6" viewBox="28 26 12 12" overflow="hidden" style="width:13.6px;height:13.6px">${image(completeSource)}</svg>`).join('') : '';
    // Light the clipped face silhouette so its fur reads as a padded layer.
    const face = state.goggles === 'none' ? '' : `<g filter="${ref('face-depth')}" data-owl-part="goggles"><g clip-path="${ref('face-clip')}">${image(blank,`filter="${ref('face-fur')}"`)}</g></g>`;
    const beak = `<svg x="30.4" y="40.2" width="6.6" height="10.7" viewBox="560 742 122 197" overflow="hidden"><image href="${SOURCE}" width="1254" height="1254" filter="${ref('dark-parts')}"/></svg>`;
    const horns = state.horns === 'feathered' ? `<g clip-path="${ref('horn-clip')}">${image(HEADS[state.head].feathered,`filter="${ref('dark-parts')}"`)}</g>` : '';
    return wrap(`<defs>
      <filter id="${id}-dark-parts" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
        <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 -5 0 2" result="dark"/>
        <feComposite in="dark" in2="SourceGraphic" operator="in"/>
      </filter>
      <filter id="${id}-face-fur" color-interpolation-filters="sRGB">
        <feComponentTransfer>
          <feFuncR type="linear" slope=".5" intercept=".5"/>
          <feFuncG type="linear" slope=".5" intercept=".5"/>
          <feFuncB type="linear" slope=".5" intercept=".5"/>
        </feComponentTransfer>
      </filter>
      <filter id="${id}-face-depth" filterUnits="userSpaceOnUse" x="-6" y="-6" width="80" height="84" color-interpolation-filters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="soft-edge"/>
        <feOffset in="soft-edge" dx=".45" dy=".65" result="lower-edge"/>
        <feComposite in="SourceAlpha" in2="lower-edge" operator="out" result="highlight-edge"/>
        <feFlood flood-color="#ffffff" flood-opacity=".56" result="highlight-color"/>
        <feComposite in="highlight-color" in2="highlight-edge" operator="in" result="soft-highlight"/>
        <feOffset in="soft-edge" dx="-.4" dy="-.7" result="upper-edge"/>
        <feComposite in="SourceAlpha" in2="upper-edge" operator="out" result="shade-edge"/>
        <feFlood flood-color="#18222c" flood-opacity=".26" result="shade-color"/>
        <feComposite in="shade-color" in2="shade-edge" operator="in" result="soft-shade"/>
        <feDropShadow in="SourceGraphic" dx=".15" dy=".65" stdDeviation=".65" flood-color="#18222c" flood-opacity=".27" result="lifted-face"/>
        <feMerge><feMergeNode in="lifted-face"/><feMergeNode in="soft-shade"/><feMergeNode in="soft-highlight"/></feMerge>
      </filter>
      <filter id="${id}-depth" x="-30%" y="-30%" width="170%" height="180%" color-interpolation-filters="sRGB">
        <feDropShadow dx=".1" dy=".35" stdDeviation=".25" flood-color="#18202a" flood-opacity=".25"/>
      </filter>
      <radialGradient id="${id}-eye-white" cx=".3" cy=".25" r=".8"><stop stop-color="#fff"/><stop offset=".7" stop-color="#e2e6eb"/><stop offset="1" stop-color="#99a4b0"/></radialGradient>
      ${classic ? `<radialGradient id="${id}-eye-repair-fade"><stop offset=".86" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <mask id="${id}-eye-repair-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="68" height="68" style="mask-type:alpha"><circle cx="20.85" cy="32.55" r="6.8" fill="${ref('eye-repair-fade')}"/><circle cx="47.12" cy="32.55" r="6.8" fill="${ref('eye-repair-fade')}"/></mask>` : ''}
      <pattern id="${id}-eye-fur" width="1" height="1" patternContentUnits="objectBoundingBox" viewBox="325 535 110 115" preserveAspectRatio="none"><image href="${SOURCE}" width="1254" height="1254"/></pattern>
      <clipPath id="${id}-face-clip">${faceMask}</clipPath>
      <clipPath id="${id}-horn-clip"><rect width="68" height="27"/></clipPath>
    </defs>
      ${classic ? `${image(completeSource,'data-owl-part="complete"')}
      <g data-owl-part="eye-repair" mask="${ref('eye-repair-mask')}">${eyeRepairs}</g>
      <g data-owl-part="eyes">${eyes}</g>` : `<g data-owl-part="head">${image(blank)}</g>
      ${face}
      <g data-owl-part="eyes">${eyes}</g>
      <g data-owl-part="beak" filter="${ref('depth')}">${beak}</g>
      <g data-owl-part="horns">${horns}</g>`}`);
  }
  function renderOption(group, value, color, config = studio.defaults) {
    const key = {heads:'head',eyes:'eyes',goggles:'goggles',horns:'horns'}[group] || 'head';
    return render({...studio.normalize(config),[key]:value},color);
  }
  window.Owl3DArtwork = Object.freeze({options:studio.options,defaults:studio.defaults,defaultColor,normalize:studio.normalize,render,renderOption});
})();
