// Scene 2: How it works. Three cards (series colours), a terminal and a row of colour dots.
// Shows cards, rules, nodes, labels and the terminal device, all brand-aware.

import gsap from 'gsap';
import { group, text, centre } from '../engine/svg.js';
import { theme } from '../theme.js';
import { card, label, node, terminal, rule } from '../lib/devices.js';
import { fadeIn, popIn } from '../lib/anim.js';
import { icon } from '../lib/icons.js';

export default {
  background: 'calm', // a reading moment: cards, a terminal, a row of dots
  // Hold on the last picture for at least 2 s after "either brand" before the next scene's narration.
  holds: { brands: 2.0 },
  tail: 0.6,

  build({ root, tl, cue }) {
    const steps = [
      { cue: 'write', word: 'Write', note: 'the script', icon: 'description' },
      { cue: 'record', word: 'Record', note: 'your voice', icon: 'mic' },
      { cue: 'play', word: 'Play', note: 'the result', icon: 'check_circle' },
    ];
    steps.forEach((s, i) => {
      const pos = group(root, { transform: `translate(${480 + i * 480}, 330)` });
      const g = group(pos);
      card(g, { w: 400, h: 280, accent: theme.series[i] });
      const ic = group(g, { transform: 'translate(0, -50)' });
      icon(ic, s.icon, { size: 96, color: theme.series[i] });
      text(g, s.word, { y: 40, size: 48, fill: theme.ink, 'font-weight': 700 });
      label(g, s.note, { y: 100, size: 30 });
      popIn(tl, g, cue(s.cue), { from: 0.85 });
    });

    const pos = group(root, { transform: 'translate(960, 810)' });
    const term = terminal(pos, { w: 1000, h: 300, title: 'template: ~', lines: ['~ $ npm run dev', 'preview ready on localhost:5173', 'press B to switch brand'] });
    fadeIn(tl, term.g, cue('terminal'), { y: 20 });
    term.reveal(tl, cue('terminal') + 0.3, { perChar: 0.03 });

    const dots = group(root, { transform: 'translate(960, 560)' });
    theme.series.forEach((c, i) => {
      const d = group(dots, { transform: `translate(${(i - 1.5) * 70}, 0)` });
      node(d, { r: 20, color: c });
      popIn(tl, d, cue('brands') + i * 0.12, { from: 0.2 });
    });
    const bar = group(root, { transform: 'translate(960, 620)' });
    const r = rule(bar, { w: 300 });
    gsap.set(r, { scaleX: 0, ...centre });
    tl.to(r, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, cue('brands') + 0.3);
  },
};
