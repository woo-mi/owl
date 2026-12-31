import { heads, patterns, masks, maskByHead, beaks, colorSets, eyePatterns } from './artwork.js?v=black65';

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
const activities = ['Default', 'Analyzing', 'Thinking/working', 'Building', 'Researching'];
const eyeCode = i => 'E0' + i;
const initial = { head:0, pattern:0, eye:0, mask:0, beak:0, color:0 };
const swatches = [0, 2, 3, 11, 4, 24, 23];
// Source codes in the order of the Black frame, one row per head.
// Some distinct presets share colors, so retain each source code.
const presetRows = [
  ["E01-M01-B01-01A","E02-M02-B03-01B","E03-M03-B05-01C","E04-M04-B02-02D","E01-M05-B04-02B","E02-M01-B01-03A","E03-M02-B03-03B","E04-M03-B05-03D","E01-M04-B02-04C","E02-M05-B04-04B","E03-M06-B01-05C","E04-M07-B03-05B","E01-M03-B05-05A"],
  ["E02-M03-B02-06B","E03-M04-B04-06C","E04-M05-B01-06D","E01-M01-B03-07B","E02-M02-B05-07A","E03-M03-B02-08C","E04-M04-B04-08D","E01-M05-B01-08B","E02-M01-B03-09B","E03-M02-B05-09C","E04-M06-B02-10D","E01-M07-B04-10A","E02-M05-B01-10B"],
  ["E03-M05-B03-11A","E04-M06-B05-11B","E01-M07-B02-11C","E02-M01-B04-12D","E03-M02-B01-12B","E04-M03-B03-13A","E01-M04-B05-13B","E02-M05-B02-13D","E03-M06-B04-14C","E04-M07-B01-14B","E01-M01-B03-15C","E02-M02-B05-15B","E03-M03-B02-15A"],
  ["E04-M07-B04-16B","E01-M01-B01-16C","E02-M02-B03-16D","E03-M03-B05-17B","E04-M04-B02-17A","E01-M05-B04-18C","E02-M06-B01-18D","E03-M07-B03-18B","E04-M01-B05-19B","E01-M02-B02-19C","E02-M03-B04-20D","E03-M04-B01-20A","E04-M05-B03-20B"],
  ["E01-M04-B05-21A","E02-M05-B02-21B","E03-M01-B04-21C","E04-M02-B01-22D","E01-M03-B03-22B","E02-M04-B05-23A","E03-M05-B02-23B","E04-M01-B04-23D","E01-M02-B01-24C","E02-M03-B03-24B","E03-M06-B05-25C","E04-M07-B02-25B","E01-M01-B04-25A"]
];
const presets = presetRows.flatMap((row,head)=>row.map((spec,pattern)=>{
  const [eye,mask,beak,code] = spec.split('-');
  return {
    head, pattern, eye:Number(eye.slice(1)), mask:Number(mask.slice(1))-1, beak:Number(beak.slice(1))-1,
    color:colorSets.findIndex(set=>set.codes.includes(code)), code
  };
}));
function matchingDesign(s) {
  const item = presets[s.head * patterns[s.head].length + s.pattern];
  return item.mask===s.mask && item.beak===s.beak && item.color===s.color ? item : null;
}
function colorCode(s) {
  return matchingDesign(s)?.code ?? colorSets[s.color].codes[0];
}
const previous = [], next = [];
let state = readLink();
function identifier(s) {
  const codes = parts.map(p => partCode(p, s[p.key]));
  codes.splice(2,0,eyeCode(s.eye));
  return [...codes,colorCode(s)].join('-');
}
function readLink() {
  const tokens = location.hash.slice(1).toUpperCase().split('-');
  const eye = tokens.length === 6 ? activities.findIndex((_,i)=>eyeCode(i)===tokens[2]) : null;
  if (eye === -1) return initial;
  if (eye !== null) tokens.splice(2,1);
  if (tokens.length !== 5) return initial;
  const color = colorSets.findIndex(set => set.codes.includes(tokens[4]));
  if (color < 0) return initial;
  const result = {color};
  for (const [i,p] of parts.entries()) {
    const index = p.names.findIndex((_, n) => partCode(p,n) === tokens[i]);
    if (index < 0) return initial;
    result[p.key] = index;
  }
  // Links made before the activity tabs inherit the corresponding preset's eyes.
  result.eye = eye ?? matchingDesign(result)?.eye ?? initial.eye;
  return result;
}

// E00 has no outer pattern. Pen's patterned eye pairs start at E01.
function eyePattern(eye, side, fill) {
  if (eye === 0) return '';
  return `<path d="${eyePatterns[eye-1][side]}" fill="${fill}" fill-rule="evenodd"/>`;
}

// All paths are in Pen's original frame coordinates. Drawing the fill over
// a double-width stroke reproduces the outside alignment in the source.
function owl(s, exporting = false) {
  const {head:h, pattern:p, mask:m, beak:b, color:c, eye} = s;
  const [body, pattern, face, ink, accent, bill] = colorSets[c].colors;
  const black = '#1D1C12';
  const eyeInk = eye === 0 ? ink : black;
  const iris = eye !== 0 && face === black ? ink : accent;
  const eyes = [35,85].map((x,i) => `
    <g ${exporting ? 'id="'+(i ? 'Right-eye' : 'Left-eye')+'"' : ''}>
      ${eyePattern(eye,i,ink)}
      <circle cx="${x}" cy="53" r="13" fill="${eyeInk}"/>
      <circle cx="${x}" cy="53" r="10" fill="${iris}"/>
      <circle cx="${x}" cy="53" r="6" fill="${eyeInk}"/>
      <path transform="translate(${x-12} 39)" d="M0 8q12-15 24 0-12-8-24 0z" fill="${ink}"/>
    </g>`).join('');
  const layer = name => exporting ? 'id="' + name + '"' : '';
  const round = m >= 5 && (h < 2 || h === 4);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" data-eye="${eyeCode(eye)}" ${exporting ? 'width="480" height="480"' : 'class="art" aria-hidden="true"'}>
    ${exporting ? '<title>Enlightened Owl · ' + activities[eye] + ' · ' + identifier(s) + '</title>' : ''}
    <path ${layer('Head')} d="${heads[h]}" fill="${body}" stroke="${body}" stroke-width="3.4" paint-order="stroke fill"/>
    <path ${layer('Pattern')} d="${patterns[h][p]}" fill="${pattern}"/>
    <path ${layer('Eye-mask')} d="${masks[maskByHead[h][m]]}" fill="${face}" stroke="${ink}" stroke-linejoin="${round ? 'round' : 'miter'}" stroke-width="5" paint-order="stroke fill"/>
    <g ${layer('Eyes-'+eyeCode(eye))}>${eyes}</g>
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
  byId('brand').innerHTML = owl({head:3, pattern:0, eye:1, mask:6, beak:2, color:2});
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
  const desc = activities[state.eye] + ', ' + parts.map(p=>p.label + ' ' + p.names[state[p.key]]).join(', ') + ', Color set ' + colorCode(state);
  activityTabs.forEach((tab,i)=>{
    tab.setAttribute('aria-selected',i===state.eye);
    tab.tabIndex = i===state.eye ? 0 : -1;
  });
  byId('previewPanel').setAttribute('aria-labelledby',activityTabs[state.eye].id);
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
const activityTabs = activities.map((label,eye)=>{
  const tab = document.createElement('button');
  tab.id = 'activity-' + eyeCode(eye);
  tab.type = 'button';
  tab.setAttribute('role','tab');
  tab.setAttribute('aria-controls','previewPanel');
  tab.innerHTML = `<svg class="symbol" viewBox="10 28 50 50" aria-hidden="true" fill="currentColor">
    ${eyePattern(eye,0,'currentColor')}
    <circle cx="35" cy="53" r="11.5" fill="none" stroke="currentColor" stroke-width="3"/>
    <circle cx="35" cy="53" r="6"/>
  </svg>${label}`;
  tab.onclick = ()=>apply({...state,eye});
  byId('activities').append(tab);
  return tab;
});
byId('activities').onkeydown = event=>{
  const current = activityTabs.indexOf(event.target);
  const count = activityTabs.length;
  const dest = {ArrowDown:(current+1)%count, ArrowUp:(current+count-1)%count, Home:0, End:count-1}[event.key];
  if (dest===undefined) return;
  event.preventDefault();
  activityTabs[dest].focus();
  activityTabs[dest].click();
};
byId('reset').onclick = () => apply(initial);
byId('undo').onclick = () => step(previous,next);
byId('redo').onclick = () => step(next,previous);
byId('shuffle').onclick = () => {
  const random = (size,old) => (old + 1 + Math.floor(Math.random() * (size - 1))) % size;
  const result = {eye:state.eye, color:random(colorSets.length,state.color)};
  for (const p of parts) result[p.key] = random(p.names.length,state[p.key]);
  apply(result);
};
byId('download').onclick = () => {
  const svg = new Blob([owl(state,true)], {type:'image/svg+xml;charset=utf-8'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(svg);
  a.download = 'enlightened-owl-' + identifier(state) + '.svg';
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
  presetGrid.innerHTML = presets.map((p,i) => {
    const description = parts.map(part=>part.names[p[part.key]]).join(', ');
    return `<button class="presetTile" data-index="${i}" aria-label="Owl ${i+1}, ${activities[p.eye]}, ${description}, ${p.code}">${owl(p)}</button>`;
  }).join('');
}
byId('preset').onclick = () => {
  if (!presetGrid.childElementCount) buildPresets();
  const design = matchingDesign(state);
  const selected = design?.eye===state.eye ? design : null;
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
  const {head,pattern,eye,mask,beak,color} = presets[Number(btn.dataset.index)];
  apply({head,pattern,eye,mask,beak,color});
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
      const columns = getComputedStyle(presetGrid).gridTemplateColumns.split(' ').length;
      dest = current + (event.key==='ArrowDown' ? columns : -columns);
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
