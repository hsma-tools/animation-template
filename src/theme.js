// The live theme. Scenes and helpers read colours and fonts from `theme`, and never write hex values.
//
// `theme` is ONE object whose values are replaced when the brand changes (setBrand), so it has to be
// read inside build() (or inside a helper called from it), never at the top of a module. Otherwise a
// brand switch in the preview would leave stale colours behind.
//
// The brands themselves are in src/brands/<name>/. Pick the default in project.config.js.

import { project } from '../project.config.js';
import { brands, BG_MODES, BG_ROLES, packInstalled, unknownBrand } from './brands/index.js';
import { theme, state, brand } from './themeState.js';
import { setMotion, MOTIONS } from './lib/feel.js';

export { theme, brand, BG_MODES, BG_ROLES, setMotion };

/** Switch the live theme to a brand (a key of src/brands/index.js `brands`). The caller then rebuilds the stage. */
export function setBrand(name) {
  const b = brands[name];
  if (!b) throw unknownBrand(name);
  state.brand = b;
  applySurface('main');
  return b;
}

/** Background mode: 'single' (one colour), 'dark' (vary among dark surfaces) or 'mixed' (dark and light). */
export function setBackgroundMode(mode) {
  if (!BG_MODES.includes(mode)) throw new Error(`Unknown background mode "${mode}". Modes: ${BG_MODES.join(', ')}`);
  state.bgMode = mode;
}

/** The surface name a background role becomes in the active brand and mode ('main' in single mode). */
export function surfaceFor(role) {
  if (state.bgMode === 'single') return 'main';
  return state.brand.backgrounds?.[state.bgMode]?.[role] ?? 'main';
}

/** The full token set of a surface of the active brand: its tokens with the surface's overrides on top. */
export function surfaceTokens(name) {
  const b = state.brand;
  if (name !== 'main' && !b.surfaces?.[name]) throw new Error(`Brand "${b.name}" has no surface "${name}"`);
  return { ...b.tokens, ...(name === 'main' ? {} : b.surfaces[name]), surface: name };
}

/** Make a surface the live theme (in place, so every module's `theme` sees it). The stage does this per scene. */
export function applySurface(name) {
  const t = surfaceTokens(name);
  for (const k of Object.keys(theme)) delete theme[k];
  Object.assign(theme, t);
  theme.motif = theme.series;
}

const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const fromUrl = params.get('brand');

/** Set when the project's brand isn't available (usually: the brand pack isn't installed), so the demo is used. */
export let brandWarning = null;
if (!brands[project.brand]) {
  brandWarning = packInstalled
    ? `brand "${project.brand}" (project.config.js) not found: showing the demo brand`
    : `brand "${project.brand}" (project.config.js) is not available without the brand pack: showing the demo brand`;
  console.warn(brandWarning);
}
setBrand(brands[fromUrl] ? fromUrl : brands[project.brand] ? project.brand : 'demo');
const bgFromUrl = params.get('bg');
setBackgroundMode(BG_MODES.includes(bgFromUrl) ? bgFromUrl : (project.background ?? 'single'));
// Motion feel (src/lib/feel.js): ?motion=, else project.config.js `motion`. An unknown name in the config fails loudly.
const motionFromUrl = params.get('motion');
setMotion(MOTIONS[motionFromUrl] ? motionFromUrl : (project.motion ?? 'steady'));
// ?opener= overrides the opening style a scene asks for, to compare openings (src/lib/openers.js checks the name).
state.opener = params.get('opener') || null;
