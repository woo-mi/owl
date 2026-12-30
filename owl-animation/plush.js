import { Owl, lerp, mixColor } from './owl.js?v=4';

// Onboarding's Soft Owl textures are authored on a 68-unit stage. Use the
// blank heads so the mask, beak, and both eyes can turn and blink separately.
const assets = new URL('../new-onboarding/assets/', import.meta.url);
const source = name => new URL(name + '.png', assets).href;
const blue = source('owl-soft-blue');
const fur = head => source('owl-soft-' + head + '-blank-blue');
const furColor = color => color === '#2B63DC' ? '#414DEA' : color;
const patchLight = color => color === '#2B63DC' ? 0.66 : 0.55;
const plumes = head => source('owl-soft-' + head + '-feathered-blue');
const details = new Image();
details.src = blue;

// Contours follow the fur edges of the three source images. They share the
// same morph sampler and feature projection as the flat Owls.
const heads = {
  round: '<ellipse cx="34" cy="34" rx="31.55" ry="30.5"/>',
  rounded: '<rect x="3.6" y="4.7" width="60.8" height="59.3" rx="17"/>',
  arch: '<path d="M34 3.8 C16 3.8 4 20 4 38 V58 Q4 62.5 8 62.5 H60 Q64 62.5 64 58 V38 C64 20 52 3.8 34 3.8Z"/>',
};

// Reuse the blue-fur tint calculation from onboarding. Neutral fibers keep
// their original highlights and shadows across the full animation palette.
function tint(color) {
  const rgb = [1, 3, 5].map(i => {
    const a = (parseInt(color.slice(i, i + 2), 16) - 14) / 235;
    return [1 - a, 0, a, 0, 0];
  });
  return [...rgb.flat(), 0, 0, 0, 1, 0].join(' ');
}

function materials(id) {
  return `
    <filter id="${id}-tint" color-interpolation-filters="sRGB">
      <feColorMatrix type="matrix"/>
    </filter>
    <filter id="${id}-dark" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
      <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 -5 0 2" result="dark"/>
      <feComposite in="dark" in2="SourceGraphic" operator="in"/>
    </filter>
    <filter id="${id}-lift" color-interpolation-filters="sRGB" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx=".12" dy=".46" stdDeviation=".45" flood-color="#171932" flood-opacity=".34"/>
    </filter>
    <radialGradient id="${id}-eye" cx=".3" cy=".23" r=".8">
      <stop stop-color="#fff"/><stop offset=".72" stop-color="#e2e6eb"/><stop offset="1" stop-color="#99a4b0"/>
    </radialGradient>
    <radialGradient id="${id}-rim" cx=".43" cy=".34" r=".68">
      <stop stop-color="white" stop-opacity=".12"/><stop offset=".58" stop-color="white" stop-opacity="0"/>
      <stop offset=".96" stop-color="#141037" stop-opacity=".18"/><stop offset="1" stop-color="#141037" stop-opacity=".08"/>
    </radialGradient>
    <g id="${id}-fur">
      <rect width="68" height="68" class="base"/>
      <image class="texture" width="68" height="68" transform="translate(-.68 -.68) scale(1.02)" filter="url(#${id}-tint)"/>
      <rect width="68" height="68" fill="url(#${id}-rim)"/>
    </g>
    <pattern id="${id}-body" patternUnits="userSpaceOnUse" width="68" height="68">
      <use href="#${id}-fur"/>
    </pattern>
    <pattern id="${id}-mask" patternUnits="userSpaceOnUse" width="68" height="68">
      <use href="#${id}-fur"/>
      <rect width="68" height="68" fill="#fff" class="pale" opacity=".55"/>
    </pattern>
    <pattern id="${id}-felt" width="1" height="1" viewBox="325 535 110 115" preserveAspectRatio="none">
      <image href="${blue}" width="1254" height="1254"/>
    </pattern>
    <clipPath id="${id}-brows"><rect width="68" height="27"/></clipPath>`;
}

function crop(id, viewBox, x, y, width, height) {
  return `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${viewBox}" overflow="hidden">
    <image href="${blue}" width="1254" height="1254" filter="url(#${id}-dark)"/>
  </svg>`;
}

function eyes(id, ring) {
  const size = ring ? 5.6 : 10.4;
  const pupil = crop(id, '290 500 192 198', -size / 2, -size * .515, size, size * 1.03);
  const eye = ring ? `<circle r="5.3" fill="url(#${id}-eye)"/><g class="pupil">${pupil}</g>` : pupil;
  return [20.75, 47.1].map(x => `<g transform="translate(${x} 32.55)">${eye}</g>`).join('');
}

export class PlushOwl extends Owl {
  constructor(svg, id) {
    super(svg, id);
    this.heads = heads;
    this.pupilTravel = 2.2;
    this.id = id;
    svg.dataset.owlMaterial = 'plush';
    const defs = svg.querySelector('defs');
    defs.insertAdjacentHTML('beforeend', materials(id));
    this.texture = defs.querySelector('.texture');
    this.tint = defs.querySelector('feColorMatrix');
    this.base = defs.querySelector('.base');
    this.pale = defs.querySelector('.pale');
    this.head.setAttribute('fill', 'url(#' + id + '-body)');
    this.mask.setAttribute('fill', 'url(#' + id + '-mask)');
    for (const part of [this.mask, this.eyes, this.beak]) {
      part.setAttribute('filter', 'url(#' + id + '-lift)');
    }
    // Keep a complete face visible even on a cold connection. Replace the
    // temporary vector features once the shared eye and beak texture arrives.
    if (!details.complete) details.addEventListener('load', () => {
      this.profiles.clear();
      const look = this.look;
      if (look) {
        this.look = null;
        this.setFace(look);
      }
    }, { once: true });
  }

  paint(color, { head }, transition) {
    const { from, to, mix } = transition || {};
    const swatch = transition ? mixColor(furColor(from.color), furColor(to.color), mix) : furColor(color);
    this.base.setAttribute('fill', swatch);
    this.tint.setAttribute('values', tint(swatch));
    this.pale.setAttribute('opacity', transition
      ? lerp(patchLight(from.color), patchLight(to.color), mix) : patchLight(color));
    const texture = fur(from?.head ?? head);
    if (this.texture.getAttribute('href') !== texture) this.texture.setAttribute('href', texture);
    if (transition && from.head !== to.head) {
      if (!this.nextTexture) {
        this.nextTexture = this.texture.cloneNode(false);
        this.texture.after(this.nextTexture);
      }
      const next = fur(to.head);
      if (this.nextTexture.getAttribute('href') !== next) this.nextTexture.setAttribute('href', next);
      this.nextTexture.setAttribute('opacity', mix);
    } else if (this.nextTexture) {
      this.nextTexture.setAttribute('opacity', 0);
    }
  }

  layers(look) {
    const id = this.id;
    const layers = super.layers(look);
    // Match the shorter heart-shaped patch of the complete onboarding Owl.
    layers.maskScale = look.goggles === 'classic' ? 1 : 0.93;
    if (look.goggles === 'classic') {
      layers.face = '<path d="M34 20 C50 12 61 20 61 34 C61 47 49 57.5 34 57.5 C19 57.5 7 47 7 34 C7 20 18 12 34 20Z"/>';
    }
    if (details.naturalWidth) {
      layers.eyes = look.eyes === 'squared'
        ? layers.eyes.replaceAll('#191C1F', 'url(#' + id + '-felt)')
        : eyes(id, look.eyes === 'ring');
      layers.beak = crop(id, '560 742 122 197', 30.4, 40.2, 6.6, 10.7);
    }
    if (look.horns === 'feathered') {
      layers.horns = `<g clip-path="url(#${id}-brows)">
        <image href="${plumes(look.head)}" width="68" height="68" filter="url(#${id}-dark)"/>
      </g>`;
    }
    return layers;
  }
}
