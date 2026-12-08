// npm run render                    whole animation -> out/<slug>.mp4 + out/<slug>.srt
// npm run render -- --scene 7       one scene        -> out/<slug>-s07.mp4
// npm run render -- --brand <name>  in another brand's style (adds -<name> to the file name)
// npm run render -- --bg mixed      background mode: single | dark | mixed (adds -bg-mixed unless it is the project's)
// npm run render -- --format portrait   the vertical 1080×1920 version (adds -portrait unless it is the project's first
//                                   format). Without buildPortrait a scene is letterboxed
// npm run render -- --captions on   draw the captions into the picture (on by default in portrait; adds -captions or
//                                   -nocaptions when it differs from the format's default). The .srt is written either way
// npm run render -- --format portrait --layout centred   the vertical version in a layout other than the first in
//                                   the project's portraitLayout (social or centred; adds -centred or -social). One
//                                   layout per render: a project that ships both renders each in turn
// npm run render -- --music nastelbom-upbeat-upbeat-music-606726.mp3   another track from assets/music/ (or --music none;
//                                   adds -music-<name> or -nomusic unless it is the default in src/music.js)
// npm run render -- --scene 1 --motion calm   another motion feel: steady | calm | snappy | playful (adds -motion-calm
//                                   unless it is the project's `motion`)
// npm run render -- --scene 1 --opener split   try another opening in every opener() call (adds -opener-split)
// npm run render -- --from 60 --to 90
// npm run render -- --scene 7 --audio-only   sound only, in seconds -> out/<slug>-s07.wav
// Options: --fps 30 (adds -<n>fps unless 30)  --out path.mp4  --browser "C:\path\to\chrome.exe"
//          --resolution 1080   the frame's shorter side: 720, 1080, 1440 or 2160 (adds -<n>p unless 1080)
//          --music-level -10 --music-under -20   the music's level in pauses and under the voice, in dB, in place of
//                         the track's own in src/music.js (adds -mix<level><under> when either differs)
//          --raw-voice   use the takes as recorded, without the voice polish in src/voice.js (adds -rawvoice)
//          --duck-estimated   duck the music under clips that aren't recorded yet too (adds -duckest)
//
// The file name carries every setting that differs from the project's own, so two renders made with
// different settings never overwrite each other (tools/out-name.mjs). --out overrides it.
//
// Frame-perfect: every frame is seek(t) + screenshot in headless Chrome/Edge, and the
// audio is mixed by ffmpeg at the same layout times.

import './brand-pack.mjs'; // first: writes src/brands/pack.generated.js, which the brand registry imports
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import { ROOT } from './manifest.mjs';
import { renderStem } from './out-name.mjs';
import { startRenderer, openRenderPage } from './browser.mjs';

const { toSrt } = await import(pathToFileURL(path.join(ROOT, 'src/engine/captions.js')).href);
const { fmtTime } = await import(pathToFileURL(path.join(ROOT, 'src/engine/layout.js')).href);
const { musicEnvelope, gainAt, loopMusic, loopPosition, resolveMusicFile, trackSettings } = await import(pathToFileURL(path.join(ROOT, 'src/engine/music.js')).href);
const { loadVoiceSettings, ensureProcessed, fxHash } = await import(pathToFileURL(path.join(ROOT, 'tools/voice-fx.mjs')).href);

const { project } = await import(pathToFileURL(path.join(ROOT, 'project.config.js')).href);
const { brands, BG_MODES, unknownBrand } = await import(pathToFileURL(path.join(ROOT, 'src/brands/index.js')).href);
const { FORMATS, FORMAT_NAMES, projectFormats, PORTRAIT_LAYOUTS, PORTRAIT_LAYOUT_NAMES, projectPortraitLayouts } = await import(pathToFileURL(path.join(ROOT, 'src/formats.js')).href);
const { MOTION_NAMES } = await import(pathToFileURL(path.join(ROOT, 'src/lib/feel.js')).href);
const { OPENERS } = await import(pathToFileURL(path.join(ROOT, 'src/lib/openers.js')).href);
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const fps = Number(opt('fps', 30));
// The frame's shorter side, in pixels. The scenes are drawn at 1080 and scaled by the browser, so text and shapes
// stay sharp; a photo or PNG logo is only as sharp as its own pixels.
const RESOLUTIONS = [720, 1080, 1440, 2160];
const resolution = Number(opt('resolution', 1080));
if (!RESOLUTIONS.includes(resolution)) throw new Error(`--resolution takes ${RESOLUTIONS.join(', ')}`);
const scale = resolution / 1080;
// The background track and its settings (src/music.js): --music <file name in assets/music/>, or --music none.
// --music-level and --music-under: the bed's level in pauses and under the voice, in dB, in place of the track's own.
const dbOpt = (name) => {
  if (opt(name) == null) return null;
  const n = Number(opt(name));
  if (!Number.isFinite(n) || n > 0 || n < -60) throw new Error(`--${name} takes a level in dB, from -60 to 0`);
  return n;
};
const musicLevel = dbOpt('music-level');
const musicUnder = dbOpt('music-under');
const trackMusic = trackSettings(resolveMusicFile(opt('music')));
const music = trackMusic && { ...trackMusic, level: musicLevel ?? trackMusic.level, underVoice: musicUnder ?? trackMusic.underVoice };
const audioOnly = args.includes('--audio-only');
const rawVoice = args.includes('--raw-voice');
const duckEstimated = args.includes('--duck-estimated');
const dbToLin = (db) => Math.pow(10, db / 20);

/**
 * Write the music bed for from–to as raw 48 kHz stereo float, looped the same way as the
 * preview (loopMusic in src/engine/music.js).
 */
async function writeMusicBed(src, outPath, from, to) {
  const rate = 48000;
  const p = spawn(ffmpegPath, ['-hide_banner', '-nostdin', '-v', 'error', '-i', src, '-f', 'f32le', '-ar', String(rate), '-ac', '2', '-'], { stdio: ['ignore', 'pipe', 'inherit'] });
  const chunks = [];
  p.stdout.on('data', (d) => chunks.push(d));
  const [code] = await once(p, 'close');
  if (code !== 0) throw new Error(`ffmpeg could not decode ${src}`);
  const bytes = Buffer.concat(chunks);
  const pcm = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
  const channels = [0, 1].map((c) => Float32Array.from({ length: pcm.length / 2 }, (_, i) => pcm[i * 2 + c]));
  const loop = loopMusic(channels, rate, music.loop);
  const first = Math.round(Math.max(0, from + (music.startOffset || 0)) * rate);
  const bed = new Float32Array((Math.ceil((to - from) * rate) + 1) * 2);
  for (let i = 0; i < bed.length / 2; i++) {
    const at = loopPosition(first + i, Math.round(loop.loopStart * rate), Math.round(loop.loopEnd * rate));
    bed[i * 2] = loop.channels[0][at];
    bed[i * 2 + 1] = loop.channels[1][at];
  }
  fs.writeFileSync(outPath, Buffer.from(bed.buffer));
}

/** Integrated loudness and true peak of a finished file, for the summary line. */
async function measureLoudness(file) {
  const p = spawn(ffmpegPath, ['-hide_banner', '-nostdin', '-i', file, '-vn', '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let err = '';
  p.stderr.on('data', (d) => (err += d));
  await once(p, 'close');
  const last = (re) => err.match(re)?.pop()?.match(/-?[\d.]+/)?.[0];
  const i = last(/I:\s+-?[\d.]+ LUFS/g);
  const pk = last(/Peak:\s+-?[\d.]+ dBFS/g);
  return i ? `${i} LUFS, true peak ${pk} dBTP` : null;
}

function run(cmd, argv, { stdin = false } = {}) {
  const p = spawn(cmd, argv, { stdio: [stdin ? 'pipe' : 'ignore', 'ignore', 'pipe'] });
  let err = '';
  p.stderr.on('data', (d) => (err = (err + d).slice(-4000)));
  const done = new Promise((resolve, reject) => {
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg failed (${code}):\n${err}`))));
  });
  return { p, done };
}

const renderer = await startRenderer({ browserPath: opt('browser') });

try {
  const brand = opt('brand', brands[project.brand] ? project.brand : 'demo');
  if (!brands[project.brand] && !opt('brand')) console.warn(`Brand "${project.brand}" (project.config.js) is not available: rendering in the demo brand.`);
  if (!brands[brand]) throw unknownBrand(brand);
  console.log(`Brand: ${brand}`);
  const projectBg = project.background ?? 'single';
  const bg = opt('bg', projectBg);
  if (!BG_MODES.includes(bg)) throw new Error(`Unknown background mode "${bg}". Modes: ${BG_MODES.join(', ')}`);
  console.log(`Background: ${bg}`);
  const projectFormat = projectFormats(project)[0];
  const format = opt('format', projectFormat);
  if (!FORMATS[format]) throw new Error(`Unknown format "${format}". Formats: ${FORMAT_NAMES.join(', ')}`);
  const captionsArg = opt('captions');
  if (captionsArg && !['on', 'off'].includes(captionsArg)) throw new Error('--captions takes on or off');
  const captionsOn = captionsArg ? captionsArg === 'on' : FORMATS[format].captions.on;
  const projectLayouts = projectPortraitLayouts(project);
  const projectLayout = projectLayouts[0];
  const portraitLayout = opt('layout', projectLayout);
  if (!PORTRAIT_LAYOUTS[portraitLayout]) throw new Error(`Unknown layout "${portraitLayout}". Layouts: ${PORTRAIT_LAYOUT_NAMES.join(', ')}`);
  const others = projectLayouts.filter((l) => l !== portraitLayout);
  if (format === 'portrait' && others.length) console.log(`This project also ships the ${others.join(' and ')} layout: render it with --layout ${others[0]}.`);
  const layoutNote = format === 'portrait' ? `, ${portraitLayout} layout` : '';
  console.log(`Format: ${FORMATS[format].label} (${FORMATS[format].w}×${FORMATS[format].h})${layoutNote}${captionsOn ? ', captions in the picture' : ''}`);
  const projectMotion = project.motion ?? 'steady';
  const motion = opt('motion', projectMotion);
  if (!MOTION_NAMES.includes(motion)) throw new Error(`Unknown motion feel "${motion}". Feels: ${MOTION_NAMES.join(', ')}`);
  const openerArg = opt('opener');
  if (openerArg && !OPENERS.includes(openerArg)) throw new Error(`Unknown opener "${openerArg}". Openers: ${OPENERS.join(', ')}`);
  if (motion !== projectMotion) console.log(`Motion: ${motion}`);
  if (openerArg) console.log(`Opening: ${openerArg} (in place of each opener() call's own)`);
  const page = await openRenderPage(renderer, { brand, bg, music: opt('music'), format, captions: captionsArg ? captionsOn : null, portraitLayout, motion, opener: openerArg, scale });
  const info = await page.evaluate(() => window.anim.info());

  // Range
  let from = 0;
  let to = info.total;
  let scene = null;
  const sceneArg = opt('scene');
  if (sceneArg) {
    const id = /^\d+$/.test(sceneArg) ? `s${sceneArg.padStart(2, '0')}` : sceneArg;
    const sc = info.scenes.find((s) => s.id === id);
    if (!sc) throw new Error(`No scene ${sceneArg}. Scenes: ${info.scenes.map((s) => s.id).join(', ')}`);
    ({ start: from, end: to } = sc);
    scene = id;
  }
  if (opt('from')) from = Number(opt('from'));
  if (opt('to')) to = Math.min(info.total, Number(opt('to')));
  const ranged = !!(opt('from') || opt('to'));

  // The name carries every setting that differs from the project's own (tools/out-name.mjs), so two
  // renders made with different settings never overwrite each other.
  const stem = renderStem({
    brand, bg, format, portraitLayout, captionsOn, motion, opener: openerArg,
    musicFile: music?.file ?? null,
    scene,
    from: ranged ? from : null,
    to: ranged ? to : null,
    rawVoice, duckEstimated, fps, resolution,
    musicLevel: music?.level, musicUnder: music?.underVoice,
  });
  const outFile = path.resolve(ROOT, opt('out', `out/${stem}${audioOnly ? '.wav' : '.mp4'}`));
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const videoTmp = outFile.replace(/\.\w+$/, '.video.mp4');

  const inRange = info.clips.filter((c) => c.end > from && c.start < to);
  const missing = inRange.filter((c) => c.status === 'missing').map((c) => c.id);
  const stale = inRange.filter((c) => c.status === 'stale').map((c) => c.id);
  if (missing.length) console.log(`Not recorded (silent, estimated timing): ${missing.join(', ')}`);
  if (stale.length) console.log(`Stale takes (wording changed): ${stale.join(', ')}`);
  for (const w of info.warnings) console.log(`Warning: ${w}`);
  const musicFile = music ? path.resolve(ROOT, music.file) : null;
  const useMusic = !!musicFile && fs.existsSync(musicFile);
  if (musicFile && !useMusic) console.log(`Warning: music file not found: ${music.file} (rendering without music)`);
  if (project.aiCredit) console.log(`AI credit: ${project.aiCredit}`);
  if (useMusic) console.log(`Music: ${music.file}${music.credit ? ` (${music.credit})` : ''}`);
  if (useMusic && (musicLevel != null || musicUnder != null)) console.log(`Music levels: ${music.level} dB in pauses, ${music.underVoice} dB under the voice`);
  else if (!music) console.log('Music: none');

  // Voice: the polished copies from .cache/voice/ (made now if needed), or the raw takes.
  const voice = await loadVoiceSettings();
  const useFx = !!voice.enabled && !rawVoice;
  const withAudio = inRange.filter((c) => c.url);
  const voiceFiles = {};
  if (useFx && withAudio.length) process.stdout.write(`Voice: polishing ${withAudio.length} take(s) (src/voice.js, ${fxHash(voice)})… `);
  await Promise.all(
    withAudio.map(async (c) => {
      voiceFiles[c.id] = useFx ? await ensureProcessed(c.id, c.file, voice) : path.join(ROOT, decodeURIComponent(c.url));
    }),
  );
  if (useFx && withAudio.length) process.stdout.write('done\n');
  else if (withAudio.length) console.log(`Voice: raw takes${rawVoice ? ' (--raw-voice)' : ' (voice polish is off in src/voice.js)'}`);

  // Audio mix: the voice clips at their layout times, plus the music bed multiplied by the same
  // ducking curve the preview uses (written as a 1 kHz gain track), then a peak limiter.
  // `first` is the index of the first audio input (after the video, if any).
  const dur = (to - from).toFixed(3);
  let envFile = null;
  let bedFile = null;
  if (useMusic) {
    bedFile = outFile.replace(/\.\w+$/, '.music-bed.f32');
    await writeMusicBed(musicFile, bedFile, from, to);
  }
  const cleanUp = () => [envFile, bedFile].forEach((f) => f && fs.rmSync(f, { force: true }));
  function audioGraph(first) {
    const inputs = [];
    const filters = [];
    const mixIn = [];
    let n = first;
    if (withAudio.length) {
      withAudio.forEach((c, k) => {
        inputs.push('-i', voiceFiles[c.id]);
        const skip = Math.max(0, from - c.start);
        const delayMs = Math.round(Math.max(0, c.start - from) * 1000);
        filters.push(`[${n++}:a]aformat=sample_rates=48000:channel_layouts=mono,atrim=start=${skip.toFixed(3)},asetpts=PTS-STARTPTS,adelay=delays=${delayMs}:all=1[a${k}]`);
      });
      filters.push(`${withAudio.map((_, k) => `[a${k}]`).join('')}amix=inputs=${withAudio.length}:normalize=0:duration=longest,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[voice]`);
      mixIn.push('[voice]');
    }
    if (useMusic) {
      const env = musicEnvelope({ clips: info.clips, total: info.total }, { ...music, duckMissing: duckEstimated });
      const rateHz = 1000;
      const samples = Math.ceil((to - from) * rateHz) + 1;
      const gains = new Float32Array(samples);
      for (let i = 0; i < samples; i++) gains[i] = gainAt(env, from + i / rateHz);
      envFile = outFile.replace(/\.\w+$/, '.music-gain.f32');
      fs.writeFileSync(envFile, Buffer.from(gains.buffer));
      inputs.push('-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', bedFile);
      const m = n++;
      inputs.push('-f', 'f32le', '-ar', String(rateHz), '-ac', '1', '-i', envFile);
      const e = n++;
      filters.push(`[${m}:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[mus]`);
      filters.push(`[${e}:a]aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[gain]`);
      filters.push(`[mus][gain]amultiply[music]`);
      mixIn.push('[music]');
    }
    const mix = mixIn.length > 1 ? `amix=inputs=${mixIn.length}:normalize=0:duration=longest` : 'anull';
    // Master limiter (latency-compensated, so sync is unchanged). Skipped with --raw-voice for a plain A/B.
    const limit = useFx && voice.master?.limit < 0 ? `,alimiter=limit=${Math.max(0.0625, dbToLin(voice.master.limit))}:level=0:latency=1:attack=5:release=50` : '';
    filters.push(`${mixIn.join('')}${mix}${limit},apad,atrim=0:${dur},aformat=channel_layouts=stereo[aout]`);
    return { inputs, filter: filters.join(';') };
  }
  const hasAudio = withAudio.length > 0 || useMusic;

  const t0 = Date.now();
  if (audioOnly) {
    if (!hasAudio) throw new Error('No recorded audio or music in range.');
    console.log(`Mixing audio ${fmtTime(from)}–${fmtTime(to)} -> ${path.relative(ROOT, outFile)}`);
    const { inputs, filter } = audioGraph(0);
    try {
      await run(ffmpegPath, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-map', '[aout]', '-c:a', 'pcm_s24le', '-t', dur, outFile]).done;
    } finally {
      cleanUp();
    }
    const loud = await measureLoudness(outFile);
    console.log(`Done in ${((Date.now() - t0) / 1000).toFixed(0)}s: ${path.relative(ROOT, outFile)}${loud ? ` · ${loud}` : ''}`);
  } else {
    // Video frames
    const frames = Math.max(1, Math.round((to - from) * fps));
    // At another resolution, fix the exact size (even, for yuv420p) whatever the browser's rounding.
    const outW = Math.round((FORMATS[format].w * scale) / 2) * 2;
    const outH = Math.round((FORMATS[format].h * scale) / 2) * 2;
    const size = scale === 1 ? [] : ['-vf', `scale=${outW}:${outH}:flags=lanczos`];
    if (scale !== 1) console.log(`Resolution: ${outW}×${outH}`);
    console.log(`Rendering ${fmtTime(from)}–${fmtTime(to)} (${frames} frames at ${fps} fps) -> ${path.relative(ROOT, outFile)}`);
    const vid = run(ffmpegPath, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', ...size, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(fps), videoTmp], { stdin: true });
    for (let i = 0; i < frames; i++) {
      await page.evaluate((t) => window.anim.seek(t), from + i / fps);
      const buf = await page.screenshot({ type: 'jpeg', quality: 95, optimizeForSpeed: true });
      if (!vid.p.stdin.write(buf)) await once(vid.p.stdin, 'drain');
      if (i % fps === 0 || i === frames - 1) {
        const pct = ((i + 1) / frames) * 100;
        const eta = ((Date.now() - t0) / (i + 1)) * (frames - i - 1) / 1000;
        process.stdout.write(`\r  ${pct.toFixed(0).padStart(3)}%  frame ${i + 1}/${frames}  ~${Math.ceil(eta)}s left   `);
      }
    }
    vid.p.stdin.end();
    await vid.done;
    process.stdout.write('\n');

    // Mux
    if (hasAudio) {
      const { inputs, filter } = audioGraph(1); // input 0 is the video
      const mux = run(ffmpegPath, ['-y', '-loglevel', 'error', '-i', videoTmp, ...inputs, '-filter_complex', filter, '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', dur, '-movflags', '+faststart', outFile]);
      try {
        await mux.done;
      } finally {
        cleanUp();
      }
      fs.rmSync(videoTmp);
    } else {
      console.log('No recorded audio or music in range: writing a silent video.');
      fs.renameSync(videoTmp, outFile);
    }

    const srtFile = outFile.replace(/\.\w+$/, '.srt');
    fs.writeFileSync(srtFile, toSrt(info.captions, from, to));
    const loud = hasAudio ? await measureLoudness(outFile) : null;
    console.log(`Done in ${((Date.now() - t0) / 1000).toFixed(0)}s: ${path.relative(ROOT, outFile)} + ${path.relative(ROOT, srtFile)}${loud ? ` · ${loud}` : ''}`);
  }
} finally {
  await renderer.close();
}
