// Scene 3: Over to you. A closing heading, three short lines, and the logos.
// buildPortrait: the vertical version (only needed when project.config.js formats includes 'portrait').

import gsap from 'gsap';
import { group, centre } from '../engine/svg.js';
import { theme } from '../theme.js';
import { logo } from '../lib/logos.js';
import { title, label, backdrop } from '../lib/devices.js';
import { fadeIn, popIn } from '../lib/anim.js';
import { stack } from '../lib/stack.js';
import { endCredits } from '../lib/credits.js';

const LINES = ['Edit project.config.js', 'Replace src/script/narration.js', 'Replace the scenes in src/scenes'];

/**
 * The whole scene, placed by L: the heading's centre, the first line and the gap between lines, the logo and its
 * width, and where the end credits go.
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

  // The end credits: how AI was used (aiCredit in project.config.js), then the music's credit. Every closing scene
  // draws them; if it doesn't, the stage does, with a warning.
  endCredits(root, ctx, { x: L.cx, y: L.creditY, bottom: L.creditBottom, size: L.creditSize, chars: L.creditChars, at: cue('end', 0.3) });
}

export default {
  background: 'emphasis', // the call to action
  holds: { end: 3.0 },
  tail: 0.5,

  // The credits end above the bottom 110 px, where some brands draw a band, and grow upwards as they wrap.
  build(ctx) {
    draw(ctx, { cx: 960, headingY: 330, linesY: 520, lineGap: 70, logoY: 770, logoW: 460, creditBottom: 955, creditSize: 22, creditChars: 140 });
  },

  // Vertical: the same stack in the content area. The credits are small print (the one exception to the 44 px
  // minimum), wrapped to the content width, at the bottom of the content area, above the captions.
  buildPortrait(ctx) {
    const box = ctx.frame.content;
    // The heading, the three lines and the logo spread down the box; the credits keep the bottom 230 px.
    const [heading, lines, mark] = stack({ y: box.y, h: box.h - 230 }, [150, 205, 200], { gap: [60, 80] });
    draw(ctx, {
      cx: box.cx,
      headingY: heading.top + 96, // the baseline: the heading's caps reach 96 px above it
      linesY: lines.top + 35,
      lineGap: 80,
      logoY: mark.cy,
      logoW: 480,
      creditBottom: box.y + box.h - 20,
      creditSize: 26,
      creditChars: 62,
    });
  },
};
