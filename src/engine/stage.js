// Builds the whole animation as ONE paused GSAP timeline in absolute seconds.
// The picture is a pure function of time: tl.time(t) always gives the same frame.

import gsap from 'gsap';
import { el, group, text, W, H } from './svg.js';
import { theme } from '../theme.js';
import { brandDefs } from '../lib/devices.js';

export function buildStage(svg, layout, sceneModules) {
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.style.fontFamily = theme.font;
  el('rect', { x: 0, y: 0, width: W, height: H, fill: theme.bg }, svg);
  brandDefs(svg); // filters and gradients the brand's devices use, once for the whole stage

  const tl = gsap.timeline({ paused: true });
  const warnings = [];

  layout.scenes.forEach((scene, i) => {
    const mod = sceneModules[scene.id] || {};
    const root = group(svg, { class: 'scene', 'data-scene': scene.id });
    gsap.set(root, { autoAlpha: 0 });

    const fadeIn = mod.fadeIn ?? 0.5;
    const fadeOut = mod.fadeOut ?? 0.5;
    tl.fromTo(root, { autoAlpha: 0 }, { autoAlpha: 1, duration: fadeIn, ease: 'none', immediateRender: false }, scene.start);
    if (i < layout.scenes.length - 1) tl.to(root, { autoAlpha: 0, duration: fadeOut, ease: 'none' }, scene.end);

    const ctx = {
      root,
      tl,
      scene,
      layout,
      start: scene.start,
      end: scene.end,
      /** Absolute time of a cue (from narration.js), plus an optional nudge in seconds. */
      cue(name, offset = 0) {
        if (!(name in layout.cues)) {
          warnings.push(`${scene.id}: unknown cue "${name}"`);
          return scene.start + offset;
        }
        return layout.cues[name] + offset;
      },
      clip(id) {
        return layout.clips.find((c) => c.id === id);
      },
    };

    try {
      mod.build?.(ctx);
    } catch (err) {
      console.error(`Scene ${scene.id} failed to build`, err);
      warnings.push(`${scene.id}: ${err.message}`);
      text(root, `Scene ${scene.id} error:\n${err.message}`, { x: W / 2, y: H / 2, size: 36, fill: theme.alert, maxChars: 60 });
    }
  });

  // Make sure the timeline is exactly as long as the layout.
  tl.set({}, {}, layout.total);
  for (const w of warnings) console.warn(w);
  return { tl, warnings };
}
