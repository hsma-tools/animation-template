// Scene 8: List. A heading and three points, revealed one at a time as they are spoken.

import gsap from 'gsap';
import { group, text, centre } from '../engine/svg.js';
import { theme } from '../theme.js';
import { card, title } from '../lib/devices.js';
import { fadeIn } from '../lib/anim.js';
import { icon } from '../lib/icons.js';

export default {
  background: 'calm', // a short list
  holds: { point3: 1.5 },
  tail: 0.6,

  build({ root, tl, cue }) {
    const pos = group(root, { transform: 'translate(960, 220)' });
    const heading = title(pos, 'Three things to know', { size: 96 });
    fadeIn(tl, heading.g, cue('list'), { y: 24 });
    gsap.set(heading.line, { scaleX: 0, ...centre });
    tl.to(heading.line, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, cue('list') + 0.4);

    const rows = [
      { cue: 'list', at: 0.8, icon: 'mic', text: 'One clip is one recorded take' },
      { cue: 'point2', at: 0, icon: 'schedule', text: 'Cues say when pictures appear' },
      { cue: 'point3', at: 0, icon: 'groups', text: 'The same scene wears every brand' },
    ];
    const words = [];
    rows.forEach((r, i) => {
      const g = group(group(root, { transform: `translate(960, ${470 + i * 200})` }));
      card(g, { w: 1240, h: 150, accent: theme.series[i] });
      icon(group(g, { transform: 'translate(-510, 6)' }), r.icon, { size: 84, color: theme.series[i] });
      const t = text(g, r.text, { x: -420, y: 20, size: 50, anchor: 'start', fill: theme.ink, 'font-weight': 600, 'font-family': theme.font });
      words.push(t);
      fadeIn(tl, g, cue(r.cue) + r.at, { x: 40 });
    });
    // The point being spoken is bright; earlier ones step back.
    tl.to(words[0], { opacity: 0.55, duration: 0.3 }, cue('point2'));
    tl.to(words[1], { opacity: 0.55, duration: 0.3 }, cue('point3'));
  },
};
