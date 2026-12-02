// Scene 5: Journey. A person walks from the GP to the hospital, joins a queue, and goes home.
// Shows walk(): a smooth glide in NIHR and Exeter, a stepped, frame-by-frame walk in HSMA.

import gsap from 'gsap';
import { group, centre } from '../engine/svg.js';
import { theme } from '../theme.js';
import { card, label, rule, person, walk } from '../lib/devices.js';
import { fadeIn, popIn } from '../lib/anim.js';
import { icon } from '../lib/icons.js';

export default {
  background: 'main',
  holds: { home: 2.6 },
  tail: 0.6,

  build({ root, tl, cue }) {
    const stations = [
      { x: 380, name: 'GP', icon: 'medical_services' },
      { x: 960, name: 'Hospital', icon: 'local_hospital' },
      { x: 1540, name: 'Home', icon: 'home' },
    ];
    stations.forEach((s, i) => {
      const g = group(group(root, { transform: `translate(${s.x}, 400)` }));
      card(g, { w: 340, h: 260, accent: theme.series[i] });
      icon(group(g, { transform: 'translate(0, -30)' }), s.icon, { size: 110, color: theme.series[i] });
      label(g, s.name, { y: 90, size: 38 });
      fadeIn(tl, g, cue('journey'), { y: 20 });
    });

    const floorY = 900;
    const floor = group(root, { transform: `translate(960, ${floorY + 14})` });
    const line = rule(floor, { w: 1500 });
    gsap.set(line, { scaleX: 0, ...centre });
    tl.to(line, { scaleX: 1, duration: 0.8, ease: 'power2.out' }, cue('journey'));

    const scale = 0.7;
    const make = (color, x) => {
      const pos = group(root, { transform: `translate(0, ${floorY})` });
      const p = person(pos, { color, scale, glow: false });
      gsap.set(p.g, { x, y: 0 });
      return p;
    };

    // The first person walks from the GP to the front of the queue.
    const hero = make(theme.series[0], 380);
    popIn(tl, hero.g, cue('journey'), { from: 0.4 });
    walk(tl, hero, { at: cue('journey') + 0.5, dur: 1.5, x0: 380, y0: 0, x1: 900, y1: 0 });

    // Four more arrive and wait behind.
    const slots = [790, 680, 570, 460];
    const queue = slots.map((x, k) => {
      const p = make(theme.series[(k + 1) % theme.series.length], 380);
      popIn(tl, p.g, cue('queue') + k * 0.4, { from: 0.4 });
      walk(tl, p, { at: cue('queue') + k * 0.4 + 0.3, dur: 1.0 + k * 0.25, x0: 380, y0: 0, x1: x, y1: 0 });
      return p;
    });

    // The first person goes home; the queue moves up one place.
    walk(tl, hero, { at: cue('home'), dur: 1.6, x0: 900, y0: 0, x1: 1540, y1: 0 });
    queue.forEach((p, k) => {
      walk(tl, p, { at: cue('home') + 0.5 + k * 0.2, dur: 0.5, x0: slots[k], y0: 0, x1: slots[k] + 110, y1: 0 });
    });

    const done = group(root, { transform: 'translate(1540, 640)' });
    icon(done, 'check_circle', { size: 80, color: theme.series[2] });
    popIn(tl, done, cue('home') + 1.7);
  },
};
