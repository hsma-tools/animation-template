// Scene 3: Over to you. A closing heading, three short lines, and the logos.
// buildPortrait: the vertical version (only needed when project.config.js formats includes 'portrait').

import gsap from 'gsap';
import { group, text, centre, wrapLines } from '../engine/svg.js';
import { theme } from '../theme.js';
import { logo } from '../lib/logos.js';
import { title, label, backdrop } from '../lib/devices.js';
import { fadeIn, popIn } from '../lib/anim.js';

const LINES = ['Edit project.config.js', 'Replace src/script/narration.js', 'Replace the scenes in src/scenes'];

/**
 * The whole scene, placed by L: the heading's centre, the first line and the gap between lines, the logo and its
 * width, and where the music credit goes.
 */
function draw(ctx, L) {
  const { root, tl, cue } = ctx;
  backdrop(root, ctx);

  const pos = group(root, { transform: `translate(${L.cx}, ${L.headingY})` });
  const heading = title(pos, 'Over to you', { size: 120 });
  fadeIn(tl, heading.g, cue('start'), { y: 24 });
  gsap.set(heading.line, { scaleX: 0, ...centre });
  tl.to(heading.line, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, cue('start') + 0.4);

  const items = LINES.map((ln, i) => {
    const g = group(root, { transform: `translate(${L.cx}, ${L.linesY + i * L.lineGap})` });
    label(g, ln, { size: 44, color: theme.inkSoft });
    gsap.set(g, { opacity: 0 });
    return g;
  });
  tl.to(items, { opacity: 1, duration: 0.5, stagger: 0.35, ease: 'power2.out' }, cue('start') + 0.8);

  const mark = group(root, { transform: `translate(${L.cx}, ${L.logoY})` });
  popIn(tl, logo(mark, 'brand', { width: L.logoW }), cue('end'));

  // The background track's credit, where its licence needs one (`credit` in src/music.js). Nothing for no music.
  const credit = ctx.music?.credit;
  if (credit) {
    const small = group(root); // no transform of its own: fadeIn sets x and y, which would replace it
    const str = `Music: ${credit}`;
    // creditBottom: the last line's baseline, however many lines the credit wraps to. Else creditY: the first's.
    const y = L.creditBottom != null ? L.creditBottom - (wrapLines(str, L.creditChars).length - 1) * L.creditSize * 1.25 : L.creditY;
    text(small, str, { x: L.cx, y, size: L.creditSize, maxChars: L.creditChars, fill: theme.inkSoft });
    fadeIn(tl, small, cue('end', 0.3));
  }
}

export default {
  background: 'emphasis', // the call to action
  holds: { end: 3.0 },
  tail: 0.5,

  // The credit is kept above the bottom 110 px, where some brands draw a band.
  build(ctx) {
    draw(ctx, { cx: 960, headingY: 330, linesY: 520, lineGap: 70, logoY: 805, logoW: 460, creditY: 930, creditSize: 22, creditChars: 120 });
  },

  // Vertical: the same stack in the content area. The credit is small print (the one exception to the 44 px
  // minimum), wrapped to the content width, at the bottom of the content area, above the captions.
  buildPortrait(ctx) {
    const box = ctx.frame.content;
    draw(ctx, {
      cx: box.cx,
      headingY: box.y + 170,
      linesY: box.y + 360,
      lineGap: 80,
      logoY: box.y + 700,
      logoW: 480,
      creditBottom: box.y + box.h - 20,
      creditSize: 26,
      creditChars: 62,
    });
  },
};
