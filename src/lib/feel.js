// Motion feel: how the whole video moves. One preset per project (`motion` in project.config.js), switched live in
// the preview (?motion=) and for frames and render (--motion). Timing never changes: cues, holds and the audio are
// the same in every feel; only how long each entrance takes, its easing and how far it travels.
//
// The helpers in anim.js take their defaults from the active preset. A scene's hand-written tweens follow it too
// when they use dur() and ease() instead of literal values:
//   tl.to(g, { scale: 1, duration: dur(0.6), ease: ease('out') }, cue('chart'))
//
// Plain data and functions with no DOM, so the Node tools can import it to check --motion.

import { state } from '../themeState.js';

/**
 * The presets. 'steady' is the template's original motion, exactly.
 *   scale    multiplies every default duration
 *   offset   multiplies how far things slide as they arrive (fadeIn's x and y)
 *   popFrom  the scale popIn starts from
 *   ease     out: arrivals · inOut: strokes and moves · pop: popIn · exit: fadeOut
 */
export const MOTIONS = {
  steady: {
    label: 'Steady',
    scale: 1,
    offset: 1,
    popFrom: 0.5,
    ease: { out: 'power2.out', inOut: 'power1.inOut', pop: 'back.out(1.7)', exit: 'power1.out' },
  },
  calm: {
    label: 'Calm',
    scale: 1.4,
    offset: 0.6,
    popFrom: 0.85,
    ease: { out: 'sine.out', inOut: 'sine.inOut', pop: 'power2.out', exit: 'sine.out' },
  },
  snappy: {
    label: 'Snappy',
    scale: 0.7,
    offset: 1,
    popFrom: 0.6,
    ease: { out: 'expo.out', inOut: 'power3.inOut', pop: 'back.out(1.4)', exit: 'power2.in' },
  },
  playful: {
    label: 'Playful',
    scale: 1.1,
    offset: 1.6,
    popFrom: 0.3,
    ease: { out: 'back.out(1.6)', inOut: 'power2.inOut', pop: 'back.out(2.6)', exit: 'back.in(1.4)' },
  },
};
export const MOTION_NAMES = Object.keys(MOTIONS);

/** Make a preset the active feel. The caller rebuilds the stage. */
export function setMotion(name) {
  if (!MOTIONS[name]) throw new Error(`Unknown motion feel "${name}". Feels: ${MOTION_NAMES.join(', ')}`);
  state.motion = name;
}

/** The active preset. */
export const feel = () => MOTIONS[state.motion] ?? MOTIONS.steady;

/** A duration in the active feel: base seconds × the preset's scale. */
export const dur = (base) => base * feel().scale;

/** An easing in the active feel: 'out' (arrivals), 'inOut' (strokes and moves), 'pop' or 'exit'. */
export function ease(kind = 'out') {
  const e = feel().ease[kind];
  if (!e) throw new Error(`Unknown ease kind "${kind}". Kinds: ${Object.keys(feel().ease).join(', ')}`);
  return e;
}
