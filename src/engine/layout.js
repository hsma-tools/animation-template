// Turns the script + recorded audio + word timings into absolute times.
// Pure function: no DOM, so the Node tools (status, render) can use it too.
//
// Rules:
//  - Clips play in order. A clip starts at the later of
//      (previous clip end + gap)  and  (any hold from the previous clip's cues)
//  - A scene can hold the narration: holds: { cueName: seconds } means "after this cue,
//    at least `seconds` must pass before the next clip starts". The visual never gets cut short;
//    the narration waits instead.
//  - Missing audio -> duration estimated at WPM. Missing word timings -> cue placed
//    in proportion to its position in the text.

import { allClips } from '../script/text.js';
import { project } from '../../project.config.js';

export const DEFAULTS = {
  wpm: project.wpm,
  clipGap: 0.4, // silence between clips within a scene
  lead: 0.5, // time from scene start to its first clip
  tail: 1.0, // time from last clip end to scene end
};

/**
 * @param {object} p
 * @param {Array} p.scenes                 narration scenes
 * @param {Record<string, object>} p.sceneModules  sceneId -> module ({ holds, lead, tail, minDuration })
 * @param {Record<string, object>} p.takes  clipId -> { duration, status: 'ok'|'stale', file }  (only recorded clips)
 * @param {Record<string, object>} p.timings clipId -> { words: [{start,end}|null] } (only valid ones)
 */
export function computeLayout({ scenes, sceneModules = {}, takes = {}, timings = {}, opts = {} }) {
  const o = { ...DEFAULTS, ...opts };
  const clips = allClips(scenes);
  const byScene = new Map(scenes.map((s) => [s.id, []]));
  for (const c of clips) byScene.get(c.sceneId).push(c);

  const outScenes = [];
  const outClips = [];
  const cues = {};
  const cueClip = {};
  let t = 0;

  scenes.forEach((scene, sceneIndex) => {
    const mod = sceneModules[scene.id] || {};
    const holds = mod.holds || {};
    const sceneStart = t;
    let cursor = sceneStart + (mod.lead ?? o.lead);
    let sceneEndMin = sceneStart + (mod.minDuration ?? 0);
    const sceneClips = [];

    for (const c of byScene.get(scene.id)) {
      const take = takes[c.id];
      const timing = take && timings[c.id];
      const estimated = !(take && take.duration > 0);
      const duration = estimated ? (c.parsed.words.length / o.wpm) * 60 : take.duration;
      const start = cursor;
      const rel = makeWordTime(c.parsed, duration, timing);
      const wordTime = (i) => start + rel(i);

      const cueTimes = {};
      let holdUntil = 0;
      for (const [name, idx] of Object.entries(c.parsed.cues)) {
        cueTimes[name] = wordTime(idx);
        cues[name] = cueTimes[name];
        cueClip[name] = c.id;
        if (holds[name] != null) holdUntil = Math.max(holdUntil, cueTimes[name] + holds[name]);
      }
      const end = start + duration;
      if (holds[c.id] != null) holdUntil = Math.max(holdUntil, end + holds[c.id]);

      const clip = {
        id: c.id,
        sceneId: scene.id,
        text: c.text,
        words: c.parsed.words,
        hash: c.hash,
        start,
        end,
        duration,
        estimated,
        aligned: !!timing,
        status: !take ? 'missing' : take.status === 'stale' ? 'stale' : 'ok',
        file: take?.file || null,
        url: take?.url || null,
        cueTimes,
        wordTime,
        holdUntil,
      };
      sceneClips.push(clip);
      outClips.push(clip);
      cursor = Math.max(end + o.clipGap, holdUntil);
      sceneEndMin = Math.max(sceneEndMin, holdUntil);
    }

    const last = sceneClips[sceneClips.length - 1];
    const end = Math.max(last ? last.end + (mod.tail ?? o.tail) : cursor, sceneEndMin);
    outScenes.push({ id: scene.id, index: sceneIndex, title: scene.title, start: sceneStart, end, clips: sceneClips });
    t = end;
  });

  return {
    total: t,
    scenes: outScenes,
    clips: outClips,
    cues,
    cueClip,
    sceneAt(time) {
      return outScenes.find((s) => time >= s.start && time < s.end) || outScenes[outScenes.length - 1];
    },
    clipAt(time) {
      return outClips.find((c) => time >= c.start && time < c.end) || null;
    },
  };
}

/** Returns i -> seconds from clip start for word index i (i == words.length -> duration). */
function makeWordTime(parsed, duration, timing) {
  const n = parsed.words.length;
  const prop = (i) => (i >= n ? duration : (duration * parsed.charStart[i]) / parsed.totalChars);
  if (!timing || !Array.isArray(timing.words) || timing.words.length !== n) return prop;

  // Known anchors from alignment; interpolate (by character position) between them.
  const known = [];
  timing.words.forEach((w, i) => {
    if (w && typeof w.start === 'number') known.push([i, Math.min(w.start, duration)]);
  });
  if (!known.length) return prop;
  const charAt = (i) => (i >= n ? parsed.totalChars : parsed.charStart[i]);
  const anchors = [[-1, 0, 0], ...known.map(([i, s]) => [i, s, charAt(i)]), [n, duration, parsed.totalChars]];

  return (i) => {
    if (i >= n) return duration;
    let k = 0;
    while (k < anchors.length - 1 && anchors[k + 1][0] <= i) k++;
    const [ia, ta, ca] = anchors[k];
    if (ia === i) return ta;
    const [, tb, cb] = anchors[Math.min(k + 1, anchors.length - 1)];
    const c = charAt(i);
    return cb === ca ? ta : ta + ((tb - ta) * (c - ca)) / (cb - ca);
  };
}

export function fmtTime(s) {
  if (!isFinite(s)) return '–';
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${m}:${r.toFixed(1).padStart(4, '0')}`;
}
