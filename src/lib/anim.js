// Small, seekable animation idioms for the master timeline. Each sets the initial state with
// gsap.set at build time and adds its tweens at absolute time t (always use cue(...) for t).
//
// Durations, easings and slide distances come from the project's motion feel (src/lib/feel.js), so the same scene
// moves calmly in one video and snappily in another. A `dur` or `ease` passed in wins; x and y offsets are scaled by
// the feel. Choose each entrance for what is arriving: wordsIn for a quote, typeOn for code, countUp for a number,
// maskRise for a heading, wipeIn for a bar or a band, drawIn for a stroke; fadeIn and popIn for the rest.

import gsap from 'gsap';
import { centre, el, group } from '../engine/svg.js';
import { feel, dur as feelDur, ease as feelEase } from './feel.js';

const left = { transformOrigin: '0% 50%' };

/** Fade (and optionally slide) in. */
export function fadeIn(tl, targets, t, { dur, x = 0, y = 0, stagger = 0, ease, to = 1 } = {}) {
  const k = feel().offset;
  gsap.set(targets, { opacity: 0, x: x * k, y: y * k });
  tl.to(targets, { opacity: to, x: 0, y: 0, duration: dur ?? feelDur(0.45), stagger, ease: ease ?? feelEase('out') }, t);
}

/** Pop in from a smaller scale with a little overshoot. */
export function popIn(tl, targets, t, { dur, stagger = 0, from, ease } = {}) {
  gsap.set(targets, { opacity: 0, scale: from ?? feel().popFrom, ...centre });
  tl.to(targets, { opacity: 1, scale: 1, duration: dur ?? feelDur(0.5), stagger, ease: ease ?? feelEase('pop') }, t);
}

/** Card flip in (scaleX from 0). */
export function flipIn(tl, targets, t, { dur, stagger = 0 } = {}) {
  gsap.set(targets, { opacity: 0, scaleX: 0, ...centre });
  tl.to(targets, { opacity: 1, scaleX: 1, duration: dur ?? feelDur(0.55), stagger, ease: feelEase('out') }, t);
}

/** Draw a stroke prepared with drawable()/tick()/arrow(). */
export function drawIn(tl, paths, t, { dur, stagger = 0, ease } = {}) {
  tl.to(paths, { strokeDashoffset: 0, duration: dur ?? feelDur(0.8), stagger, ease: ease ?? feelEase('inOut') }, t);
}

/** Draw an arrow from arrow(): line, then head. */
export function arrowIn(tl, a, t, { dur } = {}) {
  const d = dur ?? feelDur(0.5);
  tl.to(a.line, { strokeDashoffset: 0, duration: d, ease: feelEase('inOut') }, t);
  tl.to(a.head, { opacity: 1, duration: feelDur(0.15) }, t + d * 0.85);
}

export function fadeOut(tl, targets, t, { dur, to = 0, stagger = 0 } = {}) {
  tl.to(targets, { opacity: to, duration: dur ?? feelDur(0.4), stagger, ease: feelEase('exit') }, t);
}

/**
 * A heading from title() arrives: it fades up at `t`, then its rule draws out, from the centre or (align: 'start',
 * for a left-aligned heading) from its left end.
 */
export function headingIn(tl, heading, t, { y = 24, align = 'middle' } = {}) {
  fadeIn(tl, heading.g, t, { y });
  if (!heading.line) return;
  gsap.set(heading.line, { scaleX: 0, ...(align === 'start' ? left : centre) });
  tl.to(heading.line, { scaleX: 1, duration: feelDur(0.6), ease: feelEase('out') }, t + feelDur(0.4));
}

/** A rule (or any bar) draws out at `t`, from its centre or (from: 'start') its left end. */
export function ruleIn(tl, line, t, { from = 'middle', dur } = {}) {
  gsap.set(line, { scaleX: 0, ...(from === 'start' ? left : centre) });
  tl.to(line, { scaleX: 1, duration: dur ?? feelDur(0.6), ease: feelEase('out') }, t);
}

// Clip paths: one id each, unique across every scene on the page (rebuilds only ever add new ones).
let clipCount = 0;
function clipTo(target, box) {
  const id = `anim-clip-${++clipCount}`;
  const cp = el('clipPath', { id, clipPathUnits: 'userSpaceOnUse' }, target.parentNode ?? target);
  const rect = el('rect', { x: box.x, y: box.y, width: box.w, height: box.h }, cp);
  target.setAttribute('clip-path', `url(#${id})`);
  return rect;
}
function needBox(name, box) {
  if (!box || [box.x, box.y, box.w, box.h].some((v) => typeof v !== 'number')) {
    throw new Error(`${name} needs { box: { x, y, w, h } }: the area to reveal, in the target's own coordinates. Text width is only estimated, so give it room.`);
  }
}

/**
 * Wipe in: the target is revealed by an edge sweeping across `box` (its area in the target's own coordinates) towards
 * `dir` ('right', 'left', 'down' or 'up'). For bars, bands and panels. The target must not move while it is clipped:
 * put it in an outer group and move that.
 */
export function wipeIn(tl, target, t, { box, dir = 'right', dur, ease } = {}) {
  needBox('wipeIn', box);
  const rect = clipTo(target, box);
  const across = dir === 'right' || dir === 'left';
  const size = across ? 'width' : 'height';
  const from = { [size]: 0 };
  if (dir === 'left') from.x = box.x + box.w;
  if (dir === 'up') from.y = box.y + box.h;
  gsap.set(rect, { attr: from });
  tl.to(rect, { attr: { [size]: across ? box.w : box.h, x: box.x, y: box.y }, duration: dur ?? feelDur(0.7), ease: ease ?? feelEase('inOut') }, t);
}

/**
 * Mask rise: the target's contents rise into view from behind the bottom edge of `box` (in the target's own
 * coordinates), as kinetic type reveals a line. The target stays put; its contents move inside it.
 * Returns the inner group that moves.
 */
export function maskRise(tl, target, t, { box, dur, ease } = {}) {
  needBox('maskRise', box);
  const inner = group(null);
  while (target.firstChild) inner.appendChild(target.firstChild);
  target.appendChild(inner);
  clipTo(target, box);
  gsap.set(inner, { y: box.h });
  tl.to(inner, { y: 0, duration: dur ?? feelDur(0.65), ease: ease ?? feelEase('out') }, t);
  return inner;
}

/**
 * Split a text from text(), title() or label() into one tspan per word ('words') or per character ('chars'), in place,
 * keeping its font, size, case and lines. Returns the pieces in reading order. Tspans can't move or scale: reveal
 * them with wordsIn or typeOn, which change only their fill-opacity.
 */
export function splitText(textEl, by = 'words') {
  const lines = [...textEl.children].filter((n) => n.tagName === 'tspan');
  const pieces = [];
  for (const line of lines.length ? lines : [textEl]) {
    const str = line.textContent;
    line.textContent = '';
    const parts = by === 'chars' ? [...str] : str.split(/(?<=\s)/); // each word keeps the space after it
    for (const p of parts) pieces.push(el('tspan', { text: p }, line));
  }
  return pieces;
}

/** Words fade in one after another: `words` from splitText(text, 'words'). */
export function wordsIn(tl, words, t, { stagger = 0.12, dur } = {}) {
  gsap.set(words, { attr: { 'fill-opacity': 0 } });
  tl.to(words, { attr: { 'fill-opacity': 1 }, duration: dur ?? feelDur(0.35), stagger: feelDur(stagger), ease: feelEase('out') }, t);
}

/**
 * Typed on, a character at a time, with no fade: `chars` from splitText(text, 'chars'), over `dur` seconds (default:
 * `perChar` seconds each). For code, commands and anything "typed".
 */
export function typeOn(tl, chars, t, { dur, perChar = 0.045 } = {}) {
  const step = (dur ?? chars.length * perChar) / Math.max(1, chars.length);
  gsap.set(chars, { attr: { 'fill-opacity': 0 } });
  chars.forEach((c, i) => tl.set(c, { attr: { 'fill-opacity': 1 } }, t + i * step));
}

/**
 * A number counts up (or down) in a text from text(), title() or label(): `from` to `to` over `dur` seconds, starting
 * at `t`. format(n) writes it (default: rounded, with thousands separators). Draw the text with the final value, so
 * any layout around it fits the widest number. The text is written from the tween's own progress, so every seek
 * shows the same number: no timers.
 */
export function countUp(tl, textEl, t, { from = 0, to, dur, format = (n) => Math.round(n).toLocaleString('en-GB'), ease } = {}) {
  if (typeof to !== 'number') throw new Error('countUp needs { to }: the number to count to');
  const line = [...textEl.children].find((n) => n.tagName === 'tspan') ?? textEl;
  const box = { n: from };
  const write = () => (line.textContent = format(box.n));
  write();
  tl.to(box, { n: to, duration: dur ?? feelDur(1.2), ease: ease ?? 'power1.out', onUpdate: write }, t);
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
