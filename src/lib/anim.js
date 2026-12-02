// Small, seekable animation idioms for the master timeline. Each sets the initial state with
// gsap.set at build time and adds one tween at absolute time t (always use cue(...) for t).

import gsap from 'gsap';
import { centre } from '../engine/svg.js';

/** Fade (and optionally slide) in. */
export function fadeIn(tl, targets, t, { dur = 0.45, x = 0, y = 0, stagger = 0, ease = 'power2.out', to = 1 } = {}) {
  gsap.set(targets, { opacity: 0, x, y });
  tl.to(targets, { opacity: to, x: 0, y: 0, duration: dur, stagger, ease }, t);
}

/** Pop in from a smaller scale with a little overshoot. */
export function popIn(tl, targets, t, { dur = 0.5, stagger = 0, from = 0.5, ease = 'back.out(1.7)' } = {}) {
  gsap.set(targets, { opacity: 0, scale: from, ...centre });
  tl.to(targets, { opacity: 1, scale: 1, duration: dur, stagger, ease }, t);
}

/** Card flip in (scaleX from 0). */
export function flipIn(tl, targets, t, { dur = 0.55, stagger = 0 } = {}) {
  gsap.set(targets, { opacity: 0, scaleX: 0, ...centre });
  tl.to(targets, { opacity: 1, scaleX: 1, duration: dur, stagger, ease: 'power2.out' }, t);
}

/** Draw a stroke prepared with drawable()/tick()/arrow(). */
export function drawIn(tl, paths, t, { dur = 0.8, stagger = 0, ease = 'power1.inOut' } = {}) {
  tl.to(paths, { strokeDashoffset: 0, duration: dur, stagger, ease }, t);
}

/** Draw an arrow from arrow(): line, then head. */
export function arrowIn(tl, a, t, { dur = 0.5 } = {}) {
  tl.to(a.line, { strokeDashoffset: 0, duration: dur, ease: 'power1.inOut' }, t);
  tl.to(a.head, { opacity: 1, duration: 0.15 }, t + dur * 0.85);
}

export function fadeOut(tl, targets, t, { dur = 0.4, to = 0, stagger = 0 } = {}) {
  tl.to(targets, { opacity: to, duration: dur, stagger, ease: 'power1.out' }, t);
}

/**
 * Stepped labels (like a calendar ticking through months): show labels[k] at times[k]. Labels are SVG nodes,
 * all drawn up front; the first is visible initially.
 */
export function steps(tl, labels, times) {
  labels.forEach((lg, k) => gsap.set(lg, { autoAlpha: k === 0 ? 1 : 0 }));
  for (let k = 1; k < labels.length; k++) {
    tl.set(labels[k - 1], { autoAlpha: 0 }, times[k]);
    tl.set(labels[k], { autoAlpha: 1 }, times[k]);
  }
}

/** Number of repeats so a looping tween of `period` seconds covers [t0, t1]. */
export function repeatsFor(t0, t1, period) {
  return Math.max(0, Math.ceil((t1 - t0) / period));
}
