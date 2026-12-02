// Scene 4: People. One person becomes a crowd, and the crowd becomes a number.
// Shows person() and bust() (smooth in NIHR and Exeter, 8-bit sprites in HSMA) and the crowd() grid helper.

import gsap from 'gsap';
import { group, centre } from '../engine/svg.js';
import { theme } from '../theme.js';
import { title, label, person, bust, backdrop } from '../lib/devices.js';
import { crowd } from '../lib/shapes.js';
import { fadeIn, popIn } from '../lib/anim.js';

export default {
  background: 'emphasis', // a key number
  holds: { share: 2.0 },
  tail: 0.6,

  build(ctx) {
    const { root, tl, cue } = ctx;
    backdrop(root, ctx);

    // One person, centre-left.
    const hero = group(root, { transform: 'translate(380, 800)' });
    const p = person(hero, { color: theme.series[0], scale: 1.1 });
    popIn(tl, p.g, cue('people'), { from: 0.3 });

    // The crowd: 10 x 4 busts, one in four highlighted.
    const grid = group(root, { transform: 'translate(1010, 560)' });
    const c = crowd(grid, {
      cols: 10, rows: 4, dx: 62, dy: 84,
      draw: (cell) => bust(cell, { color: theme.inkFaint, scale: 0.28, glow: false }),
    });
    gsap.set(c.cells, { opacity: 0 });
    tl.to(p.g, { opacity: 0, scale: 0.3, x: 150, y: -220, duration: 0.6, ease: 'power2.in' }, cue('crowd'));
    tl.to(c.items, { opacity: 1, duration: 0.3, stagger: 0.025, ease: 'power2.out' }, cue('crowd') + 0.3);

    // One in four turn to the accent colour (a copy faded in on top, so it seeks cleanly).
    const marked = c.cells.filter((_, i) => i % 4 === 0).map((cell) => bust(cell, { color: theme.accent, scale: 0.28, glow: false }));
    gsap.set(marked, { opacity: 0 });
    tl.to(marked, { opacity: 1, duration: 0.3, stagger: 0.12, ease: 'power2.out' }, cue('share'));

    // The number.
    const num = group(root, { transform: 'translate(1590, 520)' });
    const heading = title(num, '1 in 4', { size: 130 });
    fadeIn(tl, heading.g, cue('share') + 0.6, { y: 24 });
    gsap.set(heading.line, { scaleX: 0, ...centre });
    tl.to(heading.line, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, cue('share') + 1.0);
    const note = group(group(root, { transform: 'translate(1590, 660)' }));
    label(note, 'example figure', { size: 36, color: theme.inkSoft });
    fadeIn(tl, note, cue('share') + 1.2);
  },
};
