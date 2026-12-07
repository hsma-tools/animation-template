// npm run frames -- --scene 2                stills of scene 2 in every installed brand, in the project's background mode and in mixed
// npm run frames -- --scene 2,3 --brand demo  some scenes, one brand
// npm run frames -- --scene all --bg dark     every scene, one background mode
// npm run frames -- --scene 2 --format portrait   the vertical version only
// Options: --brand <name>[,<name>]|all (default all: every installed brand)  --bg single,dark,mixed (default: the project's mode + mixed)
//          --format landscape,portrait (default: the formats in project.config.js)
//          --layout social,centred (portrait: default every layout in the project's portraitLayout; any but the
//          first adds -<layout> to the names)
//          --music <file name in assets/music/>|none (default: the track in src/music.js; a scene that shows its credit follows it)
//          --motion steady|calm|snappy|playful (default: the project's `motion`; another adds -motion-<name> to the names)
//          --opener centred|split|words|wipe|hook|frame|cold   try another opening in every opener() call (adds -opener-<name>)
//          --browser "C:\path\to\chrome.exe"
//
// For checking a scene without rendering a video: one still a little after each cue fires (once its
// animation has settled), and one near the end of the scene. Writes, for each scene, brand, mode, format and layout:
//   out/frames/<scene>/<brand>-<bg>[-portrait[-<layout>]]/<nn>-<cue>.png   full-size stills
//   out/frames/<scene>/<brand>-<bg>[-portrait[-<layout>]].png              a labelled contact sheet of them
// Uses the same render page as `npm run render`, so a still matches the rendered frame exactly. The portrait contact
// sheet draws the safe area (pink) and the content area (blue) over each still, and in the social layout shades what
// the app lays over the picture; the stills themselves are clean.

import './brand-pack.mjs'; // first: writes src/brands/pack.generated.js, which the brand registry imports
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './manifest.mjs';
import { startRenderer, openRenderPage } from './browser.mjs';

const SETTLE = 1.2; // seconds after a cue: most entrances finish within this
const END_GAP = 0.8; // the closing still, this long before the scene ends

const { project } = await import(pathToFileURL(path.join(ROOT, 'project.config.js')).href);
const { brands, BG_MODES, unknownBrand } = await import(pathToFileURL(path.join(ROOT, 'src/brands/index.js')).href);
const { fmtTime } = await import(pathToFileURL(path.join(ROOT, 'src/engine/layout.js')).href);
const { FORMATS, FORMAT_NAMES, projectFormats, PORTRAIT_LAYOUTS, PORTRAIT_LAYOUT_NAMES, projectPortraitLayouts, setPortraitLayout } = await import(pathToFileURL(path.join(ROOT, 'src/formats.js')).href);
const { MOTION_NAMES } = await import(pathToFileURL(path.join(ROOT, 'src/lib/feel.js')).href);
const { OPENERS } = await import(pathToFileURL(path.join(ROOT, 'src/lib/openers.js')).href);

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

const sceneArg = opt('scene');
if (!sceneArg) {
  console.log('Usage: npm run frames -- --scene 2   (or 2,3 or s02 or all). See the top of tools/frames.mjs.');
  process.exit(1);
}
const brandArg = opt('brand', 'all');
const brandList = brandArg === 'all' ? Object.keys(brands) : list(brandArg);
for (const b of brandList) if (!brands[b]) throw unknownBrand(b);
const projectBg = project.background ?? 'single';
const bgList = opt('bg') ? list(opt('bg')) : [...new Set([projectBg, 'mixed'])];
for (const m of bgList) if (!BG_MODES.includes(m)) throw new Error(`Unknown background mode "${m}". Modes: ${BG_MODES.join(', ')}`);
const formatList = opt('format') ? list(opt('format')) : projectFormats(project);
for (const f of formatList) if (!FORMATS[f]) throw new Error(`Unknown format "${f}". Formats: ${FORMAT_NAMES.join(', ')}`);
const projectLayout = projectPortraitLayouts(project)[0];
const layoutList = opt('layout') ? list(opt('layout')) : projectPortraitLayouts(project);
for (const l of layoutList) if (!PORTRAIT_LAYOUTS[l]) throw new Error(`Unknown layout "${l}". Layouts: ${PORTRAIT_LAYOUT_NAMES.join(', ')}`);
const projectMotion = project.motion ?? 'steady';
const motion = opt('motion', projectMotion);
if (!MOTION_NAMES.includes(motion)) throw new Error(`Unknown motion feel "${motion}". Feels: ${MOTION_NAMES.join(', ')}`);
const openerArg = opt('opener');
if (openerArg && !OPENERS.includes(openerArg)) throw new Error(`Unknown opener "${openerArg}". Openers: ${OPENERS.join(', ')}`);
/** Added to every name in out/frames/ when the motion feel or the opening isn't the project's own. */
const trySuffix = (motion === projectMotion ? '' : `-motion-${motion}`) + (openerArg ? `-opener-${openerArg}` : '');
/** Each format to take, with its layout: portrait once per layout. */
const versions = formatList.flatMap((format) => (format === 'portrait' ? layoutList.map((layout) => ({ format, layout })) : [{ format, layout: null }]));
/** The variant's name in out/frames/: landscape keeps the plain <brand>-<bg>; a portrait layout other than the project's first adds its name. */
const variant = (brand, bg, format, layout) =>
  `${brand}-${bg}${format === 'landscape' ? '' : `-${format}`}${layout && layout !== projectLayout ? `-${layout}` : ''}${trySuffix}`;

/** Contact sheet layout per format: cell size and columns. */
const SHEET = {
  landscape: { cw: 640, ch: 360, cols: 3, guides: false },
  portrait: { cw: 300, ch: 533, cols: 5, guides: true },
};

/** The stills for one scene: [{ label, t }] in time order. */
function shotsFor(scene, cues) {
  const inScene = Object.entries(cues)
    .filter(([, t]) => t >= scene.start && t < scene.end)
    .sort((a, b) => a[1] - b[1]);
  const shots = inScene.map(([name, t]) => ({ label: name, cue: t, t: Math.min(t + SETTLE, scene.end - 0.05) }));
  const endT = Math.max(scene.start, scene.end - END_GAP);
  if (!shots.length || endT - shots[shots.length - 1].t > 0.3) shots.push({ label: 'end', cue: null, t: endT });
  return shots;
}

/** A guide box over a still, in % of the frame. */
function guideBox(b, f, cls) {
  const pc = (v, of) => `${((v / of) * 100).toFixed(3)}%`;
  return `<div class="${cls}" style="left:${pc(b.x, f.w)};top:${pc(b.y, f.h)};width:${pc(b.w, f.w)};height:${pc(b.h, f.h)}"></div>`;
}

function sheetHtml(title, shots, format) {
  const { cw, ch, cols, guides } = SHEET[format];
  const f = FORMATS[format];
  const overlay = guides
    ? f.covered.map((c) => guideBox(c, f, 'covered')).join('') + guideBox(f.captions.band, f, 'band') + guideBox(f.content, f, 'content') + guideBox(f.safe, f, 'safe')
    : '';
  const cells = shots
    .map(
      (s, i) => `<figure><div class="still"><img src="data:image/png;base64,${s.png.toString('base64')}">${overlay}</div><figcaption><b>${i + 1}. ${s.label}</b>` +
        `<span>${s.cue == null ? 'scene end' : `cue ${fmtTime(s.cue)}`} · still ${fmtTime(s.t)}</span></figcaption></figure>`,
    )
    .join('');
  return `<!DOCTYPE html><html><head><style>
    body { margin: 0; padding: 24px; background: #222; color: #eee; font: ${format === 'landscape' ? 18 : 14}px system-ui, sans-serif; width: ${cols * cw + (cols - 1) * 16}px; }
    h1 { font-size: 24px; margin: 0 0 16px; }
    .grid { display: grid; grid-template-columns: repeat(${cols}, ${cw}px); gap: 16px; }
    figure { margin: 0; } .still { position: relative; } img { width: ${cw}px; height: ${ch}px; display: block; outline: 1px solid #555; }
    .still div { position: absolute; box-sizing: border-box; pointer-events: none; }
    .safe { border: 2px dashed #e0459bcc; } .content { border: 1px dashed #3d8bfdcc; } .band { background: #e0459b22; } .covered { background: #0000004d; }
    figcaption { display: flex; justify-content: space-between; gap: 6px; padding: 6px 2px; } span { color: #aaa; }
  </style></head><body><h1>${title}</h1><div class="grid">${cells}</div></body></html>`;
}

const renderer = await startRenderer({ browserPath: opt('browser') });
const sheets = [];
try {
  for (const brand of brandList) {
    for (const bg of bgList) for (const { format, layout } of versions) {
      if (layout) setPortraitLayout(layout); // for the guides drawn on the contact sheets
      const page = await openRenderPage(renderer, { brand, bg, music: opt('music'), format, portraitLayout: layout, motion, opener: openerArg });
      const info = await page.evaluate(() => window.anim.info());
      const wanted =
        sceneArg === 'all'
          ? info.scenes
          : list(sceneArg).map((a) => {
              const id = /^\d+$/.test(a) ? `s${a.padStart(2, '0')}` : a;
              const sc = info.scenes.find((s) => s.id === id);
              if (!sc) throw new Error(`No scene ${a}. Scenes: ${info.scenes.map((s) => s.id).join(', ')}`);
              return sc;
            });
      if (brand === brandList[0] && bg === bgList[0] && (!layout || layout === layoutList[0])) for (const w of info.warnings) console.log(`Warning (${format}): ${w}`);

      for (const scene of wanted) {
        const dir = path.join(ROOT, 'out/frames', scene.id, variant(brand, bg, format, layout));
        fs.rmSync(dir, { recursive: true, force: true }); // out/ is generated; only this variant's old stills go
        fs.mkdirSync(dir, { recursive: true });
        const shots = shotsFor(scene, info.cues);
        for (const [i, s] of shots.entries()) {
          await page.evaluate((t) => window.anim.seek(t), s.t);
          s.png = Buffer.from(await page.screenshot({ type: 'png' }));
          fs.writeFileSync(path.join(dir, `${String(i + 1).padStart(2, '0')}-${s.label}.png`), s.png);
        }
        const sheetPage = await renderer.browser.newPage();
        const { cw, cols } = SHEET[format];
        await sheetPage.setViewport({ width: cols * cw + (cols - 1) * 16 + 48, height: 600 });
        const fmtLabel = format === 'landscape' ? '' : ` · ${FORMATS[format].label}${layout ? ` · ${PORTRAIT_LAYOUTS[layout].label}` : ''}`;
        await sheetPage.setContent(sheetHtml(`${scene.id} ${scene.title} · ${brand} · bg ${bg}${fmtLabel}`, shots, format), { waitUntil: 'load' });
        const sheet = path.join(ROOT, 'out/frames', scene.id, `${variant(brand, bg, format, layout)}.png`);
        await sheetPage.screenshot({ path: sheet, fullPage: true });
        await sheetPage.close();
        sheets.push(path.relative(ROOT, sheet));
        console.log(`${scene.id} ${brand} bg ${bg}${format === 'landscape' ? '' : ` ${format}`}${layout ? ` ${layout}` : ''}: ${shots.length} stills -> ${path.relative(ROOT, sheet)}`);
      }
      await page.close();
    }
  }
} finally {
  await renderer.close();
}
console.log(`\n${sheets.length} contact sheet(s). Look at each one, after the logo and image cues especially.`);
