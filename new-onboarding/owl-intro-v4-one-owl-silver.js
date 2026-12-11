(() => {
  'use strict';
  // Independent Silver version of V4 one owl. Preserve the tilted plush
  // silhouette, workspace, and blink; recolor the complete owl composite only.
  const prefix = 'intro-v4-one-owl-silver';
  const fill = name => `url(#${prefix}-${name})`;
  // The source is already magenta: use its green-to-red fur range (14–249),
  // rather than applying Appearance V2's blue-source filter a second time.
  const color = '#B7B9B7'; // Appearance V2 Silver
  const tintMatrix = [1, 3, 5].map(index => {
    const tint = (parseInt(color.slice(index, index + 2), 16) - 14) / 235;
    return `${tint} ${1 - tint} 0 0 0`;
  }).join(' ') + ' 0 0 0 1 0';
  /* BLINK STORYBOARD — a relaxed blink, then a soft double blink.
   * 1700ms close → 2190ms fully open; 4550ms close → 5030ms fully open;
   * 5330ms close → 5760ms fully open; rest until the 7900ms loop repeats.
   * The original pupils narrow over matching feathered fur, tinted together.
   */
  const BLINK = {
    loop:7900, closedScale:.055, ease:'cubic-bezier(.4, 0, .2, 1)',
    beats:[
      {at:1700,close:160,hold:90,open:240},
      {at:4550,close:160,hold:80,open:240},
      {at:5330,close:140,hold:70,open:220},
    ],
  };
  // Source-pixel coordinates preserve the owl's tilted face and pupil texture.
  const EYES = [
    {id:'left',x:235,y:254,angle:-20,width:94,height:82,fur:'180 300 104 80'},
    {id:'right',x:404,y:191,angle:-20,width:76,height:82,fur:'280 160 70 70'},
  ];
  const eyeLayers = EYES.map(eye => `
    <g transform="translate(${eye.x} ${eye.y}) rotate(${eye.angle})">
      <g data-v4-silver-eye-repair="" opacity="0" mask="${fill(`${eye.id}-repair-mask`)}">
        <svg x="${-eye.width / 2 - 9}" y="${-eye.height / 2 - 9}" width="${eye.width + 18}" height="${eye.height + 18}" viewBox="${eye.fur}" preserveAspectRatio="none"><use href="#${prefix}-pink-source"/></svg>
      </g>
      <g data-v4-silver-eye-scale="" style="transform-origin:0 0">
        <g clip-path="${fill(`${eye.id}-pupil-clip`)}"><g transform="rotate(${-eye.angle}) translate(${-eye.x} ${-eye.y})"><use href="#${prefix}-pink-source"/></g></g>
      </g>
    </g>`).join('');
  const messages = [
    {y:61.086, avatar:'#FFE0F1', fill:'#F8D1EB', width:137.444, text:'Let’s get the plan ready.'},
    {y:105.573, avatar:'#DCE6FF', fill:'#C4D4FF', width:122.172, text:'I found the latest numbers.'},
    {y:150.059, avatar:'#DCF3E5', fill:'#C8ECD9', width:141.427, text:'Everything is in one place.'},
  ];
  const columns = [
    {x:219.113,y:114.204,height:15.935,color:'#B891ED'},
    {x:243.016,y:104.909,height:25.231,color:'#A268E1'},
    {x:266.919,y:108.892,height:21.247,color:'#9B57DA'},
    {x:290.823,y:92.293,height:37.847,color:'#8A43D1'},
    {x:314.726,y:84.989,height:45.151,color:'#7C36CC'},
    {x:338.629,y:77.685,height:52.454,color:'#6F2BC4'},
  ];
  const tasks = [
    {y:152.715,fill:'#DED3FB',text:'Research is ready'},
    {y:171.970,fill:'#DDF1E1',text:'Plan is coming together'},
    {y:191.226,fill:'#F9D8EB',text:'Your next step, simplified'},
  ];

  window.OwlIntroScreens ||= {};
  window.OwlIntroScreens['v4-one-owl-silver'] = `
    <div class="owl-intro-content owl-intro-pen-content owl-intro-pen-v4 owl-intro-v4-one-owl owl-intro-v4-one-owl-silver">
      <svg class="owl-intro-hero" data-v4-silver-blink-scene="" viewBox="0 0 741 404.5" width="1482" height="809" role="img" aria-labelledby="${prefix}-title" style="font-family:Inter,system-ui,sans-serif">
        <title id="${prefix}-title">One silver plush Owl softly blinking beside a shared workspace with chats, insights, and tasks</title>
        <defs>
          <!-- Tint the complete blink composite, then restore pale face texture.
               Neutral eyes stay dark; highlights and white fur retain detail. -->
          <filter id="${prefix}-palette-fur" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
            <feColorMatrix in="SourceGraphic" type="matrix" values="${tintMatrix}" result="tinted-fur"/>
            <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 5 0 0 -2.5" result="pale-face"/>
            <feComposite in="pale-face" in2="SourceAlpha" operator="in" result="masked-face"/>
            <feComponentTransfer in="masked-face" result="soft-face"><feFuncA type="linear" slope=".35"/></feComponentTransfer>
            <feMerge><feMergeNode in="tinted-fur"/><feMergeNode in="soft-face"/></feMerge>
          </filter>
          <image id="${prefix}-pink-source" href="assets/intro-v4-one-owl/pink-plush.png" width="546" height="610"/>
          <filter id="${prefix}-repair-feather" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2"/></filter>
          ${EYES.map(eye => `<clipPath id="${prefix}-${eye.id}-pupil-clip"><rect x="${-eye.width / 2}" y="${-eye.height / 2}" width="${eye.width}" height="${eye.height}" rx="12"/></clipPath>
            <mask id="${prefix}-${eye.id}-repair-mask" maskUnits="userSpaceOnUse" x="${-eye.width / 2 - 12}" y="${-eye.height / 2 - 12}" width="${eye.width + 24}" height="${eye.height + 24}" style="mask-type:alpha"><rect x="${-eye.width / 2 - 5}" y="${-eye.height / 2 - 5}" width="${eye.width + 10}" height="${eye.height + 10}" rx="20" fill="#FFFFFF" filter="${fill('repair-feather')}"/></mask>`).join('')}
          <filter id="${prefix}-ground-shadow" x="-20%" y="-160%" width="140%" height="420%"><feGaussianBlur stdDeviation="8.3"/></filter>
          <filter id="${prefix}-contact-shadow" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="5.312"/></filter>
          <filter id="${prefix}-window-shadow" x="-20%" y="-25%" width="140%" height="160%"><feDropShadow dx="0" dy="8.632" stdDeviation="7.968" flood-color="#858585" flood-opacity=".302"/></filter>
          <clipPath id="${prefix}-pink-join"><path d="M175 210l41 0q13 4 17 15 9 22-2 42-11 23-34 28l-22-15z" transform="scale(.6639784946)"/></clipPath>
        </defs>
        <ellipse cx="374.152" cy="340.289" rx="313.730" ry="18.259" fill="#A1A1A1" opacity=".349" filter="${fill('ground-shadow')}"/>
        <ellipse cx="97.605" cy="339.957" rx="76.358" ry="7.968" fill="#6B6B6B" opacity=".502" filter="${fill('contact-shadow')}"/>
        <g transform="translate(171.306 108.892) rotate(3 197.866 119.848)">
          <rect width="395.731" height="239.696" rx="14.608" fill="#FFFFFF" fill-opacity=".969" stroke="#FFFFFF" stroke-width="2.656" filter="${fill('window-shadow')}"/>
          <rect width="395.731" height="23.903" rx="13.280" fill="#F7F5FA"/>
          ${['#FC6C76','#F6CE55','#7AC888'].map((color,index) => `<circle cx="${15.2715 + index * 11.9516}" cy="11.952" r="3.320" fill="${color}"/>`).join('')}
          <rect x="193.882" y="27.887" width=".664" height="198.530" fill="#D9D0ED"/>
          <g fill="#171426" dominant-baseline="hanging">
            <text x="13.280" y="35.191" font-size="8.300" font-weight="600">Chats</text>
            <text x="205.833" y="35.855" font-size="9.296" font-weight="600">Domains</text>
            <text x="205.833" y="50.462" font-size="7.304">Everything you need, together.</text>
          </g>
          ${messages.map(message => `<circle cx="19.920" cy="${message.y + 6.6398}" r="6.640" fill="${message.avatar}"/>
            <rect x="33.199" y="${message.y}" width="${message.width}" height="24.567" rx="8.632" fill="${message.fill}"/>
            <text x="40.503" y="${message.y + 7.3038}" fill="#171426" font-size="7.304" dominant-baseline="hanging">${message.text}</text>`).join('')}
          <rect x="10.624" y="201.849" width="171.306" height="25.231" rx="11.952" fill="#FFFFFF"/>
          <path d="M23.903 208.489v10.624m-5.312-5.312h10.624" fill="none" stroke="#A09AAE" stroke-width=".885" stroke-linecap="round"/>
          <text x="35.191" y="209.153" fill="#78639E" font-size="7.304" dominant-baseline="hanging">Ask your owls anything</text>
          <circle cx="166.327" cy="214.797" r="7.636" fill="#F4BDE3"/>
          <path d="M166.327 219.113v-8.632m-3.453 3.453 3.453-3.453 3.453 3.453" fill="none" stroke="#FFFFFF" stroke-width=".719" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="205.833" y="67.726" width="176.618" height="73.038" rx="6.640" fill="#E8DEFB"/>
          ${columns.map(column => `<rect x="${column.x}" y="${column.y}" width="13.280" height="${column.height}" rx="2.656" fill="${column.color}"/>`).join('')}
          ${tasks.map(task => `<circle cx="211.145" cy="${task.y + 4.6478}" r="4.648" fill="${task.fill}"/>
            <text x="223.097" y="${task.y + .664}" fill="#171426" font-size="7.304" dominant-baseline="hanging">${task.text}</text>`).join('')}
        </g>
        <g fill="#A6A8A6">
          <rect x="54.446" y="140.099" width="5.312" height="17.263" rx="2.656" transform="rotate(-30 57.102 148.731)"/>
          <rect x="69.054" y="120.180" width="5.312" height="17.263" rx="2.656" transform="rotate(-58 71.710 128.812)"/>
        </g>
        <g transform="translate(11.581 146.314)" filter="${fill('palette-fur')}">
          <!-- Preserve the original editable lower-join patch beneath the cutout. -->
          <g clip-path="${fill('pink-join')}"><use href="#${prefix}-pink-art" transform="translate(-41.831 -2.023) scale(1.35 1)"/></g>
          <image id="${prefix}-pink-art" data-v4-silver-single-owl="" href="assets/intro-v4-one-owl/pink-plush.png" width="180.942" height="202.258" preserveAspectRatio="xMidYMid meet"/>
          <g transform="translate(0 .05334) scale(.3313956044)">${eyeLayers}</g>
        </g>
      </svg>
      <h1 id="intro-title" tabindex="-1">Your AI Teammate Owls</h1>
      <p class="owl-intro-description">We’re shipping Wisdom across the entire product, including <strong>Reports</strong>, <strong>Apps</strong>, and <strong>Domains</strong>, to proactively stay on top of everything that matters to you.</p>
      <a class="owl-intro-continue" data-intro-continue href="?version=grok-style&amp;introVersion=v4-one-owl-silver&amp;step=connections">Get started</a>
    </div>`;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scene;
  let animations = [];
  let pendingRender = false;

  function blinkFrames() {
    const eyes = [{offset:0,transform:'scale(1, 1)',easing:BLINK.ease}];
    const repairs = [{offset:0,opacity:0}];
    const addEye = (at, scale) => eyes.push({offset:at / BLINK.loop,transform:`scale(1, ${scale})`,easing:BLINK.ease});
    const addRepair = (at, opacity) => repairs.push({offset:at / BLINK.loop,opacity});
    BLINK.beats.forEach(beat => {
      const closed = beat.at + beat.close;
      const opening = closed + beat.hold;
      const open = opening + beat.open;
      addEye(beat.at,1);
      addEye(closed,BLINK.closedScale);
      addEye(opening,BLINK.closedScale);
      addEye(open,1);
      addRepair(beat.at,0);
      addRepair(beat.at + 35,1);
      addRepair(open - 35,1);
      addRepair(open,0);
    });
    addEye(BLINK.loop,1);
    addRepair(BLINK.loop,0);
    return {eyes,repairs};
  }

  function syncPlayback() {
    const paused = reducedMotion.matches || document.hidden || document.body.dataset.flowStep !== 'intro';
    animations.forEach(animation => paused ? animation.pause() : animation.play());
  }

  function mount() {
    const next = document.querySelector('[data-v4-silver-blink-scene]');
    if (next !== scene) {
      animations.forEach(animation => animation.cancel());
      animations = [];
      scene = next;
      if (scene) {
        const frames = blinkFrames();
        const options = {duration:BLINK.loop,iterations:Infinity,easing:'linear',fill:'both'};
        scene.querySelectorAll('[data-v4-silver-eye-scale]').forEach(eye => animations.push(eye.animate(frames.eyes,options)));
        scene.querySelectorAll('[data-v4-silver-eye-repair]').forEach(repair => animations.push(repair.animate(frames.repairs,options)));
        const start = document.timeline.currentTime;
        animations.forEach(animation => { animation.startTime = start; });
      }
    }
    syncPlayback();
  }

  function afterRender() {
    if (pendingRender) return;
    pendingRender = true;
    queueMicrotask(() => { pendingRender = false;mount(); });
  }
  window.addEventListener('owl-intro:version-change',afterRender);
  window.addEventListener('owl-flow:change',afterRender);
  window.addEventListener('popstate',afterRender);
  document.addEventListener('visibilitychange',syncPlayback);
  reducedMotion.addEventListener('change',() => {
    if (reducedMotion.matches) animations.forEach(animation => { animation.currentTime = 0; });
    syncPlayback();
  });
  document.addEventListener('DOMContentLoaded',afterRender,{once:true});
})();
