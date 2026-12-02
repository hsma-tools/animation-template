// Animatic placeholder: shows the scene title and, at each cue, a card describing
// what will happen there. Lets you check narration timing before the real scene exists.

import gsap from 'gsap';
import { el, group, text } from '../engine/svg.js';
import { theme } from '../themeState.js';

export function placeholder({ notes = {}, ...timing }) {
  return {
    ...timing,
    placeholder: true,
    build({ root, tl, cue, scene, start }) {
      text(root, `SCENE ${scene.index + 1}`, { x: 120, y: 120, size: 28, anchor: 'start', fill: theme.inkFaint, 'letter-spacing': 6, 'font-weight': 700 });
      text(root, scene.title, { x: 120, y: 180, size: 54, anchor: 'start', fill: theme.ink, 'font-weight': 700 });
      text(root, 'animatic placeholder', { x: 1800, y: 120, size: 24, anchor: 'end', fill: theme.inkFaint, 'font-style': 'italic' });

      const entries = Object.entries(notes).sort((a, b) => cue(a[0]) - cue(b[0]));
      const rowH = Math.min(76, 760 / Math.max(1, entries.length));
      const size = Math.min(34, rowH * 0.48);
      const palette = theme.series;
      let prev = null;

      entries.forEach(([name, note], i) => {
        const t = cue(name);
        const pos = group(root, { transform: `translate(120, ${260 + i * rowH})` });
        const g = group(pos);
        el('circle', { cx: 14, cy: -size * 0.35, r: size * 0.32, fill: palette[i % palette.length] }, g);
        text(g, note, { x: 46, y: 0, size, anchor: 'start', fill: theme.ink });
        text(g, name, { x: 1680, y: 0, size: size * 0.7, anchor: 'end', fill: theme.inkFaint, 'font-family': theme.fontLabel });
        gsap.set(g, { opacity: 0, x: -30 });
        tl.to(g, { opacity: 1, x: 0, duration: 0.35, ease: 'power2.out' }, Math.max(start, t));
        if (prev) tl.to(prev, { opacity: 0.35, duration: 0.35 }, Math.max(start, t));
        prev = g;
      });
    },
  };
}
