import { Owl, clamp, lerp } from './owl.js?v=4';
import { PlushOwl } from './plush.js?v=4';

/*
 * ANIMATION STORYBOARD — milliseconds before each row's playback rate
 * Solo      0–17000  spaced turns and blinks   8500–9900   squeeze and spring
 *           17500    wind up                   17900–18600 turn to next look
 * Team      2700     change looks left to right, then back at 9600
 * Shuffle   0–3100   quick changes             4100, 6450  look right, blink
 */
const SOLO = {
  duration: 20128, transition: 650, spin: 17900, spinLength: 690,
  // Cue centers coincide with a closed blink, the spring's low point, or the back of the spin.
  changes: [1750, 4190, 6660, 9120, 11450, 13840, 16140, 18245],
  angles: [14, -16, 11, 0, -13, 16, -10, 0],
};
const TEAM = { duration: 16000, morph: 520, stagger: 550, first: 2700, second: 9600 };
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
function look(head, eye, mask, feathered, color) {
  return { head: heads[head].id, eyes: eyes[eye].id, goggles: goggles[mask].id, horns: feathered ? 'feathered' : 'none', color };
}

// Relatively prime cycles let the shuffle visit every allowed combination.
function wardrobe(i, palette = colors) {
  return look(i % 3, (i + Math.floor(i / 3)) % 3, (3 * i + 1) % 5, i % 4 === 1, palette[i % palette.length]);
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
  look(0, 1, 1, false, '#A58AF7'), look(1, 0, 2, false, '#FA70AB'),
  look(0, 2, 3, false, '#1E86FC'), look(2, 1, 4, false, '#15B8A3'),
];
// Move between neighboring hues during the longer, visible color blends.
const soloPalette = [0, 7, 11, 10, 8, 9, 16, 5, 6, 14, 1, 12, 15, 3, 2, 4, 13].map(i => colors[i]);
const shrink = [[0, 1], [8480, 1], [8670, 1.06], [9080, 0.025], [9170, 0.025],
  [9510, 1.1], [9700, 0.965], [9880, 1]];
const plushLooks = [look(0, 0, 1, false, '#2B63DC'), ...soloLooks.slice(1), soloLooks[0]];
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
  const swaps = SOLO.changes.length - 1;
  const cue = Math.max(0, SOLO.changes.findLastIndex(center => t >= center - 800));
  const offset = t - SOLO.changes[cue];
  const from = cue === 0 ? looks[lap % looks.length] : wardrobe(lap * swaps + cue, soloPalette);
  const to = cue === swaps ? looks[(lap + 1) % looks.length] : wardrobe(lap * swaps + cue + 1, soloPalette);
  const mix = ramp(offset, -SOLO.transition / 2, SOLO.transition);

  // Eyes lead the head. Ease into a partial turn, then settle more slowly.
  const angle = SOLO.angles[cue];
  const glance = ramp(offset, -710, 240) - ramp(offset, 160, 570);
  const arc = ramp(offset, -520, 520) - ramp(offset, 0, 730);
  const spin = ramp(t, SOLO.spin, SOLO.spinLength);
  const windup = track(t, [[0, 0], [17500, 0], [17900, -0.36], [18100, 0],
    [18590, 0.29], [18840, -0.12], [19150, 0]]);
  const breath = Math.sin(TAU * t * 6 / SOLO.duration);
  const turn = Math.sin(TAU * t * 3 / SOLO.duration);
  const tilt = track(t, [[0, 0], [8500, 0], [9150, -7], [9650, 3], [10400, 0],
    [17400, 0], [17900, -6], [18590, 5], [20128, 0]]);
  pointer.strength = lerp(pointer.strength, Number(pointer.active), 1 - Math.exp(-delta / 110));
  owl.render({
    from, to, mix, blendFeatures: true, maskInset: Math.abs(angle) * arc * 0.005,
    y: 0.8 * breath + 1.1 * arc,
    x: 0.75 * turn, tilt: tilt + 1.5 * turn + angle * arc * 0.27,
    squash: 1 + 0.008 * breath - 0.012 * arc,
    scale: track(t, shrink),
    yaw: TAU * spin + windup + angle * arc * Math.PI / 180,
    gazeX: lerp(0.26 * turn + angle * glance / 28, pointer.x, pointer.strength),
    gazeY: lerp(0.2 * turn + 0.22 * arc, pointer.y, pointer.strength),
    blink: Math.max(blink(t, SOLO.changes, 160), blink(t, [10090, 19200], 205)),
  });
}

const crewColors = ['#A68AF6', '#F66CA5', '#02AFF4', '#F6BD05'];
const teamGaze = [[0, 0.7], [975, 0.7], [1130, -0.9], [2740, -0.9], [2890, 0.9],
  [5500, 0.9], [5890, -0.8], [6910, -0.8], [7060, 0.85], [8690, 0.85], [9010, -0.7],
  [12000, -0.7], [12990, -0.7], [13200, 0.95], [14100, 0.95], [14300, -0.65], [15500, -0.65], [15700, 0.7]];

function team(owls, t, lap) {
  owls.forEach((owl, i) => {
    const face = n => look((i + n) % 3, (i * 2 + n + 1) % 3, 1 + (i + n) % 4, (i + n) % 4 === 2, crewColors[i]);
    const returning = t >= TEAM.second;
    const start = returning ? TEAM.second + (owls.length - 1 - i) * TEAM.stagger : TEAM.first + i * TEAM.stagger;
    const index = lap * 2 + Number(returning);
    const mix = ramp(t, start, TEAM.morph);
    const kick = Math.sin(mix * Math.PI);
    const phase = TAU * t / TEAM.duration;
    const sway = Math.sin(phase * 5 + i * 1.8);
    const eyesTime = t - i * 53;
    const gazeX = track(eyesTime, teamGaze);
    owl.render({
      from: face(index), to: face(index + 1), mix,
      x: 1.3 * sway, y: 1.45 * Math.sin(phase * 7 + i) - 2.5 * kick,
      tilt: 6 * sway + 5 * gazeX + (i % 2 ? -5 : 5) * kick,
      squash: 1 - 0.07 * kick + 0.014 * sway, scale: 1 - 0.05 * kick,
      gazeX, gazeY: 0.48 * Math.sin(phase * 4 + i * 0.4),
      blink: Math.max(blink(eyesTime, [780, 1870, 5880, 8320, 12740, 14390, 14650]), blink(t, [start + TEAM.morph / 2])),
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
function player(section, Renderer, { id, name, scene, duration, rate, still, count = 1 }) {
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
    elapsed += delta * rate;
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
  { id: 'solo', name: 'Owl spin', scene: solo, duration: SOLO.duration, rate: 0.65, still: 0 },
  { id: 'team', name: 'Four Owls', scene: team, duration: TEAM.duration, rate: 0.65, still: 1020, count: 4 },
  { id: 'shuffle', name: 'Owl wardrobe shuffle', scene: shuffle, duration: SHUFFLE.duration, rate: 0.5, still: 4600 },
];
const players = [Owl, PlushOwl].flatMap((Renderer, i) => {
  const section = document.querySelectorAll('main > section')[i];
  return scenes.map(scene => player(section, Renderer, scene));
});
document.addEventListener('visibilitychange', () => {
  previous = null;
  if (!document.hidden) schedule();
});
