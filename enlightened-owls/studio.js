import { heads, patterns, masks, maskByHead, beaks, colorSets } from './artwork.js';

const byId = id => document.getElementById(id);
const parts = [
  { key:'head', label:'Head', prefix:'H',
    names:['Round','Arch','Rounded square','Tufted','Heart'] },
  { key:'pattern', label:'Pattern', prefix:'P',
    names:['Dots','Vertical','Checkerboard','Squares','Diamonds','Crosshatch','Diagonal 45°','Stipple','Grid','Pluses','Square grid','Horizontal','Diagonal 135°'] },
  { key:'mask', label:'Eye mask', prefix:'M',
    names:['Classic','Rounded','Heart','Pointed','Angular','Winged','Horned'] },
  { key:'beak', label:'Beak', prefix:'B',
    names:['Teardrop','Triangle','Diamond','Spade','Leaf'] }
];
const partCode = (p, index) => p.prefix + String(index + 1).padStart(2, '0');
const initial = { head:0, pattern:0, mask:0, beak:0, color:0 };
const swatches = [0, 2, 3, 11, 4, 24, 23];
// Source codes in the order of the Black E00 frame, one row per head.
// Some distinct presets share colors, so retain each source code.
const presetRows = [
  ["M01-B01-01A","M02-B03-01B","M03-B05-01C","M04-B02-02D","M05-B04-02B","M01-B01-03A","M02-B03-03B","M03-B05-03D","M04-B02-04C","M05-B04-04B","M06-B01-05C","M07-B03-05B","M03-B05-05A"],
  ["M03-B02-06B","M04-B04-06C","M05-B01-06D","M01-B03-07B","M02-B05-07A","M03-B02-08C","M04-B04-08D","M05-B01-08B","M01-B03-09B","M02-B05-09C","M06-B02-10D","M07-B04-10A","M05-B01-10B"],
  ["M05-B03-11A","M06-B05-11B","M07-B02-11C","M01-B04-12D","M02-B01-12B","M03-B03-13A","M04-B05-13B","M05-B02-13D","M06-B04-14C","M07-B01-14B","M01-B03-15C","M02-B05-15B","M03-B02-15A"],
  ["M07-B04-16B","M01-B01-16C","M02-B03-16D","M03-B05-17B","M04-B02-17A","M05-B04-18C","M06-B01-18D","M07-B03-18B","M01-B05-19B","M02-B02-19C","M03-B04-20D","M04-B01-20A","M05-B03-20B"],
  ["M04-B05-21A","M05-B02-21B","M01-B04-21C","M02-B01-22D","M03-B03-22B","M04-B05-23A","M05-B02-23B","M01-B04-23D","M02-B01-24C","M03-B03-24B","M06-B05-25C","M07-B02-25B","M01-B04-25A"]
];
const presets = presetRows.flatMap((row,head)=>row.map((spec,pattern)=>{
  const [mask,beak,code] = spec.split('-');
  return {
    head, pattern, mask:Number(mask.slice(1))-1, beak:Number(beak.slice(1))-1,
    color:colorSets.findIndex(set=>set.codes.includes(code)), code
  };
}));
function matchingPreset(s) {
  const item = presets[s.head * patterns[s.head].length + s.pattern];
  return item.mask===s.mask && item.beak===s.beak && item.color===s.color ? item : null;
}
function colorCode(s) {
  return matchingPreset(s)?.code ?? colorSets[s.color].codes[0];
}
const previous = [], next = [];
let state = readLink();
function identifier(s) {
  return [...parts.map(p => partCode(p, s[p.key])), colorCode(s)].join('-');
}
function readLink() {
  const tokens = location.hash.slice(1).toUpperCase().split('-');
  if (tokens.length !== 5) return initial;
  const color = colorSets.findIndex(set => set.codes.includes(tokens[4]));
  if (color < 0) return initial;
  const result = {color};
  for (const [i,p] of parts.entries()) {
    const index = p.names.findIndex((_, n) => partCode(p,n) === tokens[i]);
    if (index < 0) return initial;
    result[p.key] = index;
  }
  return result;
}

// All paths are in Pen's original frame coordinates. Drawing the fill over
// a double-width stroke reproduces the outside alignment in the source.
function owl(s, exporting = false) {
  const {head:h, pattern:p, mask:m, beak:b, color:c} = s;
  const [body, pattern, face, ink, iris, bill] = colorSets[c].colors;
  const eyes = [35,85].map((x,i) => `
    <g ${exporting ? 'id="'+(i ? 'Right-eye' : 'Left-eye')+'"' : ''}>
      <circle cx="${x}" cy="53" r="13" fill="${ink}"/>
      <circle cx="${x}" cy="53" r="10" fill="${iris}"/>
      <circle cx="${x}" cy="53" r="6" fill="${ink}"/>
      <path transform="translate(${x-12} 39)" d="M0 8q12-15 24 0-12-8-24 0z" fill="${ink}"/>
    </g>`).join('');
  const layer = name => exporting ? 'id="' + name + '"' : '';
  const round = m >= 5 && (h < 2 || h === 4);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" ${exporting ? 'width="480" height="480"' : 'class="art" aria-hidden="true"'}>
    ${exporting ? '<title>Enlightened Owl · E00 · ' + identifier(s) + '</title>' : ''}
    <path ${layer('Head')} d="${heads[h]}" fill="${body}" stroke="${body}" stroke-width="3.4" paint-order="stroke fill"/>
    <path ${layer('Pattern')} d="${patterns[h][p]}" fill="${pattern}"/>
    <path ${layer('Eye-mask')} d="${masks[maskByHead[h][m]]}" fill="${face}" stroke="${ink}" stroke-linejoin="${round ? 'round' : 'miter'}" stroke-width="5" paint-order="stroke fill"/>
    <g ${layer('Eyes-E00')}>${eyes}</g>
    <path ${layer('Beak')} d="${beaks[b]}" fill="${bill}" stroke="#1D1C12" stroke-linejoin="round" stroke-width="4" paint-order="stroke fill"/>
  </svg>`;
}

function icon(key,i) {
  const [path, viewBox, solid] = {
    head: [heads[i], '0 0 120 120', false],
    pattern: [patterns[2][i], i === 7 ? '36 36 48 48' : '24 24 72 72', true],
    mask: [masks[maskByHead[state.head][i]], '0 0 120 120', false],
    beak: [beaks[i], '43 63 34 34', true]
  }[key];
  return `<svg class="symbol" aria-hidden="true" viewBox="${viewBox}">
    <path d="${path}" ${solid ? 'fill="currentColor"' : 'stroke="currentColor" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linejoin="round" fill="none"'}/>
  </svg>`;
}

function makeOptions() {
  byId('brand').innerHTML = owl({head:3, pattern:0, mask:6, beak:2, color:2});
  byId('options').innerHTML = parts.map(p => `
    <section class="group">
      <div class="label">
        <h2 id="${p.key}Label">${p.label}</h2>
        <span class="value" id="${p.key}Value"></span>
      </div>
      <div id="${p.key}" class="choices ${p.key}" role="radiogroup" aria-labelledby="${p.key}Label">
        ${p.names.map((name,i) => `
          <button class="tile" role="radio" data-index="${i}" title="${partCode(p,i)} · ${name}" aria-label="${name}">
            ${icon(p.key,i)}
          </button>`).join('')}
      </div>
    </section>`).join('');
  for (const p of parts) attachGroup(byId(p.key), p.key);
  attachGroup(byId('colors'), 'color');
}

function attachGroup(group,key) {
  group.addEventListener('click',event => {
    const choice = event.target.closest('button');
    if (choice) apply({...state, [key]: Number(choice.dataset.index)});
  });
  group.addEventListener('keydown',event => {
    const buttons = [...group.children];
    const pos = buttons.indexOf(event.target);
    const cols = 7;
    let offset;
    switch(event.key) {
      case 'ArrowRight': offset = 1; break;
      case 'ArrowLeft': offset = -1; break;
      case 'ArrowUp': offset = buttons.length > cols ? -cols : -1; break;
      case 'ArrowDown': offset = buttons.length > cols ? cols : 1; break;
      case 'Home': offset = -pos; break;
      case 'End': offset = buttons.length - 1 - pos; break;
      default: return;
    }
    event.preventDefault();
    const target = buttons[(pos+offset+buttons.length) % buttons.length];
    target.focus();
    target.click();
  });
}
function mark(group,index) {
  for (const button of group.children) {
    const selected = Number(button.dataset.index) === index;
    button.setAttribute('aria-checked',selected);
    button.tabIndex = selected ? 0 : -1;
  }
}
function paintColors() {
  const colors = byId('colors');
  const hadFocus = colors.contains(document.activeElement);
  const visible = swatches.includes(state.color) ? swatches : [...swatches.slice(0,-1),state.color];
  byId('setName').textContent = colorCode(state);
  if (colors.dataset.set !== visible.join()) {
    colors.dataset.set = visible.join();
    colors.innerHTML = visible.map(i => {
      const {colors:[base,accent,face,ink,iris,bill],codes} = colorSets[i];
      const stripe = [base,accent,face,face === '#1D1C12' ? ink : iris, bill];
      const gradient = stripe.map((hex,j) => hex+' '+[0,24,45,76,90][j]+'% '+[24,45,76,90,100][j]+'%').join(',');
      return `<button class="color" role="radio" data-index="${i}" title="Color set ${codes.join(' · ')}" aria-label="Color set ${codes[0]}"><span class="chip" style="background:linear-gradient(to bottom,${gradient})"></span></button>`;
    }).join('');
  }
  mark(colors,state.color);
  if (hadFocus) colors.querySelector('[aria-checked=true]').focus({preventScroll:true});
}
function render(writeURL=true) {
  const desc = parts.map(p=>p.label + ' ' + p.names[state[p.key]]).join(', ') + ', Color set ' + colorCode(state);
  byId('owl').innerHTML = owl(state);
  byId('owl').setAttribute('aria-label',desc);
  if (byId('mask').dataset.fit !== String(state.head)) {
    byId('mask').dataset.fit = state.head;
    [...byId('mask').children].forEach((el,i) => el.innerHTML = icon('mask',i));
  }
  for (const p of parts) {
    mark(byId(p.key),state[p.key]);
    byId(p.key+'Value').textContent = p.names[state[p.key]];
  }
  paintColors();
  byId('undo').disabled = !previous.length;
  byId('redo').disabled = !next.length;
  if (writeURL) {
    byId('announcement').textContent = desc;
    const hash = identifier(state) === identifier(initial) ? '' : '#' + identifier(state);
    history.replaceState(null,'',location.pathname+location.search+hash);
  }
}
function apply(value) {
  if (identifier(value) === identifier(state)) return;
  previous.push(state);
  next.length = 0;
  state = value;
  render();
}
function step(from,to) {
  if (!from.length) return;
  to.push(state);
  state = from.pop();
  render();
}
byId('reset').onclick = () => apply(initial);
byId('undo').onclick = () => step(previous,next);
byId('redo').onclick = () => step(next,previous);
byId('shuffle').onclick = () => {
  const random = (size,old) => (old + 1 + Math.floor(Math.random() * (size - 1))) % size;
  const result = {color:random(colorSets.length,state.color)};
  for (const p of parts) result[p.key] = random(p.names.length,state[p.key]);
  apply(result);
};
byId('download').onclick = () => {
  const svg = new Blob([owl(state,true)], {type:'image/svg+xml;charset=utf-8'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(svg);
  a.download = 'enlightened-owl-E00-' + identifier(state) + '.svg';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=> URL.revokeObjectURL(a.href),10000);
};
document.addEventListener('keydown',event => {
  if (document.querySelector('dialog[open]') || !(event.metaKey || event.ctrlKey)) return;
  if (event.key.toLowerCase() === 'z') {
    event.preventDefault();
    byId(event.shiftKey ? 'redo' : 'undo').click();
  }
});
window.addEventListener('hashchange',() => {
  state = readLink();
  next.length = previous.length = 0;
  render(false);
});
const presetDialog = byId('presets');
const presetGrid = byId('presetGrid');
function buildPresets() {
  byId('patternLabels').innerHTML = parts[1].names.map((name,i) =>
    `<span>${partCode(parts[1],i)}<small>${name}</small></span>`).join('');
  presetGrid.innerHTML = parts[0].names.map((name,h) =>
    `<section class="presetRow" aria-labelledby="row${h}">
      <h3 id="row${h}">${partCode(parts[0],h)}<span>${name}</span></h3>
    </section>`).join('');
  for (const [i,p] of presets.entries()) {
    const [head, pattern, mask, beak] = parts.map(part=>partCode(part,p[part.key]));
    const label = [head,pattern,'E00',mask,beak,p.code].join(' · ');
    const desc = parts.map(part=>part.names[p[part.key]]).join(', ');
    presetGrid.children[p.head].insertAdjacentHTML('beforeend',
      `<button class="presetTile" data-index="${i}" title="${label}" aria-label="${label}, ${desc}">
        ${owl(p)}
        <span class="faceCodes">${mask} · ${beak}</span>
        <span class="mobilePattern">${pattern}</span>
      </button>`);
  }
}
byId('preset').onclick = () => {
  if (!presetGrid.childElementCount) buildPresets();
  const selected = matchingPreset(state);
  const buttons = presetGrid.querySelectorAll('button');
  buttons.forEach((button,i) => button.setAttribute('aria-pressed',presets[i]===selected));
  const target = selected ? buttons[presets.indexOf(selected)] : buttons[0];
  presetDialog.showModal();
  presetDialog.scrollTop = 0;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'nearest'});
};
presetGrid.onclick = event => {
  const btn = event.target.closest('button');
  if (!btn) return;
  const {head,pattern,mask,beak,color} = presets[Number(btn.dataset.index)];
  apply({head,pattern,mask,beak,color});
  presetDialog.close();
};
presetGrid.onkeydown = event => {
  if (!event.target.matches('.presetTile')) return;
  const buttons = [...presetGrid.querySelectorAll('button')];
  const current = buttons.indexOf(event.target);
  let dest;
  switch (event.key) {
    case 'ArrowLeft': dest=current-1; break;
    case 'ArrowRight': dest=current+1; break;
    case 'Home': dest=0; break;
    case 'End': dest=buttons.length-1; break;
    case 'ArrowUp':
    case 'ArrowDown': {
      // On narrow screens, a head row wraps onto several lines.
      const down = event.key==='ArrowDown';
      const here = event.target.getBoundingClientRect();
      const candidates = buttons.map((button,i)=>({i,box:button.getBoundingClientRect()}))
        .filter(({box})=>down ? box.top>here.bottom : box.bottom<here.top);
      const row = down ? candidates[0] : candidates.at(-1);
      if (!row) break;
      const nearest = candidates.filter(({box})=>box.top===row.box.top)
        .sort((a,b)=>Math.abs(a.box.left-here.left)-Math.abs(b.box.left-here.left));
      dest = nearest[0].i;
      break;
    }
    default: return;
  }
  event.preventDefault();
  buttons[dest]?.focus();
};

const palette = byId('palette');
byId('allColors').onclick = () => {
  const gallery = byId('gallery');
  gallery.innerHTML = colorSets.map(({codes},i) => {
    const option = {...state, color:i};
    const code = colorCode(option);
    return `<button class="variant" aria-pressed="${i===state.color}" data-index="${i}" aria-label="Color set ${code}" title="${codes.join(' · ')}">
      ${owl(option)}${code}
    </button>`;
  }).join('');
  palette.showModal();
  const active = gallery.querySelector('[aria-pressed=true]');
  active.focus({preventScroll:true});
  const bounds = active.getBoundingClientRect();
  const frame = palette.getBoundingClientRect();
  const barHeight = palette.querySelector('.dialogBar').offsetHeight;
  if (bounds.top < frame.top + barHeight || bounds.bottom > frame.bottom) {
    palette.scrollTop += bounds.top - frame.top - barHeight - 8;
  }
};
byId('gallery').onclick = event => {
  const btn = event.target.closest('button');
  if (!btn) return;
  apply({...state,color:Number(btn.dataset.index)});
  palette.close();
};
byId('expand').onclick = () => {
  byId('large').innerHTML = owl(state);
  byId('zoom').showModal();
};
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) dialog.close();
  };
}
makeOptions();
render(false);
