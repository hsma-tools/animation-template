// Scene 2: How it works. Three cards (series colours), a terminal and a row of colour dots.
// Shows cards, rules, nodes, labels and the terminal device, all brand-aware.
// Each card acts out its step while it is spoken: lines of script are typed and a cue marker drops in; a record
// light pulses while a waveform builds; a progress bar plays through.
//
// buildPortrait: the vertical version (only needed when project.config.js formats includes 'portrait'). The cards'
// acts are functions at module level that both builds call, each drawing into a strip it is given: the builds only
// place things differently.

import gsap from 'gsap';
import { el, group, text, centre } from '../engine/svg.js';
import { theme } from '../theme.js';
import { card, label, node, terminal, rule } from '../lib/devices.js';
import { fadeIn, popIn, fadeOut } from '../lib/anim.js';
import { icon } from '../lib/icons.js';
import { waveform } from '../lib/shapes.js';
import { stack } from '../lib/stack.js';

const STEPS = [
  { cue: 'write', word: 'Write', note: 'the script', icon: 'description' },
  { cue: 'record', word: 'Record', note: 'your voice', icon: 'mic' },
  { cue: 'play', word: 'Play', note: 'the result', icon: 'check_circle' },
];
const TERMINAL = { title: 'template: ~', lines: ['~ $ npm run dev', 'preview ready on localhost:5173', 'press B to switch brand'] };

const span = (a, b) => Math.max(0.3, b - a);

/** The cue times the acts run between. */
function times({ cue, clip }) {
  const tP = cue('play');
  return { tW: cue('write'), tM: cue('mark'), tR: cue('record'), tP, tEnd: clip('s02-c1')?.end ?? tP + 2 };
}

/** Write: three lines of script typed out behind a caret; line 1 ends on "mark", where a cue marker drops in. */
function actWrite(strip, tl, { tW, tM, tR }) {
  const x0 = -150;
  const widths = [220, 290, 170];
  const lines = widths.map((w, k) => el('rect', { x: x0, y: -22 + k * 20 - 4, width: w, height: 8, rx: 4, fill: theme.inkFaint }, strip));
  gsap.set(lines, { scaleX: 0, transformOrigin: '0% 50%' });
  const caret = el('rect', { x: x0 - 2, y: -22 - 12, width: 4, height: 24, rx: 2, fill: theme.ink }, strip);
  const markerPos = group(strip, { transform: `translate(${x0 + widths[0] + 22}, -22)` });
  const marker = el('rect', { x: -9, y: -9, width: 18, height: 18, rx: 3, fill: theme.series[0], transform: 'rotate(45)' }, markerPos);
  popIn(tl, marker, tM, { from: 0.2 });

  // Line 1 from just after "Write" to "mark"; lines 2 and 3 share the rest of the phrase, up to "Record".
  const t1 = tW + 0.4;
  const d1 = span(t1, tM);
  const dRest = span(tM + 0.1, tR - 0.2) / 2;
  const at = [[t1, d1], [tM + 0.1, dRest], [tM + 0.1 + dRest, dRest]];
  lines.forEach((ln, k) => {
    const [t, d] = at[k];
    tl.set(caret, { y: k * 20 }, t);
    tl.to(ln, { scaleX: 1, duration: d, ease: 'none' }, t);
    tl.fromTo(caret, { x: 0 }, { x: widths[k], duration: d, ease: 'none', immediateRender: false }, t);
  });
  fadeOut(tl, caret, tR, { dur: 0.3 });
}

/** Record: a pulsing record light while a waveform builds up, bar by bar, as the line is spoken. */
function actRecord(strip, tl, { tR, tP }) {
  const dot = el('circle', { cx: -150, cy: 0, r: 11, fill: theme.alert }, strip);
  const wavePos = group(strip, { transform: 'translate(20, 0)' });
  const wave = waveform(wavePos, { n: 22, w: 260, h: 56, color: theme.series[1], seed: 11 });
  gsap.set(wave.bars, { scaleY: 0.08 });
  const t0 = tR + 0.3;
  const d = span(t0, tP - 0.2);
  tl.to(wave.bars, { scaleY: 1, duration: 0.3, stagger: Math.max(0, d - 0.3) / wave.bars.length, ease: 'back.out(2)' }, t0);

  const period = 0.45;
  const pulses = Math.max(1, Math.floor((tP - tR) / period));
  tl.fromTo(dot, { opacity: 1 }, { opacity: 0.2, duration: period, repeat: pulses - 1, yoyo: true, ease: 'sine.inOut', immediateRender: false }, tR);
  tl.set(dot, { opacity: 0.3 }, tR + pulses * period);
}

/** Play: the button turns to pause while a progress bar plays through to the end of the clip, then back to play. */
function actPlay(strip, tl, { tP, tEnd }) {
  const c = theme.series[2];
  const playIcon = el('path', { d: 'M-160 -14 L-136 0 L-160 14 Z', fill: c }, strip);
  const pauseIcon = group(strip);
  el('rect', { x: -161, y: -13, width: 8, height: 26, rx: 2, fill: c }, pauseIcon);
  el('rect', { x: -146, y: -13, width: 8, height: 26, rx: 2, fill: c }, pauseIcon);
  gsap.set(pauseIcon, { autoAlpha: 0 });

  const x0 = -110;
  const w = 260;
  el('rect', { x: x0, y: -5, width: w, height: 10, rx: 5, fill: theme.inkFaint, opacity: 0.4 }, strip);
  const fill = el('rect', { x: x0, y: -5, width: w, height: 10, rx: 5, fill: c }, strip);
  gsap.set(fill, { scaleX: 0, transformOrigin: '0% 50%' });
  const knob = el('circle', { cx: x0, cy: 0, r: 12, fill: c }, strip);

  const t0 = tP + 0.3;
  const d = span(t0, tEnd);
  tl.set(playIcon, { autoAlpha: 0 }, t0);
  tl.set(pauseIcon, { autoAlpha: 1 }, t0);
  tl.to(fill, { scaleX: 1, duration: d, ease: 'none' }, t0);
  tl.to(knob, { x: w, duration: d, ease: 'none' }, t0);
  tl.set(pauseIcon, { autoAlpha: 0 }, t0 + d);
  tl.set(playIcon, { autoAlpha: 1 }, t0 + d);
}

/** Each card's act, in its strip (an origin about 320 wide, centred). */
function actOut(ctx, strips) {
  const t = times(ctx);
  actWrite(strips[0], ctx.tl, t);
  actRecord(strips[1], ctx.tl, t);
  actPlay(strips[2], ctx.tl, t);
}

/** The terminal (types its lines at `terminal`), the brand's colour dots and a rule under them (at `brands`). */
function terminalAndDots({ root, tl, cue }, L) {
  const termScale = L.termScale ? ` scale(${L.termScale})` : '';
  const pos = group(root, { transform: `translate(${L.termX}, ${L.termY})${termScale}` });
  const term = terminal(pos, { w: L.termW, h: L.termH, ...TERMINAL });
  fadeIn(tl, term.g, cue('terminal'), { y: 20 });
  term.reveal(tl, cue('terminal') + 0.3, { perChar: 0.03 });

  const dots = group(root, { transform: `translate(${L.dotsX}, ${L.dotsY})` });
  theme.series.forEach((c, i) => {
    const d = group(dots, { transform: `translate(${(i - 1.5) * 70}, 0)` });
    node(d, { r: 20, color: c });
    popIn(tl, d, cue('brands') + i * 0.12, { from: 0.2 });
  });
  const bar = group(root, { transform: `translate(${L.dotsX}, ${L.dotsY + 60})` });
  const r = rule(bar, { w: 300 });
  gsap.set(r, { scaleX: 0, ...centre });
  tl.to(r, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, cue('brands') + 0.3);
}

export default {
  background: 'calm', // a reading moment: cards, a terminal, a row of dots
  // Hold on the last picture for at least 2 s after "any brand" before the next scene's narration.
  holds: { brands: 2.0 },
  tail: 0.6,

  // Three cards side by side, each with its act in a strip under its label; the terminal below; the dots between.
  build(ctx) {
    const { root, tl, cue } = ctx;
    const cards = STEPS.map((s, i) => {
      const pos = group(root, { transform: `translate(${480 + i * 480}, 320)` });
      const g = group(pos);
      card(g, { w: 400, h: 340, accent: theme.series[i] });
      const ic = group(g, { transform: 'translate(0, -90)' });
      icon(ic, s.icon, { size: 96, color: theme.series[i] });
      text(g, s.word, { y: 5, size: 48, fill: theme.ink, 'font-weight': 700 });
      label(g, s.note, { y: 58, size: 30 });
      popIn(tl, g, cue(s.cue), { from: 0.85 });
      return g;
    });
    actOut(ctx, cards.map((g) => group(g, { transform: 'translate(0, 115)' })));
    terminalAndDots(ctx, { termX: 960, termY: 810, termW: 1000, termH: 300, dotsX: 960, dotsY: 560 });
  },

  // Vertical: the cards become full-width rows (icon and words on the left, the act on the right), stacked; the
  // terminal below them, then the dots and rule.
  buildPortrait(ctx) {
    const { root, tl, cue, frame } = ctx;
    const box = frame.content;
    const rowH = 160;
    const termScale = 1.2;
    const termH = 300;
    // Down the box: the three rows, the terminal (drawn at its usual height, then scaled up so its text reads on a
    // phone), and the dots with their rule. Spare height goes mostly above the terminal.
    const [r0, r1, r2, term, dotsBlock] = stack(box, [rowH, rowH, rowH, termH * termScale, 82], { gap: 20, grow: [0.5, 0.5, 1, 0.6] });
    const rows = [r0, r1, r2];
    const left = -box.w / 2;
    const cards = STEPS.map((s, i) => {
      const pos = group(root, { transform: `translate(${box.cx}, ${rows[i].cy})` });
      const g = group(pos);
      card(g, { w: box.w, h: rowH, accent: theme.series[i] });
      icon(group(g, { transform: `translate(${left + 80}, 0)` }), s.icon, { size: 84, color: theme.series[i] });
      text(g, s.word, { x: left + 150, y: -4, size: 52, anchor: 'start', fill: theme.ink, 'font-weight': 700 });
      label(g, s.note, { x: left + 150, y: 46, size: 34, anchor: 'start' });
      popIn(tl, g, cue(s.cue), { from: 0.85 });
      return g;
    });
    actOut(ctx, cards.map((g) => group(g, { transform: `translate(${box.w / 2 - 200}, 4)` })));
    terminalAndDots(ctx, { termX: box.cx, termY: term.cy, termW: box.w / termScale, termH, termScale, dotsX: box.cx, dotsY: dotsBlock.top + 20 });
  },
};
