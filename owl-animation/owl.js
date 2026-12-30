const artwork = window.OwlStudioArtwork;
const NS = 'http://www.w3.org/2000/svg';
const MID = 34;
const RADIUS = 31.17;

export const clamp = n => Math.min(1, Math.max(0, n));
export const lerp = (a, b, t) => a + (b - a) * t;

function mixColor(a, b, t) {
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

function morph(a, b, t) {
  if (a === b || t === 1) return b.d;
  if (t === 0) return a.d;
  return outline(a.points.map((p, i) => ({
    x: lerp(p.x, b.points[i].x, t),
    y: lerp(p.y, b.points[i].y, t),
  })));
}

// Project a point around the head. The far eye slips behind the silhouette
// before the near eye, and neither feature is visible from the back.
function project(x, yaw) {
  const angle = Math.asin((x - MID) / RADIUS);
  const rotated = angle + yaw;
  const visible = Math.min(Math.PI / 2, Math.max(-Math.PI / 2, rotated));
  return { x: MID + Math.sin(visible) * RADIUS, width: Math.cos(visible) / Math.cos(angle) };
}

export class Owl {
  constructor(svg, id) {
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

  setFace(look) {
    if (this.look && this.look.head === look.head && this.look.eyes === look.eyes &&
        this.look.goggles === look.goggles && this.look.horns === look.horns) return;
    this.look = look;
    const layers = this.layers(look);
    this.hat.innerHTML = layers.horns;
    this.beak.innerHTML = layers.beak;
    this.maskPoints = layers.face ? contour(layers.face) : [];
    this.maskPath = this.maskPoints.length ? outline(this.maskPoints) : '';
    this.eyes.innerHTML = layers.eyes;
    this.pair = Array.from(this.eyes.children).map(eye => {
      const x = eye.hasAttribute('cx') ? +eye.getAttribute('cx') : eye.transform.baseVal.getItem(0).matrix.e;
      const wrapper = document.createElementNS(NS, 'g');
      this.eyes.append(wrapper);
      wrapper.append(eye);
      return { x, wrapper, pupil: eye.querySelector('ellipse:last-child, .pupil') };
    });
  }

  drawFace(look, { gazeX, gazeY, blink, wink = 0, yaw = 0 }) {
    this.setFace(look);
    const angle = yaw % (2 * Math.PI) ? Math.atan2(0.68 * Math.sin(yaw), Math.cos(yaw)) : 0;
    const center = project(MID, angle);
    const front = clamp(1 - (Math.abs(angle) - 1.65) / 1.05);
    this.features.setAttribute('opacity', front);
    const mask = angle && this.maskPoints.length
      ? outline(this.maskPoints.map(p => ({ x: project(p.x, angle).x, y: p.y })))
      : this.maskPath;
    if (mask !== this.lastMask) {
      this.mask.setAttribute('d', mask);
      this.lastMask = mask;
    }
    transform(this.mask, MID + gazeX * 1.4, MID + gazeY * 1.2, 0, this.maskScale ?? 1);
    transform(this.beak, center.x + gazeX * 2.6, MID + gazeY * 2.2, 0, center.width, 1);

    for (const { x, wrapper, pupil } of this.pair) {
      const eye = project(x, angle);
      const open = 1 - 0.94 * Math.max(blink, x > MID ? wink : 0);
      const travel = pupil ? 2 : 3.3;
      transform(wrapper, eye.x + gazeX * travel, MID + gazeY * travel, 0, eye.width, open, x, MID);
      if (pupil) {
        const distance = this.pupilTravel ?? 3.6;
        pupil.setAttribute('transform', 'translate(' + gazeX * distance + ' ' + gazeY * distance + ')');
      }
    }
    this.hat.setAttribute('opacity', clamp(center.width * 2));
    transform(this.hat, center.x + gazeX, 12 + gazeY, 0, center.width, 1, MID, 12);
  }

  render({ from, to = from, mix = 1, ...pose }) {
    const { x = 0, y, tilt, scale = 1, squash = 1, yaw = 0 } = pose;
    const depth = Math.hypot(Math.cos(yaw), 0.68 * Math.sin(yaw));
    transform(this.body, MID + x, MID + y, tilt, scale * depth / squash, scale * squash);
    const color = mix === 1 || from.color === to.color ? to.color : mixColor(from.color, to.color, mix);
    const path = morph(shape(from, this.heads), shape(to, this.heads), mix);
    if (path !== this.lastHead) {
      this.head.setAttribute('d', path);
      this.lastHead = path;
    }
    const face = mix < 0.5 ? from : to;
    if (color !== this.lastColor || this.surface !== face.head) {
      this.paint(color, face);
      this.lastColor = color;
      this.surface = face.head;
    }
    this.drawFace(face, pose);
  }
}
