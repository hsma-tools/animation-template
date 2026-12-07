// npm run site      out/<slug>.mp4 + out/<slug>.srt -> site/, a static page ready for GitHub Pages
// Options: --poster 12.5   time (s) of the frame used as the poster image (default: the closing frame)
//          --brand <name>  package the render made with `npm run render -- --brand <name>` (out/<slug>-<name>.mp4)
//
// The page takes the 16:9 render: in a vertical-first project that is out/<slug>-landscape.mp4 (render it with
// --format landscape). A project that ships only portrait has captions drawn into its default render, so the page takes
// the render made with --captions off, and the default render is the captioned copy.
//
// Does not render. Run `npm run render` first; this only packages the last full render:
//   site/index.html            the page (from tools/site-template.html), with a transcript
//   site/<slug>.mp4             the clean video, with <slug>.vtt as a caption track viewers can switch off
//   site/<slug>-captioned.mp4   the same video with the captions burned in, for sharing elsewhere
//   site/<slug>.srt, .vtt      caption files
//   site/poster.jpg, fonts/, .nojekyll
// See docs/guide/sharing.md for how to put site/ online.

import './brand-pack.mjs'; // first: writes src/brands/pack.generated.js, which the brand registry imports
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import { ROOT, MANIFEST, loadScript } from './manifest.mjs';

const { srtToVtt } = await import(pathToFileURL(path.join(ROOT, 'src/engine/captions.js')).href);
const { teleprompterText, stripEmphasis } = await import(pathToFileURL(path.join(ROOT, 'src/script/text.js')).href);
const { project } = await import(pathToFileURL(path.join(ROOT, 'project.config.js')).href);
const { FORMATS, projectFormats } = await import(pathToFileURL(path.join(ROOT, 'src/formats.js')).href);
const { brands, unknownBrand } = await import(pathToFileURL(path.join(ROOT, 'src/brands/index.js')).href);
const { resolveMusicFile, trackSettings } = await import(pathToFileURL(path.join(ROOT, 'src/engine/music.js')).href);
const { renderStem } = await import(pathToFileURL(path.join(ROOT, 'tools/out-name.mjs')).href);

// Page wording comes from project.config.js (site.heading, site.description, site.footer).
const PAGE = { title: project.title, heading: project.site.heading, description: project.site.description, footer: project.site.footer };

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const brandName = opt('brand', brands[project.brand] ? project.brand : 'demo');
// The track the render used, for its credit: --music <file name> or --music none, as given to npm run render.
const music = trackSettings(resolveMusicFile(opt('music')));
const brand = brands[brandName];
if (!brand) throw unknownBrand(brandName);
const { captionFont } = brand;
const tokens = brand.tokens;
// The render's file name, from the same helper tools/render.mjs names the file with (tools/out-name.mjs).
const formats = projectFormats(project);
const format = formats.includes('landscape') ? 'landscape' : formats[0];
const nameFor = (extra) => renderStem({ brand: brandName, format, musicFile: music?.file ?? null, ...extra });
const formatted = nameFor({});
const drawnIn = FORMATS[format].captions.on; // the default render already has the captions in the picture
const stem = drawnIn ? nameFor({ captionsOn: false }) : formatted;
const slug = project.slug; // names inside site/

// Burned-in caption style (ASS, in libass's default 384×288 script space, scaled to the video).
// Matches the preview's #caption: white text on an 80% black box near the bottom.
const BURN_STYLE = [
  `FontName=${captionFont.family}`,
  'FontSize=13',
  'PrimaryColour=&H00FFFFFF',
  'BorderStyle=3', // opaque box behind each line
  'OutlineColour=&H33000000', // box colour: AABBGGRR, alpha 33 = 80% opaque
  'Outline=2', // box padding
  'Shadow=0',
  'MarginV=16',
  'MarginL=40',
  'MarginR=40',
].join(',');

const OUT = path.join(ROOT, 'out');
const SITE = path.join(ROOT, 'site');
const srcMp4 = path.join(OUT, `${stem}.mp4`);
const srcSrt = path.join(OUT, `${stem}.srt`);

const drawnMp4 = path.join(OUT, `${formatted}.mp4`);
const renderArgs = format === formats[0] ? '' : ` -- --format ${format}`;
for (const f of drawnIn ? [srcMp4, srcSrt, drawnMp4] : [srcMp4, srcSrt]) {
  if (!fs.existsSync(f)) {
    const how = drawnIn ? (f === drawnMp4 ? 'npm run render' : 'npm run render -- --captions off') : `npm run render${renderArgs}`;
    console.error(`Missing ${path.relative(ROOT, f)}. Run \`${how}\` first (the full video, not one scene).`);
    process.exit(1);
  }
}
const renderedAt = fs.statSync(srcMp4).mtimeMs;
const newer = [path.join(ROOT, 'src/script/narration.js'), MANIFEST].filter((f) => fs.existsSync(f) && fs.statSync(f).mtimeMs > renderedAt);
if (newer.length) {
  console.log(`Warning: ${newer.map((f) => path.relative(ROOT, f)).join(' and ')} changed after the last render. The video may be out of date; re-run \`npm run render\` to refresh it.`);
}

function ffmpeg(argv, { cwd = ROOT, onStderr } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegPath, argv, { cwd, stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => {
      err = (err + d).slice(-8000);
      onStderr?.(String(d));
    });
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve(err) : reject(new Error(`ffmpeg failed (${code}):\n${err}`))));
  });
}

const secs = (h, m, s) => Number(h) * 3600 + Number(m) * 60 + Number(s);
const fmtDur = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const mb = (bytes) => (bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.ceil(bytes / 1e3)} KB`);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Duration of the source video (ffmpeg-static ships no ffprobe: read it from `ffmpeg -i`).
const probe = await ffmpeg(['-hide_banner', '-i', srcMp4, '-f', 'null', '-t', '0', '-']);
const dm = /Duration: (\d+):(\d+):([\d.]+)/.exec(probe);
const duration = dm ? secs(dm[1], dm[2], dm[3]) : 0;

// Fresh site/ (generated, so safe to clear).
fs.rmSync(SITE, { recursive: true, force: true });
fs.mkdirSync(path.join(SITE, 'fonts'), { recursive: true });

// Videos and captions
fs.copyFileSync(srcMp4, path.join(SITE, `${slug}.mp4`));
const srt = fs.readFileSync(srcSrt, 'utf8');
fs.writeFileSync(path.join(SITE, `${slug}.srt`), srt);
fs.writeFileSync(path.join(SITE, `${slug}.vtt`), srtToVtt(srt));

if (drawnIn) fs.copyFileSync(drawnMp4, path.join(SITE, `${slug}-captioned.mp4`));
else {
  console.log(`Burning captions into site/${slug}-captioned.mp4 (${fmtDur(duration)} of video)…`);
  const t0 = Date.now();
  // Run from out/ so the filter paths are relative: a Windows drive colon would need escaping.
  const fontsDir = path.relative(OUT, path.join(ROOT, captionFont.dir)).split(path.sep).join('/');
  await ffmpeg(
    ['-y', '-hide_banner', '-loglevel', 'error', '-stats', '-i', `${stem}.mp4`,
      '-vf', `subtitles=${stem}.srt:fontsdir=${fontsDir}:force_style='${BURN_STYLE}'`,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-c:a', 'copy', '-movflags', '+faststart', path.join(SITE, `${slug}-captioned.mp4`)],
    {
      cwd: OUT,
      onStderr: (s) => {
        const m = /time=(\d+):(\d+):([\d.]+)/.exec(s);
        if (m && duration) process.stdout.write(`\r  ${Math.min(100, (secs(m[1], m[2], m[3]) / duration) * 100).toFixed(0).padStart(3)}%   `);
      },
    },
  );
  process.stdout.write(`\r  done in ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
}

// Poster frame: the closing title card by default (stable however the timings move).
const seek = opt('poster') ? ['-ss', String(Number(opt('poster')))] : ['-sseof', '-0.5'];
await ffmpeg(['-y', '-loglevel', 'error', ...seek, '-i', srcMp4, '-frames:v', '1', '-q:v', '3', path.join(SITE, 'poster.jpg')]);

// Fonts (SIL Open Font License: redistribution allowed with the licence).
const fontSrc = path.join(ROOT, captionFont.dir);
for (const f of captionFont.files) {
  fs.copyFileSync(path.join(fontSrc, f), path.join(SITE, 'fonts', f));
}
fs.writeFileSync(path.join(SITE, '.nojekyll'), '');

// Page
const { scenes } = await loadScript();
const transcript = scenes
  .map((sc) => {
    const paras = sc.clips.map((c) => `<p>${esc(stripEmphasis(teleprompterText(c.text)))}</p>`).join('\n        ');
    return `<h3>${esc(sc.title)}</h3>\n        ${paras}`;
  })
  .join('\n        ');

const size = (f) => fs.statSync(path.join(SITE, f)).size;
const downloads = [
  [`${slug}-captioned.mp4`, 'Video with captions (MP4)'],
  [`${slug}.mp4`, 'Video without captions (MP4)'],
  [`${slug}.srt`, 'Captions (SRT)'],
  [`${slug}.vtt`, 'Captions (WebVTT)'],
]
  .map(([f, label]) => `<li><a href="${f}" download>${label} <span class="size">${mb(size(f))}</span></a></li>`)
  .join('\n        ');

const footer = [esc(PAGE.footer), project.aiCredit ? esc(project.aiCredit) : '', music?.credit ? `Music: ${esc(music.credit)}` : ''].filter(Boolean).join('<br />');

const fill = {
  title: esc(PAGE.title),
  heading: PAGE.heading, // trusted HTML
  description: esc(PAGE.description),
  runtime: duration ? `Runtime ${fmtDur(duration)}` : '',
  downloads,
  transcript,
  footer,
  bg: tokens.bg,
  bgSoft: tokens.bgSoft,
  bgDeep: tokens.bgDeep,
  ink: tokens.ink,
  inkSoft: tokens.inkSoft,
  accent: tokens.accent,
  slug,
  fontFamily: captionFont.family,
  fontFaces: captionFont.faces
    .map((f) => `@font-face { font-family: '${captionFont.family}'; src: url('fonts/${f.file}') format('truetype'); font-weight: ${f.weight}; font-style: ${f.style}; font-display: swap; }`)
    .join(' '),
};
const template = fs.readFileSync(path.join(ROOT, 'tools/site-template.html'), 'utf8').replace(/<!-- Template for[^>]*-->\n/, '');
const html = template.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in fill ? fill[k] : m));
fs.writeFileSync(path.join(SITE, 'index.html'), html);

// Summary
let total = 0;
let tooBig = false;
console.log('\nsite/');
for (const f of fs.readdirSync(SITE, { recursive: true })) {
  const st = fs.statSync(path.join(SITE, f));
  if (!st.isFile()) continue;
  total += st.size;
  const note = st.size > 100e6 ? '  ✗ over GitHub’s 100 MB file limit' : st.size > 50e6 ? '  ⚠ over 50 MB: GitHub will warn on push' : '';
  if (st.size > 100e6) tooBig = true;
  console.log(`  ${String(f).split(path.sep).join('/').padEnd(48)} ${mb(st.size).padStart(9)}${note}`);
}
console.log(`  ${'total'.padEnd(48)} ${mb(total).padStart(9)}`);
console.log('\nPreview: npm run site:preview   Publish: see https://hsma-tools.github.io/animation-template/guide/sharing');
if (tooBig) process.exit(1);
