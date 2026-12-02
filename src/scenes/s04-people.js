// Scene 4: People. One person becomes a crowd, and the crowd becomes a number.
// Shows person() and bust() (smooth in NIHR and Exeter, 8-bit sprites in HSMA) and the crowd() grid helper.
// buildPortrait: the vertical version (only needed when project.config.js formats includes 'portrait').

import gsap from 'gsap';
import { group, centre } from '../engine/svg.js';
import { theme } from '../theme.js';
import { title, label, person, bust, backdrop } from '../lib/devices.js';
import { crowd } from '../lib/shapes.js';
import { fadeIn, popIn } from '../lib/anim.js';
import { stack } from '../lib/stack.js';

/**
 * The whole scene, placed by L: the person (and where it goes as it joins the crowd), the crowd grid (its centre,
 * columns, rows, spacing and bust size), and the number with its note.
 */
function draw(ctx, L) {
  const { root, tl, cue } = ctx;
  backdrop(root, ctx);

  // One person.
  const hero = group(root, { transform: `translate(${L.heroX}, ${L.heroY})` });
  const p = person(hero, { color: theme.series[0], scale: 1.1 });
  popIn(tl, p.g, cue('people'), { from: 0.3 });

  // The crowd, one in four highlighted.
  const grid = group(root, { transform: `translate(${L.gridX}, ${L.gridY})` });
  const c = crowd(grid, {
    cols: L.cols, rows: L.rows, dx: L.dx, dy: L.dy,
    draw: (cell) => bust(cell, { color: theme.inkFaint, scale: L.bustScale, glow: false }),
  });
  gsap.set(c.cells, { opacity: 0 });
  tl.to(p.g, { opacity: 0, scale: 0.3, x: L.heroTo.x, y: L.heroTo.y, duration: 0.6, ease: 'power2.in' }, cue('crowd'));
  tl.to(c.items, { opacity: 1, duration: 0.3, stagger: 0.025, ease: 'power2.out' }, cue('crowd') + 0.3);

  // One in four turn to the accent colour (a copy faded in on top, so it seeks cleanly).
  const marked = c.cells.filter((_, i) => i % 4 === 0).map((cell) => bust(cell, { color: theme.accent, scale: L.bustScale, glow: false }));
  gsap.set(marked, { opacity: 0 });
  tl.to(marked, { opacity: 1, duration: 0.3, stagger: 0.12, ease: 'power2.out' }, cue('share'));

  // The number.
  const num = group(root, { transform: `translate(${L.numX}, ${L.numY})` });
  const heading = title(num, '1 in 4', { size: 130 });
  fadeIn(tl, heading.g, cue('share') + 0.6, { y: 24 });
  gsap.set(heading.line, { scaleX: 0, ...centre });
  tl.to(heading.line, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, cue('share') + 1.0);
  const note = group(group(root, { transform: `translate(${L.numX}, ${L.noteY})` }));
  label(note, 'example figure', { size: L.noteSize, color: theme.inkSoft });
  fadeIn(tl, note, cue('share') + 1.2);
}

export default {
  background: 'emphasis', // a key number
  holds: { share: 2.0 },
  tail: 0.6,

  // One person centre-left; a 10 × 4 crowd in the middle; the number on the right.
  build(ctx) {
    draw(ctx, {
      heroX: 380, heroY: 800, heroTo: { x: 150, y: -220 },
      gridX: 1010, gridY: 560, cols: 10, rows: 4, dx: 62, dy: 84, bustScale: 0.28,
      numX: 1590, numY: 520, noteY: 660, noteSize: 36,
    });
  },

  // Vertical: the person in the middle, who shrinks into a 5 × 8 crowd that fills the upper part; the number below.
  buildPortrait(ctx) {
    const box = ctx.frame.content;
    // The crowd (8 rows of busts, 685 px from the top row's heads to the bottom row) above the number and its note.
    const [grid, num] = stack(box, [685, 224], { gap: 80 });
    const gridY = grid.top + 377; // the crowd's centre
    draw(ctx, {
      heroX: box.cx, heroY: gridY + 160, heroTo: { x: 0, y: -160 },
      gridX: box.cx, gridY, cols: 5, rows: 8, dx: 130, dy: 88, bustScale: 0.36,
      numX: box.cx, numY: num.top + 104, noteY: num.top + 214, noteSize: 44,
    });
  },
};
