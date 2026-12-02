// "Paper" demo devices: crisp and printed-looking. Square corners, outlined cards with a full-width accent band,
// uppercase Bebas Neue headings with a short square rule, a faint dot-grid backdrop, crisp-cornered people.
// Same API as every brand (see src/lib/devices.js).

import { gsap, el, group, text, theme, glowFilter, textWidth, person, bustSquare, walkCycle, W, H } from '../../brand-api.js';

const GRID = 40; // backdrop dot spacing, px

export default {
  defs(svg) {
    const d = el('defs', {}, svg);
    glowFilter(d, 'glow', theme.glow.blur);
    glowFilter(d, 'glow-soft', 4);
    return d;
  },

  /** Outlined panel with square corners; `accent` adds a full-width band along the top. Returns { g, body, edge }. */
  card(parent, { w = 420, h = 260, accent = null } = {}) {
    const g = group(parent);
    const body = el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: theme.radius, fill: theme.bgSoft, stroke: theme.inkFaint, 'stroke-opacity': 0.45, 'stroke-width': 1.5 }, g);
    const edge = accent ? el('rect', { x: -w / 2, y: -h / 2, width: w, height: 6, fill: accent }, g) : null;
    return { g, body, edge };
  },

  /** Square-ended accent bar. Origin at centre. Draw in with scaleX from 0. */
  rule(parent, { w = 160, color = theme.accent, h = 6 } = {}) {
    return el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, fill: color }, parent);
  },

  /** Uppercase, tracked Bebas Neue heading with a short square rule under it. Origin at the text baseline centre. */
  title(parent, str, { size = 76, color = theme.ink, underline = true, maxChars = 0 } = {}) {
    const g = group(parent);
    const t = text(g, theme.headingCase === 'upper' ? str.toUpperCase() : str, {
      size, fill: color, 'font-family': theme.fontHeading, 'letter-spacing': (theme.headingTracking * size) / 40, maxChars,
    });
    let line = null;
    if (underline) {
      const lines = maxChars ? Math.ceil(str.length / maxChars) : 1;
      const w = Math.max(56, Math.min(textWidth(str, size) * 0.18, 120));
      line = el('rect', { x: -w / 2, y: size * 0.3 + (lines - 1) * size * 1.25, width: w, height: 6, fill: theme.accent }, g);
    }
    return { g, text: t, line };
  },

  /** Small label. */
  label(parent, str, { size = 28, color = theme.inkSoft, anchor = 'middle', x = 0, y = 0, weight = 500 } = {}) {
    return text(parent, str, { x, y, size, anchor, fill: color, 'font-family': theme.fontLabel, 'font-weight': weight, 'letter-spacing': 0.5 });
  },

  /** A dot (a node on a map or timeline). Origin at centre. */
  node(parent, { r = 14, color = theme.accent } = {}) {
    return el('circle', { r, fill: color }, parent);
  },

  /** A faint dot grid over the whole frame, like squared paper. Drawn first in a scene. Returns the path. */
  backdrop(parent) {
    let d = '';
    for (let y = GRID; y < H; y += GRID) for (let x = GRID; x < W; x += GRID) d += `M${x - 1.5} ${y - 1.5}h3v3h-3z`;
    const p = el('path', { d, fill: theme.inkFaint, opacity: 0.22 }, null);
    parent.prepend(p);
    return p;
  },

  /** A titled window whose lines reveal one after another. Returns { g, reveal(tl, at, { perLine }) }. */
  terminal(parent, { w = 900, h = 440, title = '', lines = [], size = 32 } = {}) {
    const g = group(parent);
    el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: theme.radius, fill: theme.bgDeep, stroke: theme.inkFaint, 'stroke-width': 1.5 }, g);
    el('rect', { x: -w / 2, y: -h / 2, width: w, height: 52, fill: theme.ink }, g);
    text(g, title.toUpperCase(), { x: -w / 2 + 28, y: -h / 2 + 35, size: 22, anchor: 'start', fill: theme.bg, 'font-family': theme.fontLabel, 'font-weight': 600, 'letter-spacing': 2 });
    const nodes = lines.map((ln, i) => {
      const t = text(g, ln, { x: -w / 2 + 36, y: -h / 2 + 116 + i * size * 1.5, size, anchor: 'start', fill: i === 0 ? theme.inkSoft : theme.ink, 'font-family': theme.fontLabel });
      gsap.set(t, { opacity: 0 });
      return t;
    });
    return {
      g,
      reveal(tl, at, { perLine = 0.5 } = {}) {
        nodes.forEach((t, i) => tl.to(t, { opacity: 1, duration: 0.3 }, at + i * perLine));
      },
    };
  },

  /** Lower-third name card: an outlined panel with a full-width accent band, the name in the heading face. Origin at the left edge, vertical centre. Returns { g, panel }. */
  nameCard(parent, { name, role = '', size = 48 } = {}) {
    const rs = Math.round(size * 0.6);
    const pad = Math.round(size * 0.55);
    const shown = theme.headingCase === 'upper' ? name.toUpperCase() : name;
    const w = Math.max(textWidth(shown, size) * 0.8, role ? textWidth(role, rs) : 0) + pad * 2 + size * 0.5;
    const h = pad * 2 + size + (role ? rs * 1.3 : 0);
    const g = group(parent);
    const panel = el('rect', { x: 0, y: -h / 2, width: w, height: h, rx: theme.radius, fill: theme.bgSoft, stroke: theme.inkFaint, 'stroke-opacity': 0.45, 'stroke-width': 1.5 }, g);
    el('rect', { x: 0, y: -h / 2, width: w, height: 6, fill: theme.accent }, g);
    text(g, shown, { x: pad, y: -h / 2 + pad + size * 0.85, size, anchor: 'start', fill: theme.ink, 'font-family': theme.fontHeading, 'letter-spacing': (theme.headingTracking * size) / 40 });
    if (role) text(g, role, { x: pad, y: -h / 2 + pad + size + rs, size: rs, anchor: 'start', fill: theme.inkSoft, 'font-family': theme.fontLabel, 'font-weight': 500, 'letter-spacing': 0.5 });
    return { g, panel };
  },

  /** People with crisp, small corners. Origin at the feet. Returns { g, frames }. */
  person(parent, opts = {}) {
    return person(parent, { ...opts, r: theme.radius });
  },

  bust(parent, opts = {}) {
    return bustSquare(parent, { ...opts, r: theme.radius });
  },

  /** Walk with a smooth glide and a swap between two leg poses. */
  walk(tl, p, opts) {
    walkCycle(tl, p, { ...opts, stepped: false, interval: 0.3 });
  },

  /** Brand graphic devices drawn from image files. None here. */
  gradientDevice() {
    return null;
  },
};
