// Scene 5: Journey. A person walks from the GP to the hospital, joins a queue, and goes home.
// Shows walk(): a smooth glide in NIHR and Exeter, a stepped, frame-by-frame walk in HSMA.
// buildPortrait: the vertical version (only needed when project.config.js formats includes 'portrait').

import gsap from 'gsap';
import { group, centre } from '../engine/svg.js';
import { theme } from '../theme.js';
import { card, label, rule, person, walk } from '../lib/devices.js';
import { fadeIn, popIn } from '../lib/anim.js';
import { icon } from '../lib/icons.js';
import { stack } from '../lib/stack.js';

const STATIONS = [
  { name: 'GP', icon: 'medical_services' },
  { name: 'Hospital', icon: 'local_hospital' },
  { name: 'Home', icon: 'home' },
];

/**
 * The whole scene, placed by L: the stations' x positions, height and size, the floor, the people's size, where
 * the first person queues, the queue's spacing, and the check mark at home.
 */
function draw({ root, tl, cue }, L) {
  const [gpX, , homeX] = L.stationX;
  const S = L.station;
  STATIONS.forEach((s, i) => {
    const g = group(group(root, { transform: `translate(${L.stationX[i]}, ${L.stationY})` }));
    card(g, { w: S.w, h: S.h, accent: theme.series[i] });
    icon(group(g, { transform: 'translate(0, -30)' }), s.icon, { size: S.iconSize, color: theme.series[i] });
    label(g, s.name, { y: S.labelY, size: S.labelSize });
    fadeIn(tl, g, cue('journey'), { y: 20 });
  });

  const floor = group(root, { transform: `translate(${L.floorX}, ${L.floorY + 14})` });
  const line = rule(floor, { w: L.floorW });
  gsap.set(line, { scaleX: 0, ...centre });
  tl.to(line, { scaleX: 1, duration: 0.8, ease: 'power2.out' }, cue('journey'));

  const make = (color, x) => {
    const pos = group(root, { transform: `translate(0, ${L.floorY})` });
    const p = person(pos, { color, scale: L.personScale, glow: false });
    gsap.set(p.g, { x, y: 0 });
    return p;
  };

  // The first person walks from the GP to the front of the queue.
  const hero = make(theme.series[0], gpX);
  popIn(tl, hero.g, cue('journey'), { from: 0.4 });
  walk(tl, hero, { at: cue('journey') + 0.5, dur: 1.5, x0: gpX, y0: 0, x1: L.front, y1: 0 });

  // Four more arrive and wait behind.
  const slots = [1, 2, 3, 4].map((k) => L.front - k * L.gap);
  const queue = slots.map((x, k) => {
    const p = make(theme.series[(k + 1) % theme.series.length], gpX);
    popIn(tl, p.g, cue('queue') + k * 0.4, { from: 0.4 });
    walk(tl, p, { at: cue('queue') + k * 0.4 + 0.3, dur: 1.0 + k * 0.25, x0: gpX, y0: 0, x1: x, y1: 0 });
    return p;
  });

  // The first person goes home; the queue moves up one place.
  walk(tl, hero, { at: cue('home'), dur: 1.6, x0: L.front, y0: 0, x1: homeX, y1: 0 });
  queue.forEach((p, k) => {
    walk(tl, p, { at: cue('home') + 0.5 + k * 0.2, dur: 0.5, x0: slots[k], y0: 0, x1: slots[k] + L.gap, y1: 0 });
  });

  const done = group(root, { transform: `translate(${homeX}, ${L.checkY})` });
  icon(done, 'check_circle', { size: 80, color: theme.series[2] });
  popIn(tl, done, cue('home') + 1.7);
}

export default {
  background: 'main',
  holds: { home: 2.6 },
  tail: 0.6,

  // Three stations across the top, the walk along a floor below them.
  build(ctx) {
    draw(ctx, {
      stationX: [380, 960, 1540], stationY: 400,
      station: { w: 340, h: 260, iconSize: 110, labelY: 90, labelSize: 38 },
      floorX: 960, floorY: 900, floorW: 1500, personScale: 0.7,
      front: 900, gap: 110, checkY: 640,
    });
  },

  // Vertical: the same, with narrower stations to fit across the frame, and a shorter walk.
  buildPortrait(ctx) {
    const box = ctx.frame.content;
    const w = 280;
    const stationX = [box.x + w / 2, box.cx, box.x + box.w - w / 2];
    // The stations, the tick that appears over home, and the people on the floor (240 px tall, plus the floor rule).
    const [stations, check, people] = stack(box, [250, 80, 254], { gap: [100, 80] });
    draw(ctx, {
      stationX, stationY: stations.cy,
      station: { w, h: 250, iconSize: 100, labelY: 88, labelSize: 44 },
      floorX: box.cx, floorY: people.top + 240, floorW: box.w, personScale: 0.8,
      front: box.cx - 30, gap: 80, checkY: check.cy,
    });
  },
};
