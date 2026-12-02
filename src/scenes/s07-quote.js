// Scene 7: Quote. A scene can be a simple slide: a person, a quote, who said it.
// buildPortrait: the vertical version (only needed when project.config.js formats includes 'portrait').

import gsap from 'gsap';
import { group, text, centre } from '../engine/svg.js';
import { theme } from '../theme.js';
import { rule, bust, backdrop, nameCard } from '../lib/devices.js';
import { fadeIn, popIn } from '../lib/anim.js';
import { stack } from '../lib/stack.js';

// The quote, a sentence per entry. Landscape shows each on one line; portrait breaks each into two.
const QUOTE = [
  ['I waited months to be seen.', ['I waited months', 'to be seen.']],
  ['Nobody asked how that felt.', ['Nobody asked how', 'that felt.']],
];
const BY = { name: 'A patient', role: 'Example quote' };

/**
 * The whole scene, placed by L: the bust (its foot point and scale), the left edge of the quote block, the quote
 * mark, the side rule, the lines of each sentence, and the name card.
 */
function draw(ctx, L) {
  const { root, tl, cue } = ctx;
  backdrop(root, ctx);

  const who = group(root, { transform: `translate(${L.bustX}, ${L.bustY})` });
  popIn(tl, bust(who, { color: theme.series[1], scale: L.bustScale }), cue('quote'), { from: 0.6 });

  // A real curly quote from the brand font. Its solid, tapered shape reads as a quotation mark;
  // the Material format_quote icon has hollow round heads and reads as the digits "99" or "66".
  const mark = group(root, { transform: `translate(${L.x}, ${L.markY})` });
  text(mark, '“', { size: L.markSize, anchor: 'start', fill: theme.accent, 'font-weight': 700, 'font-family': theme.font });
  popIn(tl, mark, cue('quote') + 0.3);

  // A vertical accent bar down the left of the text marks the block as a quotation.
  const side = group(root, { transform: `translate(${L.x - 40}, ${L.sideY}) rotate(90)` });
  const sideRule = rule(side, { w: L.sideW });
  gsap.set(sideRule, { scaleX: 0, ...centre });
  tl.to(sideRule, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, cue('quote') + 0.5);

  // Each sentence fades up in turn, all of its lines together.
  L.lines.forEach((sentence, i) => {
    sentence.forEach(({ str, y }) => {
      const g = group(group(root, { transform: `translate(${L.x}, ${y})` }));
      text(g, str, { size: L.size, anchor: 'start', fill: theme.ink, 'font-weight': 700, 'font-family': theme.font });
      fadeIn(tl, g, cue('quote') + 0.8 + i * 0.9, { y: 20 });
    });
  });

  // Who said it: the brand's lower-third name card, left-aligned with the quote.
  const byScale = L.byScale ? ` scale(${L.byScale})` : '';
  const by = group(group(root, { transform: `translate(${L.x}, ${L.byY})${byScale}` }));
  nameCard(by, BY);
  fadeIn(tl, by, cue('quote') + 2.6, { x: -30 });
}

export default {
  background: 'emphasis', // a quotation
  holds: { quote: 3.0 },
  tail: 0.6,

  build(ctx) {
    draw(ctx, {
      bustX: 480, bustY: 860, bustScale: 2.3,
      x: 900, markY: 470, markSize: 340, sideY: 555, sideW: 190,
      size: 68, lines: QUOTE.map(([s], i) => [{ str: s, y: 520 + i * 100 }]),
      byY: 820,
    });
  },

  // Vertical: the person at the top, the quote below on four short lines, who said it at the bottom.
  buildPortrait(ctx) {
    const box = ctx.frame.content;
    const x = box.x + 70;
    // The bust (346 px tall), the quote's four lines (the quote mark sits in the gap above them) and the name card,
    // drawn 1.3 times its size so it reads on a phone. Spare height goes mostly above the name card.
    const [who, quote, card] = stack(box, [346, 364, 176], { gap: [100, 40], grow: [1, 1.5] });
    const top = quote.top + 58; // the first line's baseline
    draw(ctx, {
      bustX: box.cx, bustY: who.bottom, bustScale: 1.8,
      x, markY: top - 40, markSize: 280, sideY: top + 140, sideW: 340,
      size: 72, lines: QUOTE.map(([, parts], i) => parts.map((str, k) => ({ str, y: top + i * 200 + k * 88 }))),
      byY: card.cy, byScale: 1.3,
    });
  },
};
