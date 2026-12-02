// Builds the whole animation as ONE paused GSAP timeline in absolute seconds.
// The picture is a pure function of time: tl.time(t) always gives the same frame.
//
// Backgrounds: each scene's `background` role (main | section | emphasis | calm) becomes a surface of the active
// brand, through the background mode (src/theme.js). The surface's tokens are made the live theme while that
// scene builds, so the scene's colours follow it with no code of its own. Where the colour changes between
// scenes, the old scene fades out, the new colour sweeps in on a diagonal, then the new scene fades in.
// A brand can draw its own scene change instead (devices.transition, see src/lib/devices.js): the stage calls it
// at every boundary, and falls back to the sweep where it returns null.

import gsap from 'gsap';
import { el, group, text, W, H } from './svg.js';
import { theme, applySurface, surfaceFor, surfaceTokens, BG_ROLES } from '../theme.js';
import { brandDefs, transition } from '../lib/devices.js';

const SWEEP = { slant: 15, duration: 0.7, before: 0.3 }; // degrees from vertical; seconds; starts this long before the boundary
const CHANGE_FADE_OUT = 0.4; // outgoing scene fades out over the last 0.4 s before the boundary
const CHANGE_FADE_IN_DELAY = 0.3; // incoming scene starts fading in this long after the boundary

export function buildStage(svg, layout, sceneModules, { music = null } = {}) {
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  applySurface('main');
  svg.style.fontFamily = theme.font;

  const tl = gsap.timeline({ paused: true });
  const warnings = [];

  // Each scene's background role, and the surface it becomes in this mode.
  const roles = layout.scenes.map((scene) => {
    const role = sceneModules[scene.id]?.background ?? 'main';
    if (BG_ROLES.includes(role)) return role;
    warnings.push(`${scene.id}: unknown background "${role}" (use ${BG_ROLES.join(', ')})`);
    return 'main';
  });
  const surfaces = roles.map((role) => surfaceFor(role));
  const bgs = surfaces.map((name) => surfaceTokens(name).bg);
  const changesAt = (i) => i > 0 && i < layout.scenes.length && bgs[i] !== bgs[i - 1]; // colour changes going into scene i

  // Background layer: the first scene's colour, then at each boundary the brand's transition, or one diagonal sweep
  // per colour change, each above the last.
  const bgLayer = group(svg, { class: 'backgrounds' });
  el('rect', { x: 0, y: 0, width: W, height: H, fill: bgs[0] ?? theme.bg }, bgLayer);
  const S = Math.round(H * Math.tan((SWEEP.slant * Math.PI) / 180));
  layout.scenes.forEach((scene, i) => {
    if (i === 0) return;
    const change = changesAt(i);
    if (transition(bgLayer, tl, { at: scene.start, change, role: roles[i], from: surfaceTokens(surfaces[i - 1]), to: surfaceTokens(surfaces[i]) })) return;
    if (!change) return;
    const sweep = el('polygon', { points: `${-S},0 ${W + S},0 ${W},${H} ${-S},${H}`, fill: bgs[i] }, bgLayer);
    gsap.set(sweep, { x: -(W + S) });
    tl.fromTo(sweep, { x: -(W + S) }, { x: 0, duration: SWEEP.duration, ease: 'power2.inOut', immediateRender: false }, scene.start - SWEEP.before);
  });
  brandDefs(svg); // filters and gradients the brand's devices use, once for the whole stage

  layout.scenes.forEach((scene, i) => {
    const mod = sceneModules[scene.id] || {};
    applySurface(surfaces[i]);
    const root = group(svg, { class: 'scene', 'data-scene': scene.id, 'data-surface': surfaces[i] });
    gsap.set(root, { autoAlpha: 0 });

    const fadeIn = mod.fadeIn ?? 0.5;
    const fadeOut = mod.fadeOut ?? 0.5;
    const inAt = changesAt(i) ? scene.start + CHANGE_FADE_IN_DELAY : scene.start;
    tl.fromTo(root, { autoAlpha: 0 }, { autoAlpha: 1, duration: fadeIn, ease: 'none', immediateRender: false }, inAt);
    if (i < layout.scenes.length - 1) {
      if (changesAt(i + 1)) tl.to(root, { autoAlpha: 0, duration: CHANGE_FADE_OUT, ease: 'none' }, scene.end - CHANGE_FADE_OUT);
      else tl.to(root, { autoAlpha: 0, duration: fadeOut, ease: 'none' }, scene.end);
    }

    const ctx = {
      root,
      tl,
      scene,
      layout,
      start: scene.start,
      end: scene.end,
      /** This scene's background role (main | section | emphasis | calm), as the scene module asks for it. */
      role: roles[i],
      /** This scene's background surface: its name and whether it is light (dark text). */
      surface: { name: surfaces[i], light: !!theme.light },
      /**
       * The chosen background track ({ file, credit }), or null for no music. When `credit` is set the licence needs
       * it shown: the closing scene draws it (see src/scenes/s03-close.js).
       */
      music: music ? { file: music.file, credit: music.credit || '' } : null,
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

  applySurface('main'); // the preview UI and captions read the brand's own colours

  // Make sure the timeline is exactly as long as the layout.
  tl.set({}, {}, layout.total);
  for (const w of warnings) console.warn(w);
  return { tl, warnings };
}
