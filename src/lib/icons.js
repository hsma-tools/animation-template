// Icons. Two sources, both usable from any scene:
//
//   icon(parent, 'school')            a Google Material Symbol: vector, so it can take any colour and be drawn on.
//                                     Add more with `npm run icon -- add <name>` (see tools/icons.mjs).
//   icon(parent, 'nihr:school')       an NIHR brand-toolkit icon (a PNG, so it can only fade and scale). The name is
//                                     a friendly name from src/brands/nihr/toolkit-names.js, or an id like 'icon-17'.
//                                     Needs `npm run extract:nihr` to have been run.
//
// The default NIHR colourway follows the background surface (theme.iconSet): coral-white on dark, navy-coral on light.
// Origin at centre. `size` is the icon's box in px. Returns the group.

import { el, group } from '../engine/svg.js';
import { theme } from '../themeState.js';
import { materialIcons } from '../brands/icons/material.js';
import { toolkit } from '../brands/nihr/toolkit.js';
import { iconNames, defaultSet } from '../brands/nihr/toolkit-names.js';

export function icon(parent, name, { size = 96, color = theme.ink, set = theme.iconSet ?? defaultSet } = {}) {
  const g = group(parent);
  if (name.startsWith('nihr:')) {
    const id = iconNames[name.slice(5)] || name.slice(5);
    const I = toolkit.icons[set]?.[id];
    if (!I) throw new Error(`No NIHR toolkit icon "${name}" in set "${set}". Run npm run extract:nihr and see reference/toolkit-contact-sheet.html.`);
    el('image', { href: I.url, x: -size / 2, y: -size / 2, width: size, height: size }, g);
    return g;
  }
  const M = materialIcons[name];
  if (!M) throw new Error(`No Material icon "${name}". Add it with: npm run icon -- add ${name}`);
  const [x, y, w, h] = M.viewBox.split(' ').map(Number);
  el('path', { d: M.d, fill: color, transform: `scale(${size / w}) translate(${-x - w / 2}, ${-y - h / 2})` }, g);
  return g;
}

export const materialIconNames = () => Object.keys(materialIcons);
