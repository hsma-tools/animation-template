// Scene 1: Title. Backdrop, heading with its rule, and the brand's logo.
// The pattern for every scene:
//  - draw everything up front, set initial states with gsap.set
//  - animate on the master timeline at cue('name') times; never hard-code absolute seconds
//  - read `theme` and call the lib/devices helpers inside build(), so a brand switch rebuilds correctly
//  - draw the backdrop first, with backdrop(root, ctx)
//  - buildPortrait(ctx) is the same scene laid out for the vertical (9:16) version. It is only needed when
//    project.config.js `formats` includes 'portrait'; delete it in a landscape-only project if you like.
//    Shared animation lives in functions at module level, so the two builds differ only in placement.

import gsap from 'gsap';
import { group, centre } from '../engine/svg.js';
import { project } from '../../project.config.js';
import { logo } from '../lib/logos.js';
import { title, backdrop } from '../lib/devices.js';
import { fadeIn, popIn } from '../lib/anim.js';

/** The heading fades up at `t`, then its rule draws out from the centre. */
function revealTitle(tl, heading, t) {
  fadeIn(tl, heading.g, t, { y: 24 });
  gsap.set(heading.line, { scaleX: 0, ...centre });
  tl.to(heading.line, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, t + 0.4);
}

export default {
  background: 'main', // the title sits on the brand's lead colour
  tail: 0.6,

  build(ctx) {
    const { root, tl, cue } = ctx;
    backdrop(root, ctx); // the ctx lets a brand pick its backdrop by role and animate it over the scene

    const pos = group(root, { transform: 'translate(960, 440)' });
    const heading = title(pos, project.title, { size: 110, maxChars: 24 });
    revealTitle(tl, heading, cue('title'));

    const mark = group(root, { transform: 'translate(960, 800)' });
    const l = logo(mark, 'brand', { width: 560 });
    popIn(tl, l, cue('logo'));
  },

  // Vertical: the heading wraps short in the upper part of the content area, the logo below it.
  buildPortrait(ctx) {
    const { root, tl, cue, frame } = ctx;
    const box = frame.content;
    backdrop(root, ctx);

    const pos = group(root, { transform: `translate(${box.cx}, ${box.y + box.h * 0.34})` });
    const heading = title(pos, project.title, { size: 104, maxChars: 14 });
    revealTitle(tl, heading, cue('title'));

    const mark = group(root, { transform: `translate(${box.cx}, ${box.y + box.h * 0.76})` });
    popIn(tl, logo(mark, 'brand', { width: 600 }), cue('logo'));
  },
};
