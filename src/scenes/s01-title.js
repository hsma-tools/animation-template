// Scene 1: Title. The backdrop, then an opening from src/lib/openers.js: here 'centred' (the heading with its rule,
// the brand's logo below). The opening is chosen per video at the storyboard stage: centred, split, words, wipe,
// hook, frame or cold. Try another in the preview with ?opener=split, or npm run frames -- --scene 1 --opener split.
//
// The pattern every scene follows (src/scenes/s02-example.js shows it in full; openers.js follows it too):
//  - draw everything up front, set initial states with gsap.set
//  - animate on the master timeline at cue('name') times; never hard-code absolute seconds
//  - read `theme` and call the lib/devices helpers inside build(), so a brand switch rebuilds correctly
//  - draw the backdrop first, with backdrop(root, ctx)
//  - buildPortrait(ctx) is the same scene laid out for the vertical (9:16) version. It is only needed when
//    project.config.js `formats` includes 'portrait'; delete it in a landscape-only project if you like.
//    An opener lays itself out from ctx.frame, so here both builds make the same call.

import { project } from '../../project.config.js';
import { backdrop } from '../lib/devices.js';
import { opener } from '../lib/openers.js';

function draw(ctx) {
  const { root, cue } = ctx;
  backdrop(root, ctx); // the ctx lets a brand pick its backdrop by role and animate it over the scene
  opener(root, ctx, 'centred', { title: project.title, cues: { title: cue('title'), logo: cue('logo') } });
}

export default {
  background: 'main', // the title sits on the brand's lead colour
  tail: 0.6,

  build: draw,

  // Vertical: the opener places the heading and logo in the content area itself.
  buildPortrait: draw,
};
