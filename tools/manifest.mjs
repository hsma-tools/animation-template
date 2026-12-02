// Shared Node helpers for audio/manifest.json, takes and timings.
//
// audio/
//   manifest.json                 { version, clips: { [clipId]: { active, takes: { [file]: { textHash, recordedAt, duration, restampedFrom?, restampedAt? } } } } }
//   takes/<clipId>/<file>.wav     every take ever kept (drop files in here from other software too)
//   timings/<clipId>.json         word timings for the active take (written by align)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
export const AUDIO = path.join(ROOT, 'audio');
export const TAKES = path.join(AUDIO, 'takes');
export const TIMINGS = path.join(AUDIO, 'timings');
export const MANIFEST = path.join(AUDIO, 'manifest.json');
const AUDIO_EXT = /\.(wav|mp3|m4a|ogg|flac|webm|aac)$/i;

/** Fresh import of the script (bypasses Node's module cache so edits are picked up). */
export async function loadScript() {
  const href = pathToFileURL(path.join(ROOT, 'src/script/narration.js')).href + `?t=${Date.now()}`;
  const { scenes } = await import(href);
  const { allClips } = await import(pathToFileURL(path.join(ROOT, 'src/script/text.js')).href);
  return { scenes, clips: allClips(scenes) };
}

export function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

export function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n');
  fs.renameSync(tmp, file);
}

export function readManifest() {
  const m = readJson(MANIFEST, null) || { version: 1, clips: {} };
  m.clips ||= {};
  return m;
}

export const writeManifest = (m) => writeJson(MANIFEST, m);

export function takeFile(clipId, file) {
  return path.join(TAKES, clipId, file);
}

export function takeUrl(clipId, file) {
  return `audio/takes/${encodeURIComponent(clipId)}/${encodeURIComponent(file)}`;
}

/**
 * Reconcile the manifest with the files on disk:
 *  - files dropped into audio/takes/<clipId>/ are adopted (assumed to match the current wording)
 *  - takes whose files were deleted are dropped
 *  - a clip with no valid active take gets its newest take
 */
export function syncManifest(clips) {
  const m = readManifest();
  let changed = false;
  for (const clip of clips) {
    const dir = path.join(TAKES, clip.id);
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => AUDIO_EXT.test(f)) : [];
    const entry = (m.clips[clip.id] ||= { active: null, takes: {} });
    for (const f of files) {
      if (!entry.takes[f]) {
        const stat = fs.statSync(path.join(dir, f));
        entry.takes[f] = { textHash: clip.hash, recordedAt: stat.mtime.toISOString(), duration: wavDuration(path.join(dir, f)), droppedIn: true };
        changed = true;
      } else if (entry.takes[f].duration == null) {
        const d = wavDuration(path.join(dir, f));
        if (d != null) {
          entry.takes[f].duration = d;
          changed = true;
        }
      }
    }
    for (const f of Object.keys(entry.takes)) {
      if (!files.includes(f)) {
        delete entry.takes[f];
        changed = true;
      }
    }
    if (!entry.active || !entry.takes[entry.active]) {
      const newest = Object.entries(entry.takes).sort((a, b) => (a[1].recordedAt < b[1].recordedAt ? 1 : -1))[0];
      const next = newest ? newest[0] : null;
      if (next !== entry.active) {
        entry.active = next;
        changed = true;
      }
    }
    if (!entry.active && !Object.keys(entry.takes).length) {
      delete m.clips[clip.id];
    }
  }
  if (changed) writeManifest(m);
  return m;
}

export function readTiming(clipId) {
  return readJson(path.join(TIMINGS, `${clipId}.json`), null);
}

/** Duration of a PCM WAV from its header, or null for other formats. */
export function wavDuration(file) {
  if (!/\.wav$/i.test(file)) return null;
  try {
    const fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(Math.min(fs.fstatSync(fd).size, 1 << 16));
    fs.readSync(fd, buf, 0, buf.length, 0);
    const size = fs.fstatSync(fd).size;
    fs.closeSync(fd);
    if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') return null;
    let off = 12;
    let byteRate = 0;
    while (off + 8 <= buf.length) {
      const id = buf.toString('ascii', off, off + 4);
      const len = buf.readUInt32LE(off + 4);
      if (id === 'fmt ') byteRate = buf.readUInt32LE(off + 16);
      if (id === 'data') {
        const dataLen = Math.min(len, size - off - 8);
        return byteRate ? dataLen / byteRate : null;
      }
      off += 8 + len + (len % 2);
    }
  } catch {
    /* unreadable */
  }
  return null;
}

/** Status of every clip: 'ok' | 'stale' | 'missing', plus alignment info. */
export function clipStatus(clip, manifest) {
  const entry = manifest.clips[clip.id];
  const take = entry?.active ? entry.takes[entry.active] : null;
  if (!take) return { status: 'missing' };
  const timing = readTiming(clip.id);
  const aligned = !!timing && timing.take === entry.active && timing.textHash === clip.hash;
  return {
    status: take.textHash === clip.hash ? 'ok' : 'stale',
    file: entry.active,
    duration: take.duration,
    aligned,
    mismatches: aligned ? timing.mismatches || [] : [],
  };
}
