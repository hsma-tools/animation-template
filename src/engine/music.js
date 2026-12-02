// The music volume curve, worked out from the layout. Pure: used by the preview (Web Audio
// gain automation) and by the renderer (an ffmpeg gain track), so both sound the same.

import { music, tracks } from '../music.js';

export const MUSIC_DIR = 'assets/music';
export const MUSIC_EXT = /\.(mp3|wav|ogg|m4a|flac|aac|opus)$/i;

/**
 * Which music file a choice means: undefined or '' = the default (music.file), 'none' = no music,
 * a bare file name = that file in assets/music/, anything with a '/' = that path.
 */
export function resolveMusicFile(choice) {
  if (choice == null || choice === '') return music.file ?? null;
  if (choice === 'none') return null;
  return choice.includes('/') ? choice : `${MUSIC_DIR}/${choice}`;
}

/** The settings for one track: `music`, overridden by its `tracks` entry. null for no music. */
export function trackSettings(file) {
  if (!file) return null;
  const { file: _default, ...shared } = music;
  return { ...shared, ...(tracks[file.split('/').pop()] || {}), file };
}

export const dbToGain = (db) => Math.pow(10, db / 20);

/**
 * Breakpoints [[t, gain], …] (linear gain, sorted by t, piecewise-linear between them).
 * @param {{ clips: {start:number, end:number}[], total: number }} layout
 * @param {object} cfg  see src/music.js
 */
export function musicEnvelope({ clips, total }, cfg) {
  const base = dbToGain(cfg.level);
  const low = dbToGain(cfg.underVoice);
  const attack = Math.max(0, cfg.attack);
  const release = Math.max(0, cfg.release);
  const gap = Math.max(cfg.mergeGap ?? 0, attack + release);

  // Narration intervals, with short gaps merged so the music doesn't pump between clips.
  const spans = [];
  // Clips with no recording play no voice, so by default the music doesn't duck under them
  // (cfg.duckMissing = true ducks under their estimated timing, to preview the final mix).
  const voiced = cfg.duckMissing ? clips : clips.filter((c) => c.status !== 'missing');
  for (const c of [...voiced].sort((a, b) => a.start - b.start)) {
    const last = spans[spans.length - 1];
    if (last && c.start - last.end < gap) last.end = Math.max(last.end, c.end);
    else spans.push({ start: c.start, end: c.end });
  }

  // Ducking curve.
  const duck = [[0, base]];
  for (const { start, end } of spans) {
    if (start - attack <= 0) duck.splice(0, duck.length, [0, low]);
    else duck.push([start - attack, base], [start, low]);
    duck.push([end, low], [end + release, base]);
  }

  // Fade in and out over the whole video.
  const fadeIn = Math.min(Math.max(0, cfg.fadeIn), total / 2);
  const fadeOut = Math.min(Math.max(0, cfg.fadeOut), total / 2);
  const fade = [[0, fadeIn > 0 ? 0 : 1], [fadeIn, 1], [total - fadeOut, 1], [total, fadeOut > 0 ? 0 : 1]];

  const times = [...new Set([...duck, ...fade].map(([t]) => t).filter((t) => t >= 0 && t <= total))].sort((a, b) => a - b);
  return times.map((t) => [t, gainAt(duck, t) * gainAt(fade, t)]);
}

/**
 * Prepare a track for seamless looping: cut it at loop.end and crossfade its last
 * loop.crossfade seconds into the audio that follows loop.start. Playing the result straight
 * through, then repeating loopStart–loopEnd, has no join. The crossfade is linear, which suits
 * loop points where the music repeats itself.
 * @param {Float32Array[]} channels
 * @param {{start:number, end:number, crossfade:number}|null} loop  null = repeat the whole file
 * @returns {{ channels: Float32Array[], loopStart: number, loopEnd: number }}  times in seconds
 */
export function loopMusic(channels, sampleRate, loop) {
  const length = channels[0].length;
  const whole = { channels, loopStart: 0, loopEnd: length / sampleRate };
  if (!loop) return whole;
  const end = Math.min(length, Math.round(loop.end * sampleRate));
  const start = Math.max(0, Math.round(loop.start * sampleRate));
  const fade = Math.max(0, Math.round(loop.crossfade * sampleRate));
  if (start + fade >= end - fade) return whole; // doesn't fit this track
  const out = channels.map((ch) => {
    const x = ch.slice(0, end);
    for (let i = 0; i < fade; i++) {
      const w = i / fade;
      x[end - fade + i] = ch[end - fade + i] * (1 - w) + ch[start + i] * w;
    }
    return x;
  });
  return { channels: out, loopStart: (start + fade) / sampleRate, loopEnd: end / sampleRate };
}

/** Position in the prepared track after t of playing it (works in seconds or samples). */
export function loopPosition(t, loopStart, loopEnd) {
  return t < loopEnd ? Math.max(0, t) : loopStart + ((t - loopStart) % (loopEnd - loopStart));
}

/** Gain at time t on a breakpoint list. */
export function gainAt(env, t) {
  if (!env.length) return 0;
  if (t <= env[0][0]) return env[0][1];
  for (let i = 1; i < env.length; i++) {
    const [t1, g1] = env[i];
    if (t <= t1) {
      const [t0, g0] = env[i - 1];
      return t1 === t0 ? g1 : g0 + ((g1 - g0) * (t - t0)) / (t1 - t0);
    }
  }
  return env[env.length - 1][1];
}
