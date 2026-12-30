const artwork = window.OwlStudioArtwork;
const NS = 'http://www.w3.org/2000/svg';
const MID = 34;
const RADIUS = 31.17;

export const clamp = n => Math.min(1, Math.max(0, n));
export const lerp = (a, b, t) => a + (b - a) * t;

export function mixColor(a, b, t) {
  if (t === 0 || a === b) return a;
  if (t === 1) return b;
  const channels = [1, 3, 5].map(i => {
    const source = parseInt(a.slice(i, i + 2), 16);
    const target = parseInt(b.slice(i, i + 2), 16);
    return Math.round(lerp(source, target, t)).toString(16).padStart(2, '0');
  });
  return '#' + channels.join('');
}

function transform(node, x, y, angle = 0, sx = 1, sy = sx, cx = MID, cy = MID) {
  node.setAttribute('transform',
    'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + sx + ' ' + sy + ') translate(' + -cx + ' ' + -cy + ')');
}

// Give every Studio head the same number of points, going clockwise
// from the top center. This keeps the outline continuous between unlike shapes.
const contours = new Map();
function contour(markup) {
  if (contours.has(markup)) return contours.get(markup);
  const svg = document.createElementNS(NS, 'svg');
  svg.style.cssText = 'position:absolute;visibility:hidden;width:68px;height:68px';
  svg.innerHTML = markup;
  document.body.append(svg);
  const path = svg.firstElementChild;
  const length = path.getTotalLength();
  const points = Array.from({ length: 160 }, (_, i) => path.getPointAtLength(i * length / 160));
  svg.remove();
  // SVG assets can trace the same shape in either direction. Opposite
  // windings would fold the surface in half midway through a morph.
  const area = points.reduce((sum, p, i) => {
    const next = points[(i + 1) % points.length];
    return sum + p.x * next.y - p.y * next.x;
  }, 0);
  if (area < 0) points.reverse();
  const cost = point => Math.abs(point.x - MID) + point.y * 0.18;
  const start = points.reduce((best, p, i) => cost(p) < cost(points[best]) ? i : best, 0);
  const result = points.slice(start).concat(points.slice(0, start));
  contours.set(markup, result);
  return result;
}

function outline(points) {
  return 'M' + points.map(p => p.x.toFixed(2) + ' ' + p.y.toFixed(2)).join('L') + 'Z';
}

const shapes = new Map();
function shape(look, heads) {
  const key = heads?.[look.head] || look.head;
  if (!shapes.has(key)) {
    const markup = heads?.[look.head] || artwork.getLayers(look).head;
    const points = contour(markup);
    shapes.set(key, { points, d: outline(points) });
  }
  return shapes.get(key);
}

function blendPoints(a, b, t) {
  return a.map((p, i) => ({
    x: lerp(p.x, b[i].x, t),
    y: lerp(p.y, b[i].y, t),
  }));
}

function morph(a, b, t) {
  if (a === b || t === 1) return b.d;
  if (t === 0) return a.d;
  return outline(blendPoints(a.points, b.points, t));
}

// Project a point around the head. The far eye slips behind the silhouette
// before the near eye, and neither feature is visible from the back.
function project(x, yaw) {
  const angle = Math.asin((x - MID) / RADIUS);
  const rotated = angle + yaw;
  const visible = Math.min(Math.PI / 2, Math.max(-Math.PI / 2, rotated));
  return { x: MID + Math.sin(visible) * RADIUS, width: Math.cos(visible) / Math.cos(angle) };
}

function eyeCenter(eye) {
  return eye.hasAttribute('cx') ? +eye.getAttribute('cx') : eye.transform.baseVal.getItem(0).matrix.e;
}

export class Owl {
  constructor(svg, id) {
    this.profiles = new Map();
    const headId = 'head-' + id;
    const clipId = 'clip-' + id;
    svg.innerHTML = `
      <defs><clipPath id="${clipId}"><use href="#${headId}"/></clipPath></defs>
      <g class="pose">
        <path id="${headId}"/>
        <g clip-path="url(#${clipId})">
          <g class="features">
            <path class="mask"/>
            <g class="beak"></g>
            <g class="eyes"></g>
          </g>
        </g>
        <g class="hat"></g>
      </g>`;
    this.body = svg.querySelector('.pose');
    this.head = svg.querySelector('#' + headId);
    for (const name of ['features', 'mask', 'beak', 'eyes', 'hat']) {
      this[name] = svg.querySelector('.' + name);
    }
  }

  layers(look) {
    return artwork.getLayers(look);
  }

  paint(color) {
    this.head.setAttribute('fill', color);
    this.mask.setAttribute('fill', mixColor(color, '#ffffff', 0.46));
  }

  // The Studio sets the beak at a different height for each head and mask.
  // Cache their geometry so the solo transition can track those landmarks.
  profile(look) {
    const key = [look.head, look.goggles, look.eyes].join('-');
    if (!this.profiles.has(key)) {
      const layers = this.layers(look);
      const beak = layers.beak.startsWith('<path') ? contour(layers.beak) : [];
      const eyes = document.createElementNS(NS, 'g');
      eyes.innerHTML = layers.eyes;
      this.profiles.set(key, {
        points: layers.face ? contour(layers.face) : [],
        scale: layers.maskScale ?? 1,
        eyeSpacing: Math.abs(eyeCenter(eyes.firstElementChild) - MID),
        beakY: beak.length ? Math.min(...beak.map(p => p.y)) : 0,
      });
    }
    return this.profiles.get(key);
  }

  setFace(look) {
    if (this.look && this.look.head === look.head && this.look.eyes === look.eyes &&
        this.look.goggles === look.goggles && this.look.horns === look.horns) return;
    this.look = look;
    const layers = this.layers(look);
    this.hat.innerHTML = layers.horns;
    this.beak.innerHTML = layers.beak;
    this.maskPoints = layers.face ? contour(layers.face) : [];
    this.maskScale = layers.maskScale ?? 1;
    this.maskPath = this.maskPoints.length ? outline(this.maskPoints) : '';
    this.eyes.innerHTML = layers.eyes;
    this.pair = Array.from(this.eyes.children).map(eye => {
      const x = eyeCenter(eye);
      const wrapper = document.createElementNS(NS, 'g');
      this.eyes.append(wrapper);
      wrapper.append(eye);
      return { x, wrapper, pupil: eye.querySelector('ellipse:last-child, .pupil') };
    });
  }

  drawFace(look, { gazeX, gazeY, blink, wink = 0, yaw = 0, maskInset = 0 }, transition) {
    this.setFace(look);
    let points = this.maskPoints;
    let maskScale = this.maskScale;
    let eyeSpacing;
    let beakShift = 0;
    let featherOpacity = 1;
    let opacity = 1;
    if (transition) {
      const { from, to, mix } = transition;
      const a = this.profile(from);
      const b = this.profile(to);
      if (a.points.length && b.points.length) {
        points = blendPoints(a.points, b.points, mix);
      } else {
        points = a.points.length ? a.points : b.points;
        opacity = a.points.length ? 1 - mix : mix;
      }
      maskScale = lerp(a.scale, b.scale, mix);
      eyeSpacing = lerp(a.eyeSpacing, b.eyeSpacing, mix);
      beakShift = lerp(a.beakY, b.beakY, mix) - (mix < .5 ? a : b).beakY;
      if (from.horns !== to.horns) featherOpacity = Math.abs(2 * mix - 1);
    }
    const angle = yaw % (2 * Math.PI) ? Math.atan2(0.68 * Math.sin(yaw), Math.cos(yaw)) : 0;
    const center = project(MID, angle);
    const front = clamp(1 - (Math.abs(angle) - 1.65) / 1.05);
    this.features.setAttribute('opacity', front);
    this.mask.setAttribute('opacity', opacity);
    const mask = angle && points.length
      ? outline(points.map(p => ({ x: project(p.x, angle).x, y: p.y })))
      : points === this.maskPoints ? this.maskPath : outline(points);
    if (mask !== this.lastMask) {
      this.mask.setAttribute('d', mask);
      this.lastMask = mask;
    }
    transform(this.mask, MID + gazeX * 1.4, MID + gazeY * 1.2, 0, maskScale * (1 - maskInset));
    transform(this.beak, center.x + gazeX * 2.6, MID + gazeY * 2.2 + beakShift, 0, center.width, 1);

    for (const { x, wrapper, pupil } of this.pair) {
      const anchor = eyeSpacing === undefined ? x : MID + Math.sign(x - MID) * eyeSpacing;
      const eye = project(anchor, angle);
      const open = 1 - 0.94 * Math.max(blink, x > MID ? wink : 0);
      const travel = pupil ? 2 : 3.3;
      transform(wrapper, eye.x + gazeX * travel, MID + gazeY * travel, 0, eye.width, open, x, MID);
      if (pupil) {
        const distance = this.pupilTravel ?? 3.6;
        pupil.setAttribute('transform', 'translate(' + gazeX * distance + ' ' + gazeY * distance + ')');
      }
    }
    // Grow plumes from the brow line so the tips remain attached as the head turns.
    const growth = 1 - (1 - featherOpacity) ** 2;
    this.hat.setAttribute('opacity', growth * clamp(center.width * 2));
    transform(this.hat, center.x + gazeX, 22 + gazeY, 0, center.width * growth, growth, MID, 22);
  }

  render({ from, to = from, mix = 1, blendFeatures = false, ...pose }) {
    const { x = 0, y, tilt, scale = 1, squash = 1, yaw = 0 } = pose;
    const depth = Math.hypot(Math.cos(yaw), 0.68 * Math.sin(yaw));
    transform(this.body, MID + x, MID + y, tilt, scale * depth / squash, scale * squash);
    const color = mixColor(from.color, to.color, mix);
    const transition = blendFeatures && mix > 0 && mix < 1 ? { from, to, mix } : null;
    const path = morph(shape(from, this.heads), shape(to, this.heads), mix);
    if (path !== this.lastHead) {
      this.head.setAttribute('d', path);
      this.lastHead = path;
    }
    const face = mix < 0.5 ? from : to;
    if (transition || this.blending || color !== this.lastColor || this.surface !== face.head) {
      this.paint(color, face, transition);
      this.blending = Boolean(transition);
      this.lastColor = color;
      this.surface = face.head;
    }
    this.drawFace(face, pose, transition);
  }
}
