// Scene 7: Quote. A scene can be a simple slide: a person, a quote, who said it.

import gsap from 'gsap';
import { group, text, centre } from '../engine/svg.js';
import { theme } from '../theme.js';
import { label, rule, bust, backdrop } from '../lib/devices.js';
import { fadeIn, popIn } from '../lib/anim.js';

export default {
  background: 'emphasis', // a quotation
  holds: { quote: 3.0 },
  tail: 0.6,

  build({ root, tl, cue }) {
    backdrop(root);

    const who = group(root, { transform: 'translate(480, 860)' });
    popIn(tl, bust(who, { color: theme.series[1], scale: 2.3 }), cue('quote'), { from: 0.6 });

    // A real curly quote from the brand font. Its solid, tapered shape reads as a quotation mark;
    // the Material format_quote icon has hollow round heads and reads as the digits "99" or "66".
    const mark = group(root, { transform: 'translate(900, 470)' });
    text(mark, '“', { size: 340, anchor: 'start', fill: theme.accent, 'font-weight': 700, 'font-family': theme.font });
    popIn(tl, mark, cue('quote') + 0.3);

    // A vertical accent bar down the left of the text marks the block as a quotation.
    const side = group(root, { transform: 'translate(860, 555) rotate(90)' });
    const sideRule = rule(side, { w: 190 });
    gsap.set(sideRule, { scaleX: 0, ...centre });
    tl.to(sideRule, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, cue('quote') + 0.5);

    const lines = ['I waited months to be seen.', 'Nobody asked how that felt.'];
    lines.forEach((ln, i) => {
      const g = group(group(root, { transform: `translate(900, ${520 + i * 100})` }));
      text(g, ln, { size: 68, anchor: 'start', fill: theme.ink, 'font-weight': 700, 'font-family': theme.font });
      fadeIn(tl, g, cue('quote') + 0.8 + i * 0.9, { y: 20 });
    });

    const bar = group(root, { transform: 'translate(1130, 770)' });
    const r = rule(bar, { w: 460 });
    gsap.set(r, { scaleX: 0, ...centre });
    tl.to(r, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, cue('quote') + 2.6);
    const by = group(group(root, { transform: 'translate(900, 840)' }));
    label(by, 'A patient (example quote)', { size: 38, anchor: 'start', color: theme.inkSoft });
    fadeIn(tl, by, cue('quote') + 3.0);
  },
};
