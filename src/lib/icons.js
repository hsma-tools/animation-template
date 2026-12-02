// Icons. Two sources, both usable from any scene:
//
//   icon(parent, 'school')            a Google Material Symbol: vector, so it can take any colour and be drawn on.
//                                     Add more with `npm run icon -- add <name>` (see tools/icons.mjs).
//   icon(parent, 'set:school')        an icon from a brand's own icon set (`iconSet` in the brand's index.js; the
//                                     prefix is its iconSet.prefix). Brand icons are PNGs, so they can only fade
//                                     and scale. The name is a friendly name from the set's `names`, or an id.
//                                     Works whatever the active brand is, as long as that brand is installed.
//
// A brand set's colourway follows the background surface (theme.iconSet), or the set's defaultSet.
// Origin at centre. `size` is the icon's box in px. Returns the group.

import { el, group } from '../engine/svg.js';
import { theme } from '../themeState.js';
import { materialIcons } from '../brands/icons/material.js';
import { brands, packInstalled } from '../brands/index.js';

/** Brand icon sets by prefix. */
const iconSets = Object.fromEntries(Object.values(brands).filter((b) => b.iconSet).map((b) => [b.iconSet.prefix, b.iconSet]));

export function icon(parent, name, { size = 96, color = theme.ink, set } = {}) {
  const g = group(parent);
  const colon = name.indexOf(':');
  if (colon > 0) {
    const prefix = name.slice(0, colon);
    const S = iconSets[prefix];
    if (!S) {
      const hint = packInstalled ? '' : " Brand icons come from the brand pack in brands/, which isn't installed.";
      throw new Error(`No icon set "${prefix}" for icon "${name}". Sets: ${Object.keys(iconSets).join(', ') || '(none)'}.${hint}`);
    }
    const s = set ?? theme.iconSet ?? S.defaultSet;
    const ref = name.slice(colon + 1);
    const id = S.names[ref] || ref;
    const I = S.icons[s]?.[id];
    if (!I) throw new Error(`No ${prefix} icon "${name}" in set "${s}".${S.hint ? ` ${S.hint}` : ''}`);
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
