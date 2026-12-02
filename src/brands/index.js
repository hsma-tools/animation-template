// Brand registry: the built-in brands, plus any in the brand pack (brands/, see tools/brand-pack.mjs).
// Nothing here touches the DOM at import time, so the Node tools can import it.

import nihr from './nihr/index.js';
import hsma from './hsma/index.js';
import exeter from './exeter/index.js';
import demo from './demo/index.js';
import * as pack from './pack.generated.js';
import { BRAND_API_VERSION } from '../brand-api.js';

if (pack.installed && pack.requiresBrandApi !== BRAND_API_VERSION) {
  console.warn(`The brand pack in brands/ was written for brand API ${pack.requiresBrandApi}, but the engine is at ${BRAND_API_VERSION} (src/brand-api.js). Brands may not draw correctly.`);
}

export const brands = { ...pack.brands, nihr, hsma, exeter, demo };

/** True when the brand pack (brands/) is installed. */
export const packInstalled = pack.installed;

/** An Error for an unknown brand name, saying how to get the pack when that is the likely cause. */
export function unknownBrand(name) {
  const known = `Brands: ${Object.keys(brands).join(', ')}`;
  if (packInstalled) return new Error(`Unknown brand "${name}". ${known}`);
  return new Error(`Unknown brand "${name}". ${known}. Other brands come from the brand pack in brands/, which isn't installed: run git submodule update --init brands`);
}

/** Background modes (project.config.js `background`, ?bg=, --bg): one colour, vary among dark, vary dark and light. */
export const BG_MODES = ['single', 'dark', 'mixed'];
/** What a scene can ask for (`background:` in the scene module). Each brand maps these to its surfaces. */
export const BG_ROLES = ['main', 'section', 'emphasis', 'calm'];

/** Every font the animation may use, as document.fonts.load() strings, so renders never start early. */
export const allFontsToLoad = [...new Set(Object.values(brands).flatMap((b) => b.fontsToLoad))];
