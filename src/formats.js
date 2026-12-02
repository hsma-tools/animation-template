// Output formats: the frame sizes one animation can be rendered at. Plain data with no imports, so the browser, the
// Node tools and Vite can all read it.
//
// The format changes only the picture, never the timing: cues, holds and the audio are the same in every format, so
// one set of recordings gives every version. A project lists the formats it ships in project.config.js (`formats`);
// landscape alone is the default, and portrait is opt-in.
//
// Each format gives scenes (as ctx.frame) and brands (frame() in src/brand-api.js):
//   w, h       the frame size in px (the SVG's user units)
//   safe       the area clear of the platform's own buttons and labels: keep everything that matters inside it
//   content    the safe area less the caption band: where a scene's pictures and text go
//   captions   the caption band, and whether captions are drawn into the picture by default in this format
//   build      the scene module's function that draws the scene in this format. A scene without it is shown as
//              its other format's picture, scaled to fit (letterboxed in portrait, pillarboxed in landscape)
//   fallback   what that scaled stand-in is called, for warnings and npm run status
//   covered    what the platform lays over the picture (portrait's social layout only), for guides: see below
// Portrait's safe, content and caption band depend on the project's portraitLayout (PORTRAIT_LAYOUTS below).
// Rectangles are { x, y, w, h } with cx and cy (their centre) filled in below.

const rect = (x, y, w, h) => ({ x, y, w, h, cx: x + w / 2, cy: y + h / 2 });

export const FORMATS = {
  landscape: {
    name: 'landscape',
    label: '16:9 landscape',
    w: 1920,
    h: 1080,
    build: 'build',
    fallback: 'pillarboxed',
    safe: rect(96, 54, 1728, 972), // 5% margin: title-safe for TV and players
    content: rect(96, 54, 1728, 972), // landscape scenes don't leave room for drawn captions: they are off by default
    captions: { on: false, band: rect(160, 900, 1600, 140), size: 40, maxWords: 13, maxChars: 64 },
    covered: [],
  },
  portrait: {
    name: 'portrait',
    label: '9:16 vertical',
    w: 1080,
    h: 1920,
    build: 'buildPortrait',
    fallback: 'letterboxed',
    // safe, content, captions.band, layout and covered come from the layout in use: see PORTRAIT_LAYOUTS below.
    // Vertical video is mostly watched muted, so captions are drawn into the picture by default.
    captions: { on: true, size: 54, maxWords: 7, maxChars: 26 },
  },
};

// How the vertical frame is used, chosen by portraitLayout in project.config.js (one, or a list to ship both). The content area is the same width in
// both and taller in the centred layout, so a buildPortrait places things from ctx.frame.content and spreads them
// down its height (stack() in src/lib/stack.js), never from fixed y values.
//   label     how the preview's Format menu names it
//   covered   what the app lays over the picture, for the preview's S guides and the contact sheets: never drawn
//             into the video
export const PORTRAIT_LAYOUTS = {
  // For TikTok, Instagram Reels and YouTube Shorts: their own tabs cover the top ~250 px, the account name,
  // description and sound the bottom ~450 px, and their buttons the right-hand edge. The safe area keeps clear of all
  // three (symmetric, so centred things look centred). Watched anywhere else, the bottom looks empty.
  social: {
    label: 'for apps',
    safe: rect(90, 250, 900, 1220),
    content: rect(90, 250, 900, 1040), // ends where the caption band starts
    band: rect(90, 1300, 900, 170),
    covered: [
      { ...rect(0, 0, 1080, 250), label: "the app's tabs" },
      { ...rect(0, 1470, 1080, 450), label: 'the account name, description and sound' },
      { ...rect(990, 250, 90, 1220), label: 'buttons' },
    ],
  },
  // For vertical video watched with nothing laid over it (a website, LinkedIn, a phone's own player, a screen at an
  // event): the picture and captions use the whole height, with even margins (190 px above, 180 below). On TikTok or
  // Reels the app's description would cover its captions.
  centred: {
    label: 'centred',
    safe: rect(90, 190, 900, 1550),
    content: rect(90, 190, 900, 1360),
    band: rect(90, 1570, 900, 170),
    covered: [],
  },
};
export const PORTRAIT_LAYOUT_NAMES = Object.keys(PORTRAIT_LAYOUTS);

/**
 * Use a portrait layout (a key of PORTRAIT_LAYOUTS): fills in FORMATS.portrait's safe, content, captions.band, layout
 * and covered, in place, so everything reading FORMATS sees it. Rebuild the stage afterwards.
 */
export function setPortraitLayout(name) {
  const L = PORTRAIT_LAYOUTS[name];
  if (!L) throw new Error(`Unknown portrait layout "${name}". Layouts: ${PORTRAIT_LAYOUT_NAMES.join(', ')}`);
  const p = FORMATS.portrait;
  Object.assign(p, { layout: name, safe: L.safe, content: L.content, covered: L.covered });
  p.captions.band = L.band;
  return p;
}

/**
 * The portrait layouts a project ships, in order (the first is its default), from project.config.js portraitLayout:
 * one name, or a list such as ['social', 'centred'] for a version of each. Default: ['social'].
 */
export function projectPortraitLayouts(project) {
  const v = project?.portraitLayout;
  const list = Array.isArray(v) ? (v.length ? v : ['social']) : [v ?? 'social'];
  for (const name of list) if (!PORTRAIT_LAYOUTS[name]) throw new Error(`Unknown portraitLayout "${name}" in project.config.js. Layouts: ${PORTRAIT_LAYOUT_NAMES.join(', ')}`);
  return [...new Set(list)];
}

/** The project's default portrait layout: the first in project.config.js portraitLayout. Default: social. */
export function projectPortraitLayout(project) {
  return projectPortraitLayouts(project)[0];
}

setPortraitLayout('social');

export const FORMAT_NAMES = Object.keys(FORMATS);

/** The formats a project ships, in order (the first is its default), from project.config.js. Default: landscape only. */
export function projectFormats(project) {
  const list = project?.formats?.length ? project.formats : ['landscape'];
  for (const f of list) if (!FORMATS[f]) throw new Error(`Unknown format "${f}" in project.config.js formats. Formats: ${FORMAT_NAMES.join(', ')}`);
  return list;
}

/** True when the project ships a vertical version (portrait is in project.config.js formats). */
export function portraitEnabled(project) {
  return projectFormats(project).includes('portrait');
}

/** The scenes (ids, from narration.js) that have no build of their own for a format: shown scaled from the other. */
export function missingBuilds(scenes, sceneModules, format) {
  const key = FORMATS[format].build;
  return scenes.filter((s) => !sceneModules[s.id]?.[key]).map((s) => s.id);
}
