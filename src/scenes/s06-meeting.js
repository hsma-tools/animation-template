// Scene 6: Meeting. Four video-call tiles, speech bubbles, then one tile becomes a shared screen with a chart.

import gsap from 'gsap';
import { group, el } from '../engine/svg.js';
import { theme } from '../theme.js';
import { card, label, bust } from '../lib/devices.js';
import { bubble, drawable } from '../lib/shapes.js';
import { fadeIn, popIn, drawIn } from '../lib/anim.js';

export default {
  background: 'main',
  holds: { chart: 2.0 },
  tail: 0.6,

  build({ root, tl, cue }) {
    const names = ['Asha', 'Ben', 'Chen', 'Dee'];
    const tiles = names.map((name, i) => {
      const px = 960 + (i % 2 === 0 ? -290 : 290);
      const py = 370 + Math.floor(i / 2) * 370;
      const pos = group(root, { transform: `translate(${px}, ${py})` });
      const g = group(pos);
      card(g, { w: 540, h: 320, accent: theme.series[i] });
      bust(g, { color: theme.series[i], scale: 0.85, glow: false }).setAttribute('transform', 'translate(0, 150)');
      label(g, name, { y: -110, size: 30 });
      popIn(tl, g, cue('call') + i * 0.2, { from: 0.8 });

      // A speech bubble that pulses over each tile in turn, twice round.
      const b = group(pos, { transform: 'translate(70, -20)' });
      bubble(b, '…', { size: 34, thought: false });
      gsap.set(b, { opacity: 0 });
      for (let round = 0; round < 2; round++) {
        const t = cue('talk') + round * 2.0 + i * 0.5;
        tl.to(b, { opacity: 1, duration: 0.15 }, t);
        tl.to(b, { opacity: 0, duration: 0.15 }, t + 0.45);
      }
      return { pos, g, px, py, b };
    });

    // One tile shares its screen: the others shrink into a strip and a chart draws.
    tiles.forEach((t, i) => {
      tl.to(t.g, { x: 250 - t.px, y: 250 + i * 190 - t.py, scale: 0.45, duration: 0.7, ease: 'power2.inOut' }, cue('chart'));
    });

    const screen = group(group(root, { transform: 'translate(1060, 540)' }));
    card(screen, { w: 1100, h: 700, accent: theme.accent });
    label(screen, 'Waiting list', { y: -280, size: 40, color: theme.inkSoft });
    const axes = el('path', { d: 'M-440 250 V-210 M-440 250 H440', fill: 'none', stroke: theme.inkFaint, 'stroke-width': 4, 'stroke-linecap': 'round' }, screen);
    const pts = [[-440, 130], [-300, 90], [-160, 120], [0, 20], [160, -60], [300, -40], [440, -150]];
    const line = el('path', { d: 'M' + pts.map((p) => p.join(' ')).join(' L'), fill: 'none', stroke: theme.accent, 'stroke-width': 10, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, screen);
    drawable(line);
    const end = group(screen, { transform: `translate(${pts[pts.length - 1][0]}, ${pts[pts.length - 1][1]})` });
    el('circle', { r: 16, fill: theme.accent }, end);
    gsap.set(end, { opacity: 0 });
    fadeIn(tl, screen, cue('chart') + 0.5, { y: 24 });
    drawIn(tl, line, cue('chart') + 1.0, { dur: 1.2 });
    tl.to(end, { opacity: 1, duration: 0.3 }, cue('chart') + 2.2);
  },
};
