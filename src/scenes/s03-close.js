// Scene 3: Over to you. A closing heading, three short lines, and the logos.

import gsap from 'gsap';
import { group, text, centre } from '../engine/svg.js';
import { theme } from '../theme.js';
import { logo } from '../lib/logos.js';
import { title, label, backdrop } from '../lib/devices.js';
import { fadeIn, popIn } from '../lib/anim.js';

export default {
  background: 'emphasis', // the call to action
  holds: { end: 3.0 },
  tail: 0.5,

  build(ctx) {
    const { root, tl, cue } = ctx;
    backdrop(root, ctx);

    const pos = group(root, { transform: 'translate(960, 330)' });
    const heading = title(pos, 'Over to you', { size: 120 });
    fadeIn(tl, heading.g, cue('start'), { y: 24 });
    gsap.set(heading.line, { scaleX: 0, ...centre });
    tl.to(heading.line, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, cue('start') + 0.4);

    const lines = ['Edit project.config.js', 'Replace src/script/narration.js', 'Replace the scenes in src/scenes'];
    const items = lines.map((ln, i) => {
      const g = group(root, { transform: `translate(960, ${520 + i * 70})` });
      label(g, ln, { size: 44, color: theme.inkSoft });
      gsap.set(g, { opacity: 0 });
      return g;
    });
    tl.to(items, { opacity: 1, duration: 0.5, stagger: 0.35, ease: 'power2.out' }, cue('start') + 0.8);

    const mark = group(root, { transform: 'translate(960, 900)' });
    popIn(tl, logo(mark, 'brand', { width: 520 }), cue('end'));
  },
};
