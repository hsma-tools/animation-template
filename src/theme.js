// The live theme. Scenes and helpers read colours and fonts from `theme`, and never write hex values.
//
// `theme` is ONE object whose values are replaced when the brand changes (setBrand), so it has to be
// read inside build() (or inside a helper called from it), never at the top of a module. Otherwise a
// brand switch in the preview would leave stale colours behind.
//
// The brands themselves are in src/brands/<name>/. Pick the default in project.config.js.

import { project } from '../project.config.js';
import { brands } from './brands/index.js';
import { theme, state, brand } from './themeState.js';

export { theme, brand };

/** Switch the live theme to a brand ('nihr' | 'hsma'). The caller then rebuilds the stage. */
export function setBrand(name) {
  const b = brands[name];
  if (!b) throw new Error(`Unknown brand "${name}". Brands: ${Object.keys(brands).join(', ')}`);
  for (const k of Object.keys(theme)) delete theme[k];
  Object.assign(theme, b.tokens);
  theme.motif = theme.series;
  state.brand = b;
  return b;
}

const fromUrl = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('brand') : null;
setBrand(brands[fromUrl] ? fromUrl : project.brand);
