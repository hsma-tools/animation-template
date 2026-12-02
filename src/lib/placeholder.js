// Animatic placeholder: shows the scene title and, at each cue, a card describing
// what will happen there. Lets you check narration timing before the real scene exists.
// It has a portrait build too, so a project with a vertical version can check its animatic in both formats.

import gsap from 'gsap';
import { el, group, text } from '../engine/svg.js';
import { theme } from '../themeState.js';

/** The notes in cue order, each revealed at its cue while the one before steps back. place(i) draws row i. */
function revealNotes({ tl, cue, start }, notes, place) {
  const entries = Object.entries(notes).sort((a, b) => cue(a[0]) - cue(b[0]));
  let prev = null;
  entries.forEach(([name, note], i) => {
    const t = cue(name);
    const g = place(i, entries.length, name, note);
    gsap.set(g, { opacity: 0, x: -30 });
    tl.to(g, { opacity: 1, x: 0, duration: 0.35, ease: 'power2.out' }, Math.max(start, t));
    if (prev) tl.to(prev, { opacity: 0.35, duration: 0.35 }, Math.max(start, t));
    prev = g;
  });
}

export function placeholder({ notes = {}, ...timing }) {
  return {
    ...timing,
    placeholder: true,
    build(ctx) {
      const { root, scene } = ctx;
      text(root, `SCENE ${scene.index + 1}`, { x: 120, y: 120, size: 28, anchor: 'start', fill: theme.inkFaint, 'letter-spacing': 6, 'font-weight': 700 });
      text(root, scene.title, { x: 120, y: 180, size: 54, anchor: 'start', fill: theme.ink, 'font-weight': 700 });
      text(root, 'animatic placeholder', { x: 1800, y: 120, size: 24, anchor: 'end', fill: theme.inkFaint, 'font-style': 'italic' });

      const n = Math.max(1, Object.keys(notes).length);
      const rowH = Math.min(76, 760 / n);
      const size = Math.min(34, rowH * 0.48);
      const palette = theme.series;
      revealNotes(ctx, notes, (i, _n, name, note) => {
        const pos = group(root, { transform: `translate(120, ${260 + i * rowH})` });
        const g = group(pos);
        el('circle', { cx: 14, cy: -size * 0.35, r: size * 0.32, fill: palette[i % palette.length] }, g);
        text(g, note, { x: 46, y: 0, size, anchor: 'start', fill: theme.ink });
        text(g, name, { x: 1680, y: 0, size: size * 0.7, anchor: 'end', fill: theme.inkFaint, 'font-family': theme.fontLabel });
        return g;
      });
    },

    /** The same, stacked in the portrait content area: each note wraps, with its cue name above it. */
    buildPortrait(ctx) {
      const { root, scene, frame } = ctx;
      const box = frame.content;
      text(root, `SCENE ${scene.index + 1}`, { x: box.x, y: box.y + 30, size: 28, anchor: 'start', fill: theme.inkFaint, 'letter-spacing': 6, 'font-weight': 700 });
      text(root, scene.title, { x: box.x, y: box.y + 100, size: 56, maxChars: 26, anchor: 'start', fill: theme.ink, 'font-weight': 700 });
      text(root, 'animatic placeholder', { x: box.x + box.w, y: box.y + 30, size: 24, anchor: 'end', fill: theme.inkFaint, 'font-style': 'italic' });

      const top = box.y + 240;
      const n = Math.max(1, Object.keys(notes).length);
      const rowH = Math.min(170, (box.y + box.h - top) / n);
      const size = Math.min(40, rowH * 0.3);
      const palette = theme.series;
      revealNotes(ctx, notes, (i, _n, name, note) => {
        const pos = group(root, { transform: `translate(${box.x}, ${top + i * rowH})` });
        const g = group(pos);
        text(g, name, { x: 46, y: 0, size: size * 0.6, anchor: 'start', fill: theme.inkFaint, 'font-family': theme.fontLabel });
        el('circle', { cx: 14, cy: size * 1.1 - size * 0.35, r: size * 0.32, fill: palette[i % palette.length] }, g);
        text(g, note, { x: 46, y: size * 1.1, size, maxChars: Math.floor((box.w - 46) / (size * 0.54)), anchor: 'start', fill: theme.ink });
        return g;
      });
    },
  };
}
