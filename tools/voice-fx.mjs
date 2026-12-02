// Voice polish: processed copies of the takes, made by ffmpeg from the settings in src/voice.js.
//
//   .cache/voice/<settings-hash>/<clipId>/<take file>.fx.wav   (48 kHz mono float WAV)
//
// Nothing here writes to audio/. The cache can be deleted at any time and is rebuilt on demand.
// Changing src/voice.js changes the hash, so old copies are never reused (old folders are removed).
// Every filter in the chain is zero-latency (or latency-compensated), so a processed take is
// exactly as long as its source and every word stays where the timings say. Don't add filters
// that delay the signal (afftdn, for example, adds 25 ms) without compensating for it.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import { ROOT, takeFile } from './manifest.mjs';

export const CACHE = path.join(ROOT, '.cache', 'voice');
const CHAIN_VERSION = 1; // bump when voiceFilter() changes in a way the settings don't show

const dbToLin = (db) => Math.pow(10, db / 20);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/** Load src/voice.js fresh (so edits are picked up without restarting the dev server). */
export async function loadVoiceSettings() {
  const { voice } = await import(`${pathToFileURL(path.join(ROOT, 'src/voice.js')).href}?t=${Date.now()}`);
  return voice;
}

/** The ffmpeg filter chain for one take, before loudness matching. */
export function voiceFilter(cfg) {
  const f = [];
  if (cfg.highpass > 0) f.push(`highpass=f=${cfg.highpass}:poles=2`);
  if (cfg.warmth?.gain) f.push(`lowshelf=f=${cfg.warmth.f}:g=${cfg.warmth.gain}`);
  const eq = (b) => b && b.gain && f.push(`equalizer=f=${b.f}:t=q:w=${b.q ?? 1}:g=${b.gain}`);
  eq(cfg.mud);
  eq(cfg.presence);
  if (cfg.air?.gain) f.push(`highshelf=f=${cfg.air.f}:g=${cfg.air.gain}`);
  if (cfg.deess > 0) f.push(`deesser=i=${clamp(cfg.deess, 0, 1)}:m=0.5:f=0.5:s=o`);
  const c = cfg.compress;
  if (c && c.ratio > 1) {
    f.push(`acompressor=threshold=${clamp(dbToLin(c.threshold), 0.000976563, 1)}:ratio=${clamp(c.ratio, 1, 20)}:attack=${clamp(c.attack, 0.01, 2000)}:release=${clamp(c.release, 0.01, 9000)}:knee=2.8`);
  }
  return f.length ? f.join(',') : 'anull';
}

/** Filters after loudness matching: pause-noise expander and a peak limiter (latency-compensated). */
export function finishFilter(cfg) {
  const f = [];
  const q = cfg.quiet;
  if (q && q.range < 0) {
    f.push(`agate=threshold=${clamp(dbToLin(q.threshold), 0, 1)}:ratio=2:range=${clamp(dbToLin(q.range), 0, 1)}:attack=5:release=200`);
  }
  if (cfg.peak != null && cfg.peak < 0) f.push(`alimiter=limit=${clamp(dbToLin(cfg.peak), 0.0625, 1)}:level=0:latency=1:attack=5:release=50`);
  return f.length ? f.join(',') : 'anull';
}

/** Short hash of everything that affects the processed sound of a take. */
export function fxHash(cfg) {
  const { enabled, master, ...chain } = cfg;
  return crypto.createHash('sha1').update(JSON.stringify({ v: CHAIN_VERSION, chain, filter: voiceFilter(cfg), finish: finishFilter(cfg) })).digest('hex').slice(0, 10);
}

export function processedFile(clipId, file, cfg) {
  return path.join(CACHE, fxHash(cfg), clipId, `${file}.fx.wav`);
}

function ffmpeg(args) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegPath, ['-hide_banner', '-nostdin', ...args], { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => (err = (err + d).slice(-20000)));
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve(err) : reject(new Error(`ffmpeg failed (${code}):\n${err.slice(-3000)}`))));
  });
}

// At most a few ffmpeg processes at once (the preview asks for every take together).
const MAX_JOBS = 4;
let running = 0;
const waiting = [];
async function limited(fn) {
  if (running >= MAX_JOBS) await new Promise((r) => waiting.push(r));
  running++;
  try {
    return await fn();
  } finally {
    running--;
    waiting.shift()?.();
  }
}

const pruned = new Set();
function pruneOtherHashes(hash) {
  if (pruned.has(hash)) return;
  pruned.add(hash);
  if (!fs.existsSync(CACHE)) return;
  for (const d of fs.readdirSync(CACHE)) {
    if (d !== hash) fs.rmSync(path.join(CACHE, d), { recursive: true, force: true });
  }
}

const inFlight = new Map();
let tmpCounter = 0;

/**
 * Path of the processed copy of audio/takes/<clipId>/<file>, making it first if needed.
 * Two passes: measure the loudness after the chain, then write it matched to cfg.clipLoudness.
 */
export function ensureProcessed(clipId, file, cfg) {
  const out = processedFile(clipId, file, cfg);
  if (fs.existsSync(out)) return Promise.resolve(out);
  if (inFlight.has(out)) return inFlight.get(out);
  const job = limited(async () => {
    if (fs.existsSync(out)) return out;
    const src = takeFile(clipId, file);
    if (!fs.existsSync(src)) throw new Error(`No such take: ${clipId}/${file}`);
    const hash = fxHash(cfg);
    pruneOtherHashes(hash);
    const chain = `aformat=sample_fmts=flt:sample_rates=48000:channel_layouts=mono,${voiceFilter(cfg)}`;
    const log = await ffmpeg(['-i', src, '-af', `${chain},ebur128=framelog=quiet`, '-f', 'null', '-']);
    const m = log.match(/I:\s+(-?[\d.]+) LUFS/g);
    const measured = m ? Number(m[m.length - 1].match(/-?[\d.]+/)[0]) : NaN;
    const gain = Number.isFinite(measured) && measured > -60 ? clamp(cfg.clipLoudness - measured, -20, 20) : 0;
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const tmp = `${out}.${process.pid}-${++tmpCounter}.tmp.wav`;
    try {
      await ffmpeg(['-y', '-loglevel', 'error', '-i', src, '-af', `${chain},volume=${gain.toFixed(2)}dB,${finishFilter(cfg)}`, '-c:a', 'pcm_f32le', tmp]);
      fs.renameSync(tmp, out);
    } catch (e) {
      fs.rmSync(tmp, { force: true });
      if (!fs.existsSync(out)) throw e; // else another process (render vs dev server) wrote it first
    }
    return out;
  }).finally(() => inFlight.delete(out));
  inFlight.set(out, job);
  return job;
}

/** URL the preview loads a processed take from (served by tools/server-plugin.mjs). */
export function fxUrl(clipId, file, cfg) {
  return `fx/${encodeURIComponent(clipId)}/${encodeURIComponent(file)}?v=${fxHash(cfg)}`;
}
