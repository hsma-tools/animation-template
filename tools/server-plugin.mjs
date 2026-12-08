// Vite plugin: the small local API used by the preview and record pages.
//
//   GET  /api/state.json        script status: active takes, all takes, word timings, alignment status
//   POST /api/take/:clipId      body = WAV bytes; saves a new take and makes it active
//   POST /api/active/:clipId    { file } switch the active take
//   POST /api/align             { force? } (re)run alignment
//   POST /api/clip-text/:clipId { text, base } fix a clip's wording in narration.js and TRANSCRIPT.md (tools/script-edit.mjs)
//   POST /api/take-matches/:clipId { file } mark a take as already saying the clip's current wording
//   POST /api/render            { scope, brand, bg, format, layout, captions, motion, opener, music, rawVoice,
//                               duckEstimated, scene }
//                               start `npm run render` with the preview's settings (one at a time)
//   GET  /api/render.json       how that render is going: percentage, frame, ETA, the file it wrote
//   POST /api/defaults          make the preview's theme, background or track the project's default
//   POST /api/render/stop       stop the render that is running
//   GET  /fx/:clipId/:file      the voice-polished copy of a take (tools/voice-fx.mjs, settings in src/voice.js)
//
// The browser is told to refresh (custom HMR event 'anim:state') whenever any of that changes.
// On `vite build`, the active takes (voice-polished if src/voice.js is enabled), the music bed and a frozen state.json are copied into dist/ so the
// browser version works as static files.

import './brand-pack.mjs'; // first: writes src/brands/pack.generated.js, which the brand registry imports
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { ROOT, loadScript, syncManifest, readManifest, writeManifest, readTiming, takeFile, takeUrl, wavDuration } from './manifest.mjs';
import { runAlign, pythonPath } from './align.mjs';
import { loadVoiceSettings, ensureProcessed, fxUrl } from './voice-fx.mjs';
import { editClipText, markTakeMatches, EditError } from './script-edit.mjs';

const MAX_BODY = 200 * 1024 * 1024;
const MUSIC_DIR = 'assets/music';
const MUSIC_EXT = /\.(mp3|wav|ogg|m4a|flac|aac|opus)$/i;

/** The audio files in assets/music/ (the preview's music menu), as paths from the project root. */
function listMusicFiles() {
  const dir = path.join(ROOT, MUSIC_DIR);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => MUSIC_EXT.test(f)).sort().map((f) => `${MUSIC_DIR}/${f}`);
}

async function buildState({ withTakes = true, align = null } = {}) {
  const { clips } = await loadScript();
  const m = syncManifest(clips);
  const voice = await loadVoiceSettings();
  const state = { clips: {}, timings: {}, align, voiceFx: !!voice.enabled, musicFiles: listMusicFiles() };
  for (const c of clips) {
    const e = m.clips[c.id];
    if (!e?.active) continue;
    const active = e.takes[e.active];
    state.clips[c.id] = {
      active: e.active,
      url: takeUrl(c.id, e.active),
      ...(voice.enabled && { fxUrl: fxUrl(c.id, e.active, voice) }),
      textHash: active.textHash,
      duration: active.duration ?? null,
      ...(withTakes && {
        takes: Object.entries(e.takes)
          .map(([file, t]) => ({ file, url: takeUrl(c.id, file), ...t }))
          .sort((a, b) => (a.recordedAt < b.recordedAt ? 1 : -1)),
      }),
    };
    const t = readTiming(c.id);
    if (t && t.take === e.active) state.timings[c.id] = t;
  }
  return state;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) reject(new Error('Body too large'));
      else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
}

// ---------------- Rendering (POST /api/render) ----------------
//
// The preview's Render button runs the very same `npm run render` the terminal does, as a child
// process: tools/render.mjs starts its own Vite server and headless Chrome, so it cannot be imported
// into this one. Its stdout is parsed for progress, which the page polls from /api/render.json.

const RENDER_SCOPES = ['whole', 'scene', 'audio-whole', 'audio-scene'];
const RENDER_SCRIPT = path.join('tools', 'render.mjs');
/** The leftovers tools/render.mjs cleans up in a finally, which a killed render never reaches. */
const RENDER_TEMPS = ['.video.mp4', '.music-bed.f32', '.music-gain.f32'];

let choices = null;
/** The values each setting may take, from the project's own registries. Loaded once, on first use. */
function renderChoices() {
  choices ||= (async () => {
    const [bs, fs_, feel, openers] = await Promise.all([
      import(pathToFileURL(path.join(ROOT, 'src/brands/index.js')).href),
      import(pathToFileURL(path.join(ROOT, 'src/formats.js')).href),
      import(pathToFileURL(path.join(ROOT, 'src/lib/feel.js')).href),
      import(pathToFileURL(path.join(ROOT, 'src/lib/openers.js')).href),
    ]);
    return {
      brands: Object.keys(bs.brands),
      bgModes: bs.BG_MODES,
      formats: Object.keys(fs_.FORMATS),
      layouts: Object.keys(fs_.PORTRAIT_LAYOUTS),
      motions: Object.keys(feel.MOTIONS),
      openers: openers.OPENERS,
    };
  })();
  return choices;
}

class BadSettings extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

/**
 * The command-line options for a set of preview settings. Every value is checked against what the
 * project actually offers before it becomes an argument, and anything unknown is refused: these
 * arrive over HTTP. Nothing is run through a shell.
 */
async function renderArgv(body) {
  const c = await renderChoices();
  const scope = body.scope ?? 'whole';
  if (!RENDER_SCOPES.includes(scope)) throw new BadSettings(`Unknown scope "${scope}". Scopes: ${RENDER_SCOPES.join(', ')}`);
  const argv = [];
  const pick = (value, name, allowed, flag) => {
    if (value == null) return;
    if (!allowed.includes(value)) throw new BadSettings(`Unknown ${name} "${value}". Try: ${allowed.join(', ')}`);
    argv.push(flag, value);
  };
  pick(body.brand, 'brand', c.brands, '--brand');
  pick(body.bg, 'background mode', c.bgModes, '--bg');
  pick(body.format, 'format', c.formats, '--format');
  pick(body.layout, 'portrait layout', c.layouts, '--layout');
  if (body.captions != null) pick(body.captions, 'captions setting', ['on', 'off'], '--captions');
  pick(body.motion, 'motion feel', c.motions, '--motion');
  pick(body.opener, 'opener', c.openers, '--opener');
  // Music: a file that is really in assets/music/, or none at all.
  if (body.music === 'none') argv.push('--music', 'none');
  else if (body.music != null) {
    const names = listMusicFiles().map((f) => f.split('/').pop());
    if (!names.includes(body.music)) throw new BadSettings(`No such track "${body.music}" in ${MUSIC_DIR}/.`);
    argv.push('--music', body.music);
  }
  if (body.rawVoice) argv.push('--raw-voice');
  if (body.duckEstimated) argv.push('--duck-estimated');
  // Numbers: checked against what tools/render.mjs accepts, then passed as text.
  const num = (value, name, ok, flag) => {
    if (value == null) return;
    const n = Number(value);
    if (!ok(n)) throw new BadSettings(`Unknown ${name} "${value}".`);
    argv.push(flag, String(n));
  };
  if (!scope.startsWith('audio')) {
    num(body.fps, 'frame rate', (n) => [24, 25, 30, 50, 60].includes(n), '--fps');
    num(body.resolution, 'resolution', (n) => [720, 1080, 1440, 2160].includes(n), '--resolution');
  }
  if (body.music !== 'none') {
    const db = (n) => Number.isInteger(n) && n >= -60 && n <= 0;
    num(body.musicLevel, 'music level', db, '--music-level');
    num(body.musicUnder, 'music level under the voice', db, '--music-under');
  }
  if (scope.endsWith('-scene') || scope === 'scene') {
    const scene = body.scene;
    if (typeof scene !== 'string' || !/^s\d{2}$/.test(scene)) throw new BadSettings(`"${scene}" is not a scene id (s01, s02, …).`);
    argv.push('--scene', scene);
  }
  if (scope.startsWith('audio')) argv.push('--audio-only');
  return { argv, scope };
}

/**
 * Save as default, from the preview: brand and background into project.config.js, the track into src/music.js.
 * Every value is checked against what the project offers, and each line is only replaced where exactly one is
 * found (`brand: '…'` and so on), so a file laid out by hand differently is refused rather than guessed at. All the
 * changes are worked out before any file is written.
 */
async function saveDefaults(body) {
  const c = await renderChoices();
  const quote = (s) => `'${s.replace(/[\\']/g, (ch) => `\\${ch}`)}'`;
  const plan = []; // [file, key, value as source]
  if (body.brand != null) {
    if (!c.brands.includes(body.brand)) throw new BadSettings(`Unknown brand "${body.brand}".`);
    plan.push(['project.config.js', 'brand', quote(body.brand)]);
  }
  if (body.background != null) {
    if (!c.bgModes.includes(body.background)) throw new BadSettings(`Unknown background mode "${body.background}".`);
    plan.push(['project.config.js', 'background', quote(body.background)]);
  }
  if (body.music != null) {
    const file = body.music === 'none' ? null : listMusicFiles().find((f) => f.split('/').pop() === body.music);
    if (file === undefined) throw new BadSettings(`No such track "${body.music}" in ${MUSIC_DIR}/.`);
    plan.push([path.join('src', 'music.js'), 'file', file ? quote(file) : 'null']);
  }
  if (!plan.length) throw new BadSettings('Nothing to save.');
  const texts = {};
  for (const [file, key, value] of plan) {
    texts[file] ??= fs.readFileSync(path.join(ROOT, file), 'utf8');
    const re = new RegExp(`^(\\s*${key}:\\s*)(?:'[^'\\n]*'|null)`, 'gm');
    const found = texts[file].match(re) || [];
    if (found.length !== 1) throw new BadSettings(`Could not find a single "${key}:" line in ${file}, so nothing was saved. Set it there by hand.`);
    texts[file] = texts[file].replace(re, (_, lead) => lead + value);
  }
  for (const [file, text] of Object.entries(texts)) fs.writeFileSync(path.join(ROOT, file), text);
  return plan.map(([file, key, value]) => `${key} = ${value} (${file.split(path.sep).join('/')})`);
}

/** A one-line description of what is being rendered, for the preview's status line. */
function renderLabel(scope, scene) {
  const what = scope.endsWith('scene') ? scene : 'the whole video';
  return scope.startsWith('audio') ? `${what} (audio only)` : what;
}

export function animPlugin() {
  let server;
  const align = { available: false, running: false, current: null, error: null, log: [] };
  // One render at a time: each one runs a headless browser and ffmpeg.
  const render = {
    running: false, scope: null, label: null, argv: null,
    pct: null, frame: null, frames: null, etaSec: null,
    target: null, out: null, srt: null, note: null,
    error: null, stopped: false, startedAt: null, finishedAt: null, log: [],
  };
  let renderChild = null;
  let chain = Promise.resolve();
  let debounce = null;

  const notify = () => server?.ws.send({ type: 'custom', event: 'anim:state' });
  const log = (line) => {
    align.log.push(line);
    if (align.log.length > 80) align.log.splice(0, align.log.length - 80);
    server?.config.logger.info(`[anim] ${line}`);
  };

  function queueAlign(only = null) {
    align.available = !!pythonPath();
    if (!align.available || process.env.ANIM_NO_AUTOALIGN) return;
    chain = chain.then(async () => {
      align.running = true;
      align.current = only;
      align.error = null;
      notify();
      try {
        await runAlign({ only, log });
      } catch (e) {
        align.error = e.message;
        log(`Alignment error: ${e.message}`);
      }
      align.running = false;
      align.current = null;
      notify();
    });
  }

  // ---- Rendering ----

  const renderLog = (line) => {
    render.log.push(line);
    if (render.log.length > 80) render.log.splice(0, render.log.length - 80);
    server?.config.logger.info(`[anim] render: ${line}`);
  };

  /** Progress, from the line tools/render.mjs rewrites once per second of video. */
  const PROGRESS = /(\d+)%\s+frame\s+(\d+)\/(\d+)\s+~(\d+)s/;

  function takeProgress(line) {
    const m = line.match(PROGRESS);
    if (!m) return false;
    render.pct = Number(m[1]);
    render.frame = Number(m[2]);
    render.frames = Number(m[3]);
    render.etaSec = Number(m[4]);
    return true;
  }

  /** Paths are printed relative to the project root, with the platform's own separator. */
  const webPath = (p) => p.replace(/\\/g, '/');

  function takeRenderLine(line) {
    if (!line) return;
    if (takeProgress(line)) return;
    // "Rendering 0:00–0:14 (420 frames at 30 fps) -> out/x.mp4", or "Mixing audio … -> out/x.wav".
    const starting = line.match(/^(?:Rendering|Mixing audio) .* -> (.+)$/);
    if (starting) {
      render.target = webPath(starting[1].trim());
      const frames = line.match(/\((\d+) frames at/);
      if (frames) render.frames = Number(frames[1]);
    }
    // "Done in 42s: out/x.mp4 + out/x.srt · -16.1 LUFS, true peak -1.2 dBTP"
    const done = line.match(/^Done in \d+s: (.+)$/);
    if (done) {
      const [files, ...note] = done[1].split(' · ');
      const [out, srt] = files.split(' + ');
      render.out = webPath(out.trim());
      render.srt = srt ? webPath(srt.trim()) : null;
      render.note = note.join(' · ') || null;
      render.pct = 100;
    }
    renderLog(line);
  }

  /** Remove what a killed or failed render left behind (tools/render.mjs cleans up only on success). */
  function cleanRenderTemps() {
    if (!render.target) return;
    const base = path.resolve(ROOT, render.target).replace(/\.\w+$/, '');
    for (const ext of RENDER_TEMPS) fs.rmSync(base + ext, { force: true });
  }

  function startRender({ argv, scope }, scene) {
    Object.assign(render, {
      running: true, scope, label: renderLabel(scope, scene), argv: argv.join(' '),
      pct: null, frame: null, frames: null, etaSec: null,
      target: null, out: null, srt: null, note: null,
      error: null, stopped: false, startedAt: Date.now(), finishedAt: null, log: [],
    });
    renderLog(`npm run render -- ${argv.join(' ')}`);
    const child = spawn(process.execPath, [RENDER_SCRIPT, ...argv], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
    renderChild = child;

    // The progress line is rewritten with \r and carries no newline until it is finished, so split on
    // both, and read the unfinished tail for progress without consuming it.
    let buf = '';
    const onData = (d) => {
      buf += d.toString();
      const parts = buf.split(/[\r\n]+/);
      buf = parts.pop();
      for (const line of parts) takeRenderLine(line.trim());
      if (buf) takeProgress(buf);
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);

    const finish = (error) => {
      if (buf.trim()) takeRenderLine(buf.trim());
      buf = '';
      renderChild = null;
      render.running = false;
      render.finishedAt = Date.now();
      if (error) render.error = error;
      if (error) cleanRenderTemps();
      server?.config.logger.info(`[anim] render: ${error ?? `done -> ${render.out}`}`);
    };
    child.on('error', (e) => finish(`Could not start the render: ${e.message}`));
    child.on('close', (code, signal) => {
      if (!renderChild && !render.running) return; // already finished through 'error'
      if (render.stopped) finish('Stopped.');
      else if (code !== 0) finish(`The render failed (exit code ${code}${signal ? `, ${signal}` : ''}). See the log.`);
      else if (!render.out) finish('The render finished without saying what it wrote. See the log.');
      else finish(null);
    });
  }

  /** Stop the running render, and the Vite server and headless browser it started. */
  function stopRender() {
    if (!renderChild) return false;
    render.stopped = true;
    if (process.platform === 'win32') {
      // SIGTERM on Windows leaves the child's own Chrome behind; kill the whole tree.
      spawn('taskkill', ['/PID', String(renderChild.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      renderChild.kill('SIGTERM');
    }
    return true;
  }

  return {
    name: 'anim',

    configureServer(s) {
      server = s;
      align.available = !!pythonPath();
      // Catch up on anything recorded or edited while the server was off.
      queueAlign(null);

      s.httpServer?.once('close', () => stopRender());

      s.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://x');
        const fx = req.method === 'GET' && url.pathname.match(/^\/fx\/([\w-]+)\/([^/]+)$/);
        if (fx) {
          try {
            const [clipId, file] = [decodeURIComponent(fx[1]), decodeURIComponent(fx[2])];
            if (file.includes('..') || /[\\/]/.test(file)) return send(res, 400, { error: 'Bad file name' });
            if (!fs.existsSync(takeFile(clipId, file))) return send(res, 404, { error: 'No such take' });
            const out = await ensureProcessed(clipId, file, await loadVoiceSettings());
            res.statusCode = 200;
            res.setHeader('Content-Type', 'audio/wav');
            res.setHeader('Cache-Control', 'no-store');
            return fs.createReadStream(out).pipe(res);
          } catch (e) {
            server.config.logger.error(`[anim] voice FX: ${e.message}`);
            return send(res, 500, { error: e.message });
          }
        }
        if (!url.pathname.startsWith('/api/')) return next();
        try {
          if (req.method === 'GET' && url.pathname === '/api/state.json') {
            return send(res, 200, await buildState({ align }));
          }

          const take = url.pathname.match(/^\/api\/take\/([\w-]+)$/);
          if (req.method === 'POST' && take) {
            const { clips } = await loadScript();
            const clip = clips.find((c) => c.id === take[1]);
            if (!clip) return send(res, 404, { error: `Unknown clip ${take[1]}` });
            const body = await readBody(req);
            if (body.toString('ascii', 0, 4) !== 'RIFF') return send(res, 400, { error: 'Expected a WAV file' });
            const file = `${stamp()}.wav`;
            fs.mkdirSync(path.dirname(takeFile(clip.id, file)), { recursive: true });
            fs.writeFileSync(takeFile(clip.id, file), body);
            const m = readManifest();
            const entry = (m.clips[clip.id] ||= { active: null, takes: {} });
            entry.takes[file] = { textHash: clip.hash, recordedAt: new Date().toISOString(), duration: wavDuration(takeFile(clip.id, file)) };
            entry.active = file;
            writeManifest(m);
            log(`Saved take ${clip.id}/${file}`);
            notify();
            queueAlign([clip.id]);
            return send(res, 200, { ok: true, file });
          }

          const act = url.pathname.match(/^\/api\/active\/([\w-]+)$/);
          if (req.method === 'POST' && act) {
            const { file } = JSON.parse((await readBody(req)).toString() || '{}');
            const m = readManifest();
            const entry = m.clips[act[1]];
            if (!entry?.takes[file]) return send(res, 404, { error: 'No such take' });
            entry.active = file;
            writeManifest(m);
            log(`Active take for ${act[1]} is now ${file}`);
            notify();
            queueAlign([act[1]]);
            return send(res, 200, { ok: true });
          }

          // Saving narration.js reloads the pages and re-aligns through handleHotUpdate below.
          const edit = url.pathname.match(/^\/api\/clip-text\/([\w-]+)$/);
          if (req.method === 'POST' && edit) {
            const { text, base } = JSON.parse((await readBody(req)).toString() || '{}');
            const r = await editClipText({ clipId: edit[1], text, base });
            if (!r.unchanged) log(`Wording of ${edit[1]} edited from the record page${r.wordsChanged ? ' (words changed: needs re-recording)' : ' (no spoken words changed)'}`);
            return send(res, 200, { ok: true, ...r });
          }

          const matches = url.pathname.match(/^\/api\/take-matches\/([\w-]+)$/);
          if (req.method === 'POST' && matches) {
            const { file } = JSON.parse((await readBody(req)).toString() || '{}');
            const r = await markTakeMatches({ clipId: matches[1], file });
            if (!r.unchanged) {
              log(`Take ${matches[1]}/${file} marked as matching the current wording`);
              notify();
              queueAlign([matches[1]]);
            }
            return send(res, 200, { ok: true, ...r });
          }

          // Save as default: the preview's theme, background or track become the project's own. Not while a render
          // runs, as it reads these files.
          if (req.method === 'POST' && url.pathname === '/api/defaults') {
            if (render.running) return send(res, 409, { error: 'A render is running: save the default once it has finished.' });
            const saved = await saveDefaults(JSON.parse((await readBody(req)).toString() || '{}'));
            log(`Default saved from the preview: ${saved.join(', ')}`);
            return send(res, 200, { ok: true, saved });
          }

          // Rendering: start, follow, stop. The page polls render.json about once a second, which is
          // why it is its own endpoint rather than part of the much heavier state.json.
          if (req.method === 'GET' && url.pathname === '/api/render.json') {
            return send(res, 200, render);
          }

          if (req.method === 'POST' && url.pathname === '/api/render') {
            if (render.running) return send(res, 409, { error: 'A render is already running.' });
            const body = JSON.parse((await readBody(req)).toString() || '{}');
            const job = await renderArgv(body);
            startRender(job, body.scene);
            return send(res, 202, { ok: true });
          }

          if (req.method === 'POST' && url.pathname === '/api/render/stop') {
            const stopped = stopRender();
            return send(res, stopped ? 202 : 409, stopped ? { ok: true } : { error: 'No render is running.' });
          }

          if (req.method === 'POST' && url.pathname === '/api/align') {
            const { force } = JSON.parse((await readBody(req)).toString() || '{}');
            if (force) {
              chain = chain.then(() => runAlign({ force: true, log }).catch((e) => log(e.message))).then(notify);
            } else queueAlign(null);
            return send(res, 202, { ok: true, available: align.available });
          }

          return send(res, 404, { error: 'Not found' });
        } catch (e) {
          if (e instanceof EditError || e instanceof BadSettings) return send(res, e.status, { error: e.message });
          server.config.logger.error(e.stack || e.message);
          return send(res, 500, { error: e.message });
        }
      });
    },

    // Editing the script: the page reloads by itself; re-align changed clips (no re-recording needed for that).
    handleHotUpdate({ file }) {
      // Voice polish settings changed: the pages re-fetch the state, which now carries new fx URLs,
      // so the takes are re-processed with the new settings as they load.
      if (/src[\\/]voice\.js$/.test(file)) notify();
      if (/src[\\/]script[\\/]narration\.js$/.test(file)) {
        clearTimeout(debounce);
        debounce = setTimeout(() => queueAlign(null), 800);
      }
    },

    // `vite build`: ship the active takes + a frozen state so dist/ plays without the dev server.
    async generateBundle() {
      const state = await buildState({ withTakes: false, align: null });
      const voice = await loadVoiceSettings();
      for (const [clipId, c] of Object.entries(state.clips)) {
        if (voice.enabled) {
          // Ship the polished copy only, as the take's URL (the static build has no FX toggle).
          this.emitFile({ type: 'asset', fileName: `audio/fx/${clipId}/${c.active}.fx.wav`, source: fs.readFileSync(await ensureProcessed(clipId, c.active, voice)) });
          c.url = `audio/fx/${encodeURIComponent(clipId)}/${encodeURIComponent(`${c.active}.fx.wav`)}`;
          delete c.fxUrl;
        } else {
          this.emitFile({ type: 'asset', fileName: `audio/takes/${clipId}/${c.active}`, source: fs.readFileSync(takeFile(clipId, c.active)) });
        }
      }
      state.voiceFx = false; // the URLs above already are the final sound
      // Only the default track is shipped, so the static build's music menu offers just that one.
      const { music } = await import(`${pathToFileURL(path.join(ROOT, 'src/music.js')).href}?t=${Date.now()}`);
      const musicFile = music.file && path.resolve(ROOT, music.file);
      state.musicFiles = [];
      if (musicFile && fs.existsSync(musicFile)) {
        this.emitFile({ type: 'asset', fileName: path.relative(ROOT, musicFile).split(path.sep).join('/'), source: fs.readFileSync(musicFile) });
        state.musicFiles = [music.file];
      }
      this.emitFile({ type: 'asset', fileName: 'api/state.json', source: JSON.stringify(state) });
    },
  };
}
