// Demo devices: flat and quiet, no glow. The full device API that every brand provides (see src/lib/devices.js),
// so this file is also the starting point for writing a new brand.

import { gsap, el, group, text, theme, glowFilter, textWidth, person, bust, walkCycle } from '../../brand-api.js';

export default {
  /** Filters every stage gets: #glow and #glow-soft (used only where theme.glow.on). */
  defs(svg) {
    const d = el('defs', {}, svg);
    glowFilter(d, 'glow', theme.glow.blur);
    glowFilter(d, 'glow-soft', 4);
    return d;
  },

  /** Rounded panel on bgSoft. Origin at centre. Returns { g, body, edge }. */
  card(parent, { w = 420, h = 260, accent = null } = {}) {
    const g = group(parent);
    const body = el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: theme.radius, fill: theme.bgSoft }, g);
    const edge = accent ? el('rect', { x: -w / 2 + theme.radius, y: -h / 2, width: w - theme.radius * 2, height: 5, rx: 2.5, fill: accent }, g) : null;
    return { g, body, edge };
  },

  /** Accent underline / divider. Origin at centre. Draw in with scaleX from 0. */
  rule(parent, { w = 160, color = theme.accent, h = 6 } = {}) {
    return el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: h / 2, fill: color }, parent);
  },

  /** Heading with an accent underline. Origin at the text baseline centre. Returns { g, text, line }. */
  title(parent, str, { size = 64, color = theme.ink, underline = true, maxChars = 0 } = {}) {
    const g = group(parent);
    const t = text(g, theme.headingCase === 'upper' ? str.toUpperCase() : str, { size, fill: color, 'font-family': theme.fontHeading, 'font-weight': 700, maxChars });
    let line = null;
    if (underline) {
      const lines = maxChars ? Math.ceil(str.length / maxChars) : 1;
      const w = Math.min(textWidth(str, size), maxChars ? textWidth('x'.repeat(maxChars), size) : 1e9) * 0.5;
      line = el('rect', { x: -w / 2, y: size * 0.4 + (lines - 1) * size * 1.25, width: w, height: 6, rx: 3, fill: theme.accent }, g);
    }
    return { g, text: t, line };
  },

  /** Small label. */
  label(parent, str, { size = 28, color = theme.inkSoft, anchor = 'middle', x = 0, y = 0, weight = 500 } = {}) {
    return text(parent, str, { x, y, size, anchor, fill: color, 'font-family': theme.fontLabel, 'font-weight': weight });
  },

  /** A plain dot (a node on a map or timeline). Origin at centre. */
  node(parent, { r = 14, color = theme.accent } = {}) {
    return el('circle', { r, fill: color }, parent);
  },

  /** Full-frame decoration behind a scene, or null. */
  backdrop() {
    return null;
  },

  /** A titled window whose lines reveal one after another. Returns { g, reveal(tl, at, { perLine }) }. */
  terminal(parent, { w = 900, h = 440, title = '', lines = [], size = 32 } = {}) {
    const g = group(parent);
    el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: theme.radius, fill: theme.bgDeep, stroke: theme.inkFaint, 'stroke-width': 2 }, g);
    el('rect', { x: -w / 2, y: -h / 2, width: w, height: 56, rx: theme.radius, fill: theme.bgSoft }, g);
    el('rect', { x: -w / 2, y: -h / 2 + 30, width: w, height: 26, fill: theme.bgSoft }, g);
    text(g, title, { x: -w / 2 + 28, y: -h / 2 + 38, size: 24, anchor: 'start', fill: theme.inkSoft, 'font-family': theme.fontLabel, 'font-weight': 500 });
    const nodes = lines.map((ln, i) => {
      const t = text(g, ln, { x: -w / 2 + 36, y: -h / 2 + 120 + i * size * 1.5, size, anchor: 'start', fill: i === 0 ? theme.inkSoft : theme.ink, 'font-family': theme.fontLabel });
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

  /** Lower-third name card: a panel with an accent edge, the name above the role. Origin at the left edge, vertical centre. Returns { g, panel }. */
  nameCard(parent, { name, role = '', size = 44 } = {}) {
    const rs = Math.round(size * 0.68);
    const pad = Math.round(size * 0.6);
    const w = Math.max(textWidth(name, size), role ? textWidth(role, rs) : 0) + pad * 2 + size * 0.5;
    const h = pad * 2 + size + (role ? rs * 1.3 : 0);
    const g = group(parent);
    const panel = el('rect', { x: 0, y: -h / 2, width: w, height: h, rx: theme.radius, fill: theme.bgSoft }, g);
    el('rect', { x: theme.radius, y: -h / 2, width: w - theme.radius * 2, height: 5, rx: 2.5, fill: theme.accent }, g);
    text(g, name, { x: pad, y: -h / 2 + pad + size * 0.8, size, anchor: 'start', fill: theme.ink, 'font-family': theme.fontHeading, 'font-weight': 700 });
    if (role) text(g, role, { x: pad, y: -h / 2 + pad + size + rs, size: rs, anchor: 'start', fill: theme.inkSoft, 'font-family': theme.fontLabel, 'font-weight': 500 });
    return { g, panel };
  },

  // Optional, not drawn here: transition(layer, tl, { at, change, role, from, to }), the brand's own scene change (see
  // src/lib/devices.js). Without it the stage sweeps the new colour in on a diagonal.

  /** A round person. Origin at the feet. Returns { g, frames }. */
  person(parent, opts = {}) {
    return person(parent, { ...opts, r: 16 });
  },

  bust(parent, opts = {}) {
    return bust(parent, opts);
  },

  /** Walk with a smooth glide and a swap between two leg poses. */
  walk(tl, p, opts) {
    walkCycle(tl, p, { ...opts, stepped: false, interval: 0.3 });
  },

  /** Brand graphic devices drawn from image files. The demo brand has none. */
  gradientDevice() {
    return null;
  },
};
