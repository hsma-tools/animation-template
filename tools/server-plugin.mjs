// Vite plugin: the small local API used by the preview and record pages.
//
//   GET  /api/state.json        script status: active takes, all takes, word timings, alignment status
//   POST /api/take/:clipId      body = WAV bytes; saves a new take and makes it active
//   POST /api/active/:clipId    { file } switch the active take
//   POST /api/align             { force? } (re)run alignment
//   POST /api/clip-text/:clipId { text, base } fix a clip's wording in narration.js and TRANSCRIPT.md (tools/script-edit.mjs)
//   POST /api/take-matches/:clipId { file } mark a take as already saying the clip's current wording
//   GET  /fx/:clipId/:file      the voice-polished copy of a take (tools/voice-fx.mjs, settings in src/voice.js)
//
// The browser is told to refresh (custom HMR event 'anim:state') whenever any of that changes.
// On `vite build`, the active takes (voice-polished if src/voice.js is enabled), the music bed and a frozen state.json are copied into dist/ so the
// browser version works as static files.

import './brand-pack.mjs'; // first: writes src/brands/pack.generated.js, which the brand registry imports
import fs from 'node:fs';
import path from 'node:path';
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

export function animPlugin() {
  let server;
  const align = { available: false, running: false, current: null, error: null, log: [] };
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

  return {
    name: 'anim',

    configureServer(s) {
      server = s;
      align.available = !!pythonPath();
      // Catch up on anything recorded or edited while the server was off.
      queueAlign(null);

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

          if (req.method === 'POST' && url.pathname === '/api/align') {
            const { force } = JSON.parse((await readBody(req)).toString() || '{}');
            if (force) {
              chain = chain.then(() => runAlign({ force: true, log }).catch((e) => log(e.message))).then(notify);
            } else queueAlign(null);
            return send(res, 202, { ok: true, available: align.available });
          }

          return send(res, 404, { error: 'Not found' });
        } catch (e) {
          if (e instanceof EditError) return send(res, e.status, { error: e.message });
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
