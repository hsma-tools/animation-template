// Scene 8: List. A heading and three points, revealed one at a time as they are spoken.
// buildPortrait: the vertical version (only needed when project.config.js formats includes 'portrait').

import gsap from 'gsap';
import { group, text, centre, wrapLines } from '../engine/svg.js';
import { theme } from '../theme.js';
import { card, title } from '../lib/devices.js';
import { fadeIn } from '../lib/anim.js';
import { icon } from '../lib/icons.js';

const HEADING = 'Three things to know';
const ROWS = [
  { cue: 'list', at: 0.8, icon: 'mic', text: 'One clip is one recorded take' },
  { cue: 'point2', at: 0, icon: 'schedule', text: 'Cues say when pictures appear' },
  { cue: 'point3', at: 0, icon: 'groups', text: 'The same scene wears every brand' },
];

/** The heading fades up at the `list` cue, then its rule draws out. */
function revealHeading(tl, heading, cue) {
  fadeIn(tl, heading.g, cue('list'), { y: 24 });
  gsap.set(heading.line, { scaleX: 0, ...centre });
  tl.to(heading.line, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, cue('list') + 0.4);
}

/**
 * The rows: a card per point, each arriving at its cue; the point being spoken is bright and earlier ones step back.
 * at(i): row i's centre. L: the card size, where the icon and text go in it, and the text size and wrap.
 */
function revealRows({ root, tl, cue }, at, L) {
  const words = [];
  ROWS.forEach((r, i) => {
    const g = group(group(root, { transform: `translate(${at(i).x}, ${at(i).y})` }));
    card(g, { w: L.w, h: L.h, accent: theme.series[i] });
    icon(group(g, { transform: `translate(${L.iconX}, 6)` }), r.icon, { size: L.iconSize, color: theme.series[i] });
    // Wrapped text is centred on the card: the first baseline moves up half a line per extra line.
    const lines = L.maxChars ? wrapLines(r.text, L.maxChars).length : 1;
    const y = 20 - ((lines - 1) * L.size * 1.25) / 2;
    const t = text(g, r.text, { x: L.textX, y, size: L.size, maxChars: L.maxChars, anchor: 'start', fill: theme.ink, 'font-weight': 600, 'font-family': theme.font });
    words.push(t);
    fadeIn(tl, g, cue(r.cue) + r.at, { x: 40 });
  });
  tl.to(words[0], { opacity: 0.55, duration: 0.3 }, cue('point2'));
  tl.to(words[1], { opacity: 0.55, duration: 0.3 }, cue('point3'));
}

export default {
  background: 'calm', // a short list
  holds: { point3: 1.5 },
  tail: 0.6,

  build(ctx) {
    const { root, tl, cue } = ctx;
    const pos = group(root, { transform: 'translate(960, 220)' });
    revealHeading(tl, title(pos, HEADING, { size: 96 }), cue);
    revealRows(ctx, (i) => ({ x: 960, y: 470 + i * 200 }), { w: 1240, h: 150, iconX: -510, iconSize: 84, textX: -420, size: 50, maxChars: 0 });
  },

  // Vertical: the heading on two lines at the top, then the three cards stacked, full width, their text wrapped.
  buildPortrait(ctx) {
    const { root, tl, cue, frame } = ctx;
    const box = frame.content;
    const pos = group(root, { transform: `translate(${box.cx}, ${box.y + 100})` });
    revealHeading(tl, title(pos, HEADING, { size: 96, maxChars: 13 }), cue);
    const h = 210;
    const top = box.y + 400;
    revealRows(ctx, (i) => ({ x: box.cx, y: top + i * (h + 40) }), { w: box.w, h, iconX: -box.w / 2 + 80, iconSize: 84, textX: -box.w / 2 + 160, size: 50, maxChars: 22 });
  },
};
