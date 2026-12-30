import { Owl, clamp, lerp } from './owl.js?v=plush';
import { PlushOwl } from './plush.js';

/*
 * ANIMATION STORYBOARD — time in milliseconds, one clock per row
 * Solo      0–1300   tumble through looks      8500–9900   squeeze and spring
 *           17600    wind up                   17900–18600 turn, then settle
 * Team      2150     start drawing tools       5300        return in pairs
 *           9500     draw final set            11700       turn back into Owls
 * Shuffle   0–3100   quick changes             4100, 6450  look right, blink
 */
const SOLO = { duration: 20128, swaps: 7, interval: 180, spin: 17900, spinLength: 690 };
const TEAM = { duration: 16000, morph: 420, stroke: 510 };
const SHUFFLE = {
  duration: 7578,
  changes: [0, 240, 510, 760, 1050, 1320, 1590, 1880, 2170, 2430, 2730, 3060, 4100, 6450],
};

const { heads, eyes, goggles } = window.OwlStudioArtwork.options;
const colors = [
  '#1E86FC', '#D6C54D', '#15B8A3', '#30B178', '#31B5D1', '#FE6A10',
  '#F69312', '#7D82DB', '#FA70AB', '#FB2C3F', '#E76DD8', '#905AFA',
  '#B7B9B7', '#2B63DC', '#A16C39', '#13C16F', '#D95C30',
];
const accessories = ['none', 'feathered', 'santa'];
const hats = [0, 1, 0, 2, 0, 1, 0, 0];
function look(head, eye, mask, hat, color) {
  return { head: heads[head].id, eyes: eyes[eye].id, goggles: goggles[mask].id, horns: accessories[hat], color };
}

// Relatively prime cycles let the shuffle visit every allowed combination.
function wardrobe(i) {
  return look(i % 3, (i + Math.floor(i / 3)) % 3, (3 * i + 1) % 5, hats[i % hats.length], colors[i % colors.length]);
}

const TAU = 2 * Math.PI;
const ease = t => t * t * (3 - 2 * t);
const ramp = (t, start, length) => ease(clamp((t - start) / length));
function track(t, keys) {
  for (let i = 1; i < keys.length; i++) {
    const [end, b] = keys[i];
    if (t <= end) {
      const [start, a] = keys[i - 1];
      return lerp(a, b, ramp(t, start, end - start));
    }
  }
  return keys.at(-1)[1];
}

function blink(t, beats, length = 190) {
  return beats.reduce((closed, beat) =>
    Math.max(closed, 1 - ramp(Math.abs(t - beat), 14, length / 2)), 0);
}

const soloLooks = [
  look(0, 1, 1, 0, '#A58AF7'), look(1, 0, 2, 0, '#FA70AB'),
  look(0, 2, 3, 0, '#1E86FC'), look(2, 1, 4, 0, '#15B8A3'),
];
const soloGaze = [[0, 0], [1050, 0], [1270, 0.78], [3150, 0.78], [3320, -0.86],
  [5300, -0.86], [5500, 0.1], [6960, 0.1], [7110, 0.8], [8400, 0.8], [8790, 0],
  [11300, 0], [11500, -0.87], [14000, -0.87], [14190, 0.74], [16850, 0.74],
  [17600, -0.45], [18100, 0], [18700, 0.8], [19950, 0.8], [20128, 0]];
const shrink = [[0, 1], [8480, 1], [8670, 1.06], [9080, 0.025], [9170, 0.025],
  [9510, 1.1], [9700, 0.965], [9880, 1]];
const plushLooks = [look(0, 0, 1, 0, '#2B63DC'), ...soloLooks.slice(1), soloLooks[0]];
function watchPointer(button) {
  const pointer = { x: 0, y: 0, strength: 0, active: false };
  button.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const box = button.getBoundingClientRect();
    pointer.x = 2 * (event.clientX - box.left) / box.width - 1;
    pointer.y = 2 * (event.clientY - box.top) / box.height - 1;
    pointer.active = true;
  });
  button.addEventListener('pointerleave', () => { pointer.active = false; });
  return pointer;
}

function solo([owl], t, lap, delta, pointer) {
  const looks = owl instanceof PlushOwl ? plushLooks : soloLooks;
  const rise = owl instanceof PlushOwl ? 3 : 10;
  const index = Math.min(SOLO.swaps, Math.floor(t / SOLO.interval));
  const style = n => n === SOLO.swaps ? looks[lap % looks.length] :
    n < 0 ? looks[(lap + looks.length - 1) % looks.length] : wardrobe(lap * SOLO.swaps + n);
  const mix = ramp(t - index * SOLO.interval, 0, 116);
  const spin = ramp(t, SOLO.spin, SOLO.spinLength);
  const windup = track(t, [[0, 0], [17500, 0], [17900, -0.36], [18100, 0],
    [18590, 0.29], [18840, -0.12], [19150, 0]]);
  const breath = Math.sin(TAU * t * 6 / SOLO.duration);
  const turn = Math.sin(TAU * t * 3 / SOLO.duration);
  const tilt = track(t, [[0, 0], [1300, 9], [1620, 5], [3140, 5], [3550, -8],
    [5400, -5], [6150, 1], [8070, 6], [9200, -12], [9640, 4], [10800, -2],
    [14000, -5], [14450, 7], [17000, 3], [17900, -8], [18590, 6], [20128, 0]]);
  pointer.strength = lerp(pointer.strength, Number(pointer.active), 1 - Math.exp(-delta / 110));
  owl.render({
    from: style(index - 1), to: style(index), mix,
    y: -rise * (1 - ramp(t, 0, 1270)) + 1.3 * breath - rise * ramp(t, 19800, 328),
    x: 1.2 * turn, tilt: tilt + 1.2 * turn,
    squash: 1 + 0.012 * breath - 0.055 * Math.sin(mix * Math.PI),
    scale: track(t, shrink),
    yaw: TAU * spin + windup,
    gazeX: lerp(track(t, soloGaze), pointer.x, pointer.strength),
    gazeY: lerp(0.4 * turn, pointer.y, pointer.strength),
    blink: Math.max(blink(t, [1440, 3270, 6540, 6790, 12500, 14100, 17800, 19200]), blink(t, [10090], 390)),
  });
}

// Each track preserves its own color. The silhouette reshapes before the ink
// draws on, and the previous strokes erase before the next transformation.
const crew = [
  { color: '#A68AF6', changes: [[2150, 'inbox'], [4600, 'mail'], [7860, null], [9500, 'send'], [11700, null]] },
  { color: '#F66CA5', changes: [[2300, 'calendar'], [5300, null], [7300, 'replies'], [9350, 'chat'], [12100, null]] },
  { color: '#02AFF4', changes: [[3800, 'globe'], [6230, 'cross'], [8170, null], [10000, 'check'], [11850, null]] },
  { color: '#F6BD05', changes: [[2400, 'search'], [5610, null], [7520, 'file'], [10550, 'plus'], [12300, null]] },
];
const teamGaze = [[0, 0.7], [975, 0.7], [1130, -0.9], [2740, -0.9], [2890, 0.9],
  [5500, 0.9], [5890, -0.8], [6910, -0.8], [7060, 0.85], [8690, 0.85], [9010, -0.7],
  [12000, -0.7], [12990, -0.7], [13200, 0.95], [14100, 0.95], [14300, -0.65], [15500, -0.65], [15700, 0.7]];

function team(owls, t, lap) {
  owls.forEach((owl, i) => {
    const { changes, color } = crew[i];
    const face = n => look((i + n) % 3, (i * 2 + n + 1) % 3, 1 + (i + n) % 4, (i + n) % 4 === 2 ? 1 : 0, color);
    let to = face(lap * 2);
    let from = to;
    let start = -1000;
    let count = 0;
    for (const [beat, tool] of changes) {
      if (beat > t) break;
      from = to;
      to = tool ? { tool, color } : face(lap * 2 + ++count);
      start = beat;
    }
    const elapsed = t - start;
    const mix = ramp(elapsed, 0, TEAM.morph);
    const kick = Math.sin(mix * Math.PI);
    const phase = TAU * t / TEAM.duration;
    const sway = Math.sin(phase * 5 + i * 1.8);
    const eyesTime = t - i * 53;
    const gazeX = track(eyesTime, teamGaze);
    const faceWeight = lerp(from.tool ? 0 : 1, to.tool ? 0 : 1, mix);
    owl.render({
      from, to, mix,
      draw: mix < 0.5 ? 1 - ramp(mix, 0, 0.5) : ramp(elapsed, TEAM.morph * 0.5, TEAM.stroke),
      x: 1.3 * sway, y: 1.45 * Math.sin(phase * 7 + i) - 3.7 * kick,
      tilt: lerp(2.3 * sway, 6 * sway + 5 * gazeX, faceWeight) + (i % 2 ? -11 : 11) * kick,
      squash: 1 - 0.14 * kick + 0.014 * sway, scale: 1 - 0.09 * kick,
      gazeX, gazeY: 0.48 * Math.sin(phase * 4 + i * 0.4),
      blink: blink(eyesTime, [780, 1870, 5880, 8320, 12740, 14390, 14650]),
      wink: i === 2 ? blink(t, [3020], 430) : 0,
    });
  });
}

function shuffle([owl], t, lap) {
  const { changes, duration } = SHUFFLE;
  const step = changes.findLastIndex(beat => beat <= t);
  const i = lap * changes.length + step;
  const mix = ramp(t, changes[step], step < 12 ? 126 : 170);
  const bounce = Math.sin(mix * Math.PI);
  const phase = TAU * t / duration;
  owl.render({
    from: wardrobe(i ? i - 1 : 0), to: wardrobe(i), mix,
    x: 0.8 * Math.sin(phase * 2), y: 1.4 * Math.cos(phase * 4) - 1.9 * bounce,
    tilt: 4 * Math.sin(phase * 2) + lerp(Math.sin(i - 1), Math.sin(i), mix) * 5,
    scale: 1 - 0.045 * bounce, squash: 1 - 0.08 * bounce,
    gazeX: track(t, [[0, 0.75], [420, 0.75], [620, -0.95], [4000, -0.95], [4190, 0.9], [6400, 0.9], [6640, 0], [7330, 0], [7578, 0.75]]),
    gazeY: 0.36 * Math.sin(phase * 3),
    blink: Math.max(blink(t, [550, 2140, 4070]), blink(t, [6870], 360)),
  });
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function player(section, Renderer, { id, name, scene, duration, still, count = 1 }) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = id;
  section.append(button);
  const owls = Array.from({ length: count }, (_, i) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 68 68');
    svg.setAttribute('aria-hidden', 'true');
    button.append(svg);
    return new Renderer(svg, section.id + '-' + id + i);
  });
  const pointer = scene === solo ? watchPointer(button) : null;
  let elapsed = reducedMotion.matches ? still : 0;
  let paused;
  let visible = false;
  function setPaused(value) {
    paused = value;
    button.classList.toggle('paused', paused);
    button.setAttribute('aria-label', (paused ? 'Play ' : 'Pause ') + (Renderer === PlushOwl ? '3D ' : '') + name);
    if (!paused) schedule();
  }
  function render(delta) {
    elapsed += delta;
    scene(owls, elapsed % duration, Math.floor(elapsed / duration), delta, pointer);
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio > 0;
    if (visible && !paused) schedule();
  }, { threshold: 0.01 });
  observer.observe(button);
  button.addEventListener('click', () => setPaused(!paused));
  reducedMotion.addEventListener('change', event => setPaused(event.matches));
  setPaused(reducedMotion.matches);
  render(0);
  return delta => {
    if (!paused && visible) render(delta);
    return !paused && visible;
  };
}

let frame = null;
let previous = null;
function schedule() {
  if (frame === null && !document.hidden) frame = requestAnimationFrame(tick);
}
function tick(time) {
  frame = null;
  const delta = previous === null ? 0 : Math.min(80, time - previous);
  previous = time;
  const playing = players.map(advance => advance(delta));
  if (playing.some(Boolean)) schedule();
  else previous = null;
}
const scenes = [
  { id: 'solo', name: 'Owl spin', scene: solo, duration: SOLO.duration, still: 2400 },
  { id: 'team', name: 'Owls turning into tools', scene: team, duration: TEAM.duration, still: 1020, count: 4 },
  { id: 'shuffle', name: 'Owl wardrobe shuffle', scene: shuffle, duration: SHUFFLE.duration, still: 4600 },
];
const players = [Owl, PlushOwl].flatMap((Renderer, i) => {
  const section = document.querySelectorAll('main > section')[i];
  return scenes.map(scene => player(section, Renderer, scene));
});
document.addEventListener('visibilitychange', () => {
  previous = null;
  if (!document.hidden) schedule();
});
