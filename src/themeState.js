// The shared theme state. Kept apart from theme.js so the brand modules and the helpers in src/lib can read the
// theme without importing the brand registry (which imports them): theme.js -> brands -> themeState, no cycle.

export const theme = {}; // the live tokens; replaced in place by setBrand (src/theme.js)
// motion: the motion feel (src/lib/feel.js). opener: an opening style that overrides the one a scene asks for
// (src/lib/openers.js), set only to compare openings (?opener=, --opener); null otherwise.
export const state = { brand: null, bgMode: 'single', motion: 'steady', opener: null };
export const brand = () => state.brand;
