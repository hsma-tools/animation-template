// Scene 6: Meeting. Four video-call tiles, speech bubbles, then one tile becomes a shared screen with a chart.
// buildPortrait: the vertical version (only needed when project.config.js formats includes 'portrait').

import gsap from 'gsap';
import { group, el } from '../engine/svg.js';
import { theme } from '../theme.js';
import { card, label, bust } from '../lib/devices.js';
import { bubble, drawable } from '../lib/shapes.js';
import { fadeIn, popIn, drawIn } from '../lib/anim.js';
import { stack } from '../lib/stack.js';

const NAMES = ['Asha', 'Ben', 'Chen', 'Dee'];
const CHART = [[-440, 130], [-300, 90], [-160, 120], [0, 20], [160, -60], [300, -40], [440, -150]]; // in an 880 × 460 box

/**
 * The whole scene, placed by L: the tiles (where each sits, its size, and where it goes when the screen is shared)
 * and the shared screen (its centre, size, label, and the chart's scale inside it).
 */
function draw({ root, tl, cue }, L) {
  const tiles = NAMES.map((name, i) => {
    const { x: px, y: py } = L.tileAt(i);
    const pos = group(root, { transform: `translate(${px}, ${py})` });
    const g = group(pos);
    card(g, { w: L.tileW, h: L.tileH, accent: theme.series[i] });
    bust(g, { color: theme.series[i], scale: L.bustScale, glow: false }).setAttribute('transform', `translate(0, ${L.tileH / 2 - 10})`);
    label(g, name, { y: L.nameY, size: L.nameSize });
    popIn(tl, g, cue('call') + i * 0.2, { from: 0.8 });

    // A speech bubble that pulses over each tile in turn (see pulses below).
    const b = group(pos, { transform: `translate(${L.bubble.x}, ${L.bubble.y})` });
    bubble(b, '…', { size: 34, thought: false });
    gsap.set(b, { opacity: 0 });
    return { pos, g, px, py, b };
  });

  // The bubbles take turns between 'talk' and 'chart', fitted to that gap so the last one has gone by the time
  // the tiles start to move: twice round when there is time, once when the line is short.
  const talk = cue('talk');
  const chartAt = cue('chart');
  const gap = Math.max(chartAt - talk, 0.4);
  const n = gap >= 3.2 ? 8 : 4;
  const step = gap / n;
  const on = Math.min(Math.max(step * 1.5, 0.35), 0.6);
  for (let k = 0; k < n; k++) {
    const b = tiles[k % tiles.length].b;
    const start = talk + k * step;
    const end = Math.min(start + on, chartAt);
    const fade = Math.min(0.15, (end - start) / 2);
    tl.to(b, { opacity: 1, duration: fade }, start);
    tl.to(b, { opacity: 0, duration: fade }, end - fade);
  }

  // One tile shares its screen: the others shrink out of the way and a chart draws.
  tiles.forEach((t, i) => {
    const to = L.shrunkAt(i);
    tl.to(t.g, { x: to.x - t.px, y: to.y - t.py, scale: L.shrunk, duration: 0.7, ease: 'power2.inOut' }, cue('chart'));
  });

  const screen = group(group(root, { transform: `translate(${L.screen.x}, ${L.screen.y})` }));
  card(screen, { w: L.screen.w, h: L.screen.h, accent: theme.accent });
  label(screen, 'Waiting list', { y: L.screen.labelY, size: L.screen.labelSize, color: theme.inkSoft });
  const chart = L.chartScale === 1 ? screen : group(screen, { transform: `translate(0, ${L.chartY}) scale(${L.chartScale})` });
  el('path', { d: 'M-440 250 V-210 M-440 250 H440', fill: 'none', stroke: theme.inkFaint, 'stroke-width': 4, 'stroke-linecap': 'round' }, chart);
  const line = el('path', { d: 'M' + CHART.map((p) => p.join(' ')).join(' L'), fill: 'none', stroke: theme.accent, 'stroke-width': 10, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, chart);
  drawable(line);
  const end = group(chart, { transform: `translate(${CHART[CHART.length - 1][0]}, ${CHART[CHART.length - 1][1]})` });
  el('circle', { r: 16, fill: theme.accent }, end);
  gsap.set(end, { opacity: 0 });
  fadeIn(tl, screen, cue('chart') + 0.5, { y: 24 });
  drawIn(tl, line, cue('chart') + 1.0, { dur: 1.2 });
  tl.to(end, { opacity: 1, duration: 0.3 }, cue('chart') + 2.2);
}

export default {
  background: 'main',
  holds: { chart: 2.0 },
  tail: 0.6,

  // A 2 × 2 grid of tiles; for the chart they shrink into a column on the left and the screen fills the right.
  build(ctx) {
    draw(ctx, {
      tileAt: (i) => ({ x: 960 + (i % 2 === 0 ? -290 : 290), y: 370 + Math.floor(i / 2) * 370 }),
      tileW: 540, tileH: 320, bustScale: 0.85, nameY: -110, nameSize: 30, bubble: { x: 70, y: -20 },
      shrunkAt: (i) => ({ x: 250, y: 250 + i * 190 }), shrunk: 0.45,
      screen: { x: 1060, y: 540, w: 1100, h: 700, labelY: -280, labelSize: 40 }, chartScale: 1,
    });
  },

  // Vertical: a 2 × 2 grid of smaller tiles; for the chart they shrink into a row along the top, and the screen
  // takes the rest, with the chart scaled to fit.
  buildPortrait(ctx) {
    const box = ctx.frame.content;
    const tileW = 430;
    const tileH = 280;
    const colX = [box.cx - tileW / 2 - 15, box.cx + tileW / 2 + 15];
    const [tilesBlock] = stack(box, [tileH * 2 + 30]); // first the 2 × 2 grid, in the middle of the box
    const rowY = tilesBlock.top + tileH / 2;
    const shrunk = 0.42;
    const rowStep = (box.w - tileW * shrunk) / 3;
    const [row, screen] = stack(box, [tileH * shrunk, 700]); // then the shrunk tiles in a row above the screen
    draw(ctx, {
      tileAt: (i) => ({ x: colX[i % 2], y: rowY + Math.floor(i / 2) * (tileH + 30) }),
      tileW, tileH, bustScale: 0.72, nameY: -tileH / 2 + 50, nameSize: 36, bubble: { x: 60, y: -10 },
      shrunkAt: (i) => ({ x: box.x + (tileW * shrunk) / 2 + i * rowStep, y: row.cy }),
      shrunk,
      screen: { x: box.cx, y: screen.cy, w: box.w, h: 700, labelY: -280, labelSize: 44 },
      chartScale: 0.88,
      chartY: 30,
    });
  },
};
