// Reusable drawings. Each returns an SVG group drawn around its own origin (0,0),
// so callers position it with an outer group: group(root, { transform: 'translate(x,y)' }).

import gsap from 'gsap';
import { el, group, text } from '../engine/svg.js';
import { theme } from '../themeState.js';

/** Soft glow filter; use with filter="url(#id)". */
export function glowFilter(defs, id, blur = 14, strength = 1) {
  const f = el('filter', { id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
  el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: blur, result: 'raw' }, f);
  // strength < 1 fades the glow itself (not the shape), so it can be toned down without changing its reach.
  const fade = el('feComponentTransfer', { in: 'raw', result: 'b' }, f);
  el('feFuncA', { type: 'linear', slope: strength }, fade);
  const merge = el('feMerge', {}, f);
  el('feMergeNode', { in: 'b' }, merge);
  el('feMergeNode', { in: 'SourceGraphic' }, merge);
  return f;
}

/** Head-and-shoulders bust, origin at bottom centre. Width ~160. */
export function bust(parent, { color = theme.series[0], scale = 1 } = {}) {
  const g = group(parent);
  const inner = group(g, { transform: `scale(${scale})` });
  el('circle', { cx: 0, cy: -150, r: 42, fill: color }, inner);
  el('path', { d: 'M-80 0 Q-80 -95 0 -95 Q80 -95 80 0 Z', fill: color }, inner);
  return g;
}

/** Same bust with a squarer body, for a crisp, small-corner style. */
export function bustSquare(parent, { color = theme.series[0], scale = 1, r = 6 } = {}) {
  const g = group(parent);
  const inner = group(g, { transform: `scale(${scale})` });
  el('circle', { cx: 0, cy: -150, r: 42, fill: color }, inner);
  el('path', { d: `M-80 0 V${-95 + r * 6} Q-80 -95 ${-80 + r * 6} -95 H${80 - r * 6} Q80 -95 80 ${-95 + r * 6} V0 Z`, fill: color }, inner);
  return g;
}

/**
 * Smooth standing person, origin at feet centre, height ~300 at scale 1. `r` is the corner radius of body and
 * legs. Returns { g, frames }: frames[0] is the standing legs, frames[1] the mid-stride legs (hidden). walkCycle()
 * swaps them. The pose is drawn up front, so it is seekable.
 */
export function person(parent, { color = theme.series[0], scale = 1, r = 16 } = {}) {
  const g = group(parent);
  const inner = group(g, { transform: `scale(${scale})` });
  el('circle', { cx: 0, cy: -262, r: 38, fill: color }, inner);
  el('rect', { x: -52, y: -212, width: 104, height: 108, rx: Math.min(r * 1.6, 40), fill: color }, inner); // torso
  const stand = group(inner);
  el('rect', { x: -44, y: -120, width: 38, height: 120, rx: r, fill: color }, stand);
  el('rect', { x: 6, y: -120, width: 38, height: 120, rx: r, fill: color }, stand);
  const stride = group(inner);
  el('rect', { x: -19, y: 0, width: 38, height: 118, rx: r, fill: color, transform: 'translate(-25 -120) rotate(16)' }, stride);
  el('rect', { x: -19, y: 0, width: 38, height: 118, rx: r, fill: color, transform: 'translate(25 -120) rotate(-16)' }, stride);
  gsap.set(stride, { autoAlpha: 0 });
  return { g, frames: [stand, stride] };
}

/**
 * Walk a person (from person()) from (x0,y0) to (x1,y1), swapping the leg frames as it goes. Seekable: only
 * tl.fromTo (immediateRender false) and tl.set. `stepped` moves in jumps instead of smoothly (a retro, sprite-like look).
 */
export function walkCycle(tl, p, { at, dur = 1.5, x0 = 0, y0 = 0, x1 = 0, y1 = 0, interval = 0.3, stepped = false }) {
  const n = Math.max(1, Math.round(dur / interval));
  tl.fromTo(p.g, { x: x0, y: y0 }, { x: x1, y: y1, duration: dur, ease: stepped ? `steps(${n})` : 'sine.inOut', immediateRender: false }, at);
  for (let k = 0; k < n; k++) {
    const swing = k % 2 === 0;
    tl.set(p.frames[0], { autoAlpha: swing ? 0 : 1 }, at + k * (dur / n));
    tl.set(p.frames[1], { autoAlpha: swing ? 1 : 0 }, at + k * (dur / n));
  }
  tl.set(p.frames[0], { autoAlpha: 1 }, at + dur);
  tl.set(p.frames[1], { autoAlpha: 0 }, at + dur);
}

/**
 * A grid of items drawn by draw(cellGroup, index), centred on the origin. Returns { cells, items }: `cells` in
 * grid order, `items` the same groups in a seeded shuffle, for a scattered stagger that is the same on every seek.
 */
export function crowd(parent, { cols = 10, rows = 4, dx = 62, dy = 78, draw, seed = 3 } = {}) {
  const g = group(parent);
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = group(g, { transform: `translate(${(c - (cols - 1) / 2) * dx}, ${(r - (rows - 1) / 2) * dy})` });
      const i = r * cols + c;
      draw(cell, i);
      cells.push(cell);
    }
  }
  const rnd = seeded(seed);
  const items = cells.map((c) => [rnd(), c]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  return { g, cells, items };
}

/** Length of a polyline given as [[x,y],...] (for stroke-draw animations). */
export function polylineLength(pts) {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return len;
}

// ---------------------------------------------------------------------------
// More shared helpers. Same convention: drawn around their own origin.
// ---------------------------------------------------------------------------

/** Deterministic PRNG (mulberry32). Use instead of Math.random so seek(t) is repeatable. */
export function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rough text width for layout (no DOM measuring: fonts may not be loaded at build time). */
export function textWidth(str, size) {
  return String(str).length * size * 0.54;
}

/** A path element prepared for a stroke-draw tween: animate strokeDashoffset to 0.
 *  len defaults to the measured length (the stage is in the DOM while scenes build). */
export function drawable(node, len = node.getTotalLength() + 2) {
  // The extra gap and offset keep every dash clear of the path while hidden; a dash ending
  // exactly at the start would show as a dot with round linecaps.
  node.setAttribute('stroke-dasharray', `${len} ${len + 2}`);
  node.setAttribute('stroke-dashoffset', len + 1);
  return node;
}

/** Rounded panel. Origin at centre. */
export function panel(parent, { w, h, fill = theme.bgSoft, stroke = theme.inkFaint, sw = 2, rx = 18 } = {}) {
  return el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx, fill, stroke, 'stroke-width': sw }, parent);
}

/** Pill-shaped label. Origin at centre. */
export function pill(parent, label, { size = 26, fill = theme.bgSoft, color = theme.ink, stroke = 'none', pad = 22, weight = 600 } = {}) {
  const g = group(parent);
  const w = textWidth(label, size) + pad * 2;
  const h = size * 1.7;
  el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: h / 2, fill, stroke, 'stroke-width': 3 }, g);
  text(g, label, { y: size * 0.35, size, fill: color, 'font-weight': weight });
  g.dataset.w = String(w);
  return g;
}

/** Caption with an accent underline that draws in. Returns { g, line }. Origin at text baseline centre. */
export function caption(parent, str, { size = 46, color = theme.ink, maxChars = 0, underline = true } = {}) {
  const g = group(parent);
  const lines = maxChars ? Math.ceil(str.length / maxChars) : 1;
  text(g, str, { size, fill: color, 'font-weight': 700, maxChars });
  let line = null;
  if (underline) {
    const w = Math.min(textWidth(str, size), maxChars ? textWidth('x'.repeat(maxChars), size) : 1e9) * 0.6;
    line = el('rect', { x: -w / 2, y: size * 0.45 + (lines - 1) * size * 1.25, width: w, height: 8, rx: 4, fill: theme.accent }, g);
  }
  return { g, line };
}

/** Tick mark path. Returns the path (prepared for a draw tween). Origin at centre. */
export function tick(parent, { size = 60, color = theme.ink, width = 10 } = {}) {
  const pts = [[-size * 0.5, 0], [-size * 0.15, size * 0.35], [size * 0.5, -size * 0.4]];
  const p = el('polyline', { points: pts.map((q) => q.join(',')).join(' '), fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
  return drawable(p, polylineLength(pts) + 2);
}

/** Straight strike-through line, prepared for a draw tween. */
export function strike(parent, { w = 200, color = theme.accent, width = 8 } = {}) {
  const p = el('line', { x1: -w / 2, y1: 0, x2: w / 2, y2: 0, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, parent);
  return drawable(p, w + 2);
}

/** Arrow from (x1,y1) to (x2,y2). Returns { g, line, head }: draw line, then fade head. */
export function arrow(parent, x1, y1, x2, y2, { color = theme.inkSoft, width = 5, headSize = 16, curve = 0 } = {}) {
  const g = group(parent);
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const ex = x2 - Math.cos(ang) * headSize * 0.6;
  const ey = y2 - Math.sin(ang) * headSize * 0.6;
  let d;
  let len;
  if (curve) {
    const mx = (x1 + ex) / 2 - Math.sin(ang) * curve;
    const my = (y1 + ey) / 2 + Math.cos(ang) * curve;
    d = `M${x1} ${y1} Q${mx} ${my} ${ex} ${ey}`;
    len = Math.hypot(mx - x1, my - y1) + Math.hypot(ex - mx, ey - my);
  } else {
    d = `M${x1} ${y1} L${ex} ${ey}`;
    len = Math.hypot(ex - x1, ey - y1);
  }
  const line = drawable(el('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, g), len + 2);
  const hx = x2;
  const hy = y2;
  const a1 = ang + Math.PI * 0.82;
  const a2 = ang - Math.PI * 0.82;
  const head = el('path', {
    d: `M${hx} ${hy} L${hx + Math.cos(a1) * headSize} ${hy + Math.sin(a1) * headSize} L${hx + Math.cos(a2) * headSize} ${hy + Math.sin(a2) * headSize} Z`,
    fill: color,
  }, g);
  gsap.set(head, { opacity: 0 });
  return { g, line, head };
}

/** Water drop. Origin at the drop's bottom point. */
export function drop(parent, { size = 40, color = theme.ink } = {}) {
  const s = size;
  return el('path', { d: `M0 ${-s * 1.6} C${s * 0.15} ${-s * 1.1} ${s * 0.75} ${-s * 0.75} ${s * 0.75} ${-s * 0.35} A${s * 0.75} ${s * 0.75} 0 1 1 ${-s * 0.75} ${-s * 0.35} C${-s * 0.75} ${-s * 0.75} ${-s * 0.15} ${-s * 1.1} 0 ${-s * 1.6} Z`, fill: color }, parent);
}

/** A little chart on a card (the analyst's output). Origin at centre, 150×110. */
export function chartCard(parent) {
  const g = group(parent);
  el('rect', { x: -75, y: -55, width: 150, height: 110, rx: 10, fill: theme.ink }, g);
  const heights = [30, 46, 38, 62, 74];
  heights.forEach((v, i) => el('rect', { x: -56 + i * 24, y: 40 - v, width: 16, height: v, rx: 3, fill: i === 4 ? theme.accent : theme.bg }, g));
  return g;
}

/** Tank (a System Dynamics stock): outline + fill rect. Origin at bottom centre. Animate fill's scaleY. */
export function tank(parent, { w = 120, h = 150, color = theme.series[0], level = 0.3 } = {}) {
  const g = group(parent);
  el('rect', { x: -w / 2, y: -h, width: w, height: h, rx: 12, fill: theme.bgDeep }, g);
  const fill = el('rect', { x: -w / 2 + 6, y: -h + 6, width: w - 12, height: h - 12, rx: 8, fill: color }, g);
  gsap.set(fill, { scaleY: level, transformOrigin: '50% 100%' });
  el('rect', { x: -w / 2, y: -h, width: w, height: h, rx: 12, fill: 'none', stroke: theme.ink, 'stroke-width': 5 }, g);
  return { g, fill };
}

/** Horizontal slider. Origin at the track's left end. Returns { g, knob, bar } (move knob with x, scale bar with scaleX). */
export function slider(parent, label, { w = 420, value = 0.5, color = theme.accent } = {}) {
  const g = group(parent);
  text(g, label, { x: 0, y: -30, size: 28, anchor: 'start', fill: theme.ink, 'font-weight': 600 });
  el('rect', { x: 0, y: -6, width: w, height: 12, rx: 6, fill: theme.bgDeep }, g);
  const bar = el('rect', { x: 0, y: -6, width: w, height: 12, rx: 6, fill: color }, g);
  gsap.set(bar, { scaleX: value, transformOrigin: '0% 50%' });
  const knobPos = group(g, { transform: `translate(0, 0)` });
  const knob = group(knobPos);
  el('circle', { cx: 0, cy: 0, r: 20, fill: theme.ink, stroke: color, 'stroke-width': 6 }, knob);
  gsap.set(knob, { x: w * value });
  return { g, knob, bar, w };
}

/** Audio waveform bars. Origin at centre. Returns { g, bars }. */
export function waveform(parent, { n = 36, w = 520, h = 140, color = theme.ink, seed = 7 } = {}) {
  const g = group(parent);
  const rnd = seeded(seed);
  const bw = w / n;
  const bars = Array.from({ length: n }, (_, i) => {
    const env = Math.sin(((i + 0.5) / n) * Math.PI);
    const bh = Math.max(10, h * env * (0.35 + 0.65 * rnd()));
    const b = el('rect', { x: -w / 2 + i * bw + bw * 0.2, y: -bh / 2, width: bw * 0.6, height: bh, rx: bw * 0.3, fill: color }, g);
    gsap.set(b, { transformOrigin: '50% 50%' });
    return b;
  });
  return { g, bars };
}

/** Video player frame. Origin at centre. Returns { g, screen, progress }. */
export function videoFrame(parent, { w = 560, h = 340 } = {}) {
  const g = group(parent);
  el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 16, fill: theme.ink }, g);
  const screen = el('rect', { x: -w / 2 + 14, y: -h / 2 + 14, width: w - 28, height: h - 70, rx: 8, fill: theme.bgDeep }, g);
  el('rect', { x: -w / 2 + 70, y: h / 2 - 34, width: w - 100, height: 10, rx: 5, fill: theme.inkSoft }, g);
  const progress = el('rect', { x: -w / 2 + 70, y: h / 2 - 34, width: w - 100, height: 10, rx: 5, fill: theme.accent }, g);
  gsap.set(progress, { scaleX: 0, transformOrigin: '0% 50%' });
  el('path', { d: `M${-w / 2 + 28} ${h / 2 - 42} l20 13 l-20 13 Z`, fill: theme.bg }, g);
  return { g, screen, progress };
}

/** Speech or thought bubble with text. Origin at the tail tip. */
export function bubble(parent, str, { size = 30, thought = false, fill = theme.ink, color = theme.bg, dx = 40 } = {}) {
  const g = group(parent);
  const h = size * 2;
  const w = Math.max(textWidth(str, size) + 50, h * 1.5);
  const bx = dx - 20;
  const by = -h - 40;
  const rx = thought ? h / 2 : 16;
  if (thought) {
    el('circle', { cx: 6, cy: -10, r: 7, fill }, g);
    el('circle', { cx: 18, cy: -28, r: 11, fill }, g);
  } else {
    // The tail's base stays on the straight part of the box's bottom edge (clear of the rounded corners), and
    // tucks a little way inside the box so no seam or corner shows where they join.
    const x1 = bx + rx;
    const x2 = Math.min(x1 + 36, bx + w - rx);
    el('path', { d: `M0 0 L${x1} ${by + h - 8} L${x2} ${by + h - 8} Z`, fill }, g);
  }
  el('rect', { x: bx, y: by, width: w, height: h, rx, fill }, g);
  text(g, str, { x: bx + w / 2, y: by + h / 2 + size * 0.35, size, fill: color, 'font-weight': 600 });
  return g;
}

/** Simple laptop / call screen. Origin at centre of the screen. */
export function laptop(parent, { w = 900, h = 540 } = {}) {
  const g = group(parent);
  el('rect', { x: -w / 2 - 22, y: -h / 2 - 22, width: w + 44, height: h + 44, rx: 22, fill: theme.inkFaint }, g);
  const screen = el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 8, fill: theme.bgDeep }, g);
  el('path', { d: `M${-w / 2 - 80} ${h / 2 + 22} L${w / 2 + 80} ${h / 2 + 22} L${w / 2 + 40} ${h / 2 + 52} L${-w / 2 - 40} ${h / 2 + 52} Z`, fill: theme.inkSoft }, g);
  return { g, screen };
}
