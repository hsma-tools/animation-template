// The shared theme state. Kept apart from theme.js so the brand modules and the helpers in src/lib can read the
// theme without importing the brand registry (which imports them): theme.js -> brands -> themeState, no cycle.

export const theme = {}; // the live tokens; replaced in place by setBrand (src/theme.js)
export const state = { brand: null, bgMode: 'single' };
export const brand = () => state.brand;
