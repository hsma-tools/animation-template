// What a brand may use from the engine. Brand modules (src/brands/demo/, src/brands/paper/ and the brand pack in brands/) import
// from here and nowhere else in src/, so the engine can change its insides without breaking a pack.
//
// Bump BRAND_API_VERSION when something here changes in a way that breaks existing brands. A pack states the
// version it was written for (`requiresBrandApi` in brands/index.js) and gets a warning when they differ.
//
// A brand is an object { name, label, tokens, surfaces, backgrounds, devices, fontFaces, fontsToLoad,
// captionFont, logos, iconSet? }: see src/brands/demo/index.js for a complete, commented one.

export const BRAND_API_VERSION = 1;

export { default as gsap } from 'gsap';
// W and H are the active format's frame size (1920×1080, or 1080×1920 for a vertical version): read them when
// drawing, not at module top. frame() gives the whole format: { name, w, h, safe, content, captions } (src/formats.js).
export { el, group, text, W, H, frame } from './engine/svg.js';
export { theme, brand } from './themeState.js';
export { glowFilter, textWidth, person, bust, bustSquare, walkCycle } from './lib/shapes.js';
