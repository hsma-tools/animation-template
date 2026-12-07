// What a render is called, worked out from the settings it was made with.
//
// Shared by tools/render.mjs (which writes the file) and tools/site.mjs (which looks for it), so the
// two can never disagree about a name. The rule: start from the project's slug and add one part for
// every setting that differs from the project's own default (project.config.js, src/music.js). An
// ordinary render of the whole video therefore stays out/<slug>.mp4, while any two renders made with
// different settings get different names and cannot overwrite each other.

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './manifest.mjs';

const { project } = await import(pathToFileURL(path.join(ROOT, 'project.config.js')).href);
const { FORMATS, projectFormats, projectPortraitLayouts } = await import(pathToFileURL(path.join(ROOT, 'src/formats.js')).href);
const { music: defaultMusic } = await import(pathToFileURL(path.join(ROOT, 'src/music.js')).href);

export const DEFAULT_FPS = 30;

/**
 * A short, file-name-safe stem for a music file: whole words from its name, at most 24 characters.
 * 'assets/music/nocopybeats-neon-afterglow-02synthwave-….mp3' -> 'nocopybeats-neon'
 */
export function musicSlug(file) {
  const base = file.split('/').pop().replace(/\.\w+$/, '').toLowerCase();
  const words = base.split(/[^a-z0-9]+/).filter(Boolean);
  let slug = '';
  for (const w of words) {
    const next = slug ? `${slug}-${w}` : w;
    if (slug && next.length > 24) break;
    slug = next;
  }
  return slug.slice(0, 24) || 'music';
}

/**
 * The name a render with these settings is written to, without the extension.
 *
 * Every field is optional: anything left out means the project's own default, and adds nothing to the
 * name. The parts are added in a fixed order, so a given set of settings always gives the same name.
 *
 * @param {object} [s]
 * @param {string} [s.brand]            a brand name; default project.brand
 * @param {string} [s.bg]               single | dark | mixed; default project.background
 * @param {string} [s.format]           landscape | portrait; default the project's first format
 * @param {string} [s.portraitLayout]   social | centred; default the project's first layout
 * @param {boolean} [s.captionsOn]      captions drawn into the picture; default the format's own
 * @param {string} [s.motion]           a motion feel (src/lib/feel.js); default project.motion
 * @param {?string} [s.opener]          an opening style (src/lib/openers.js); default each scene's own
 * @param {?string} [s.musicFile]       the track's path, or null for no music; default src/music.js
 * @param {?string} [s.scene]           a scene id such as 's07'; default the whole video
 * @param {?number} [s.from]            range start in seconds
 * @param {?number} [s.to]              range end in seconds
 * @param {boolean} [s.rawVoice]        the takes without the voice polish in src/voice.js
 * @param {boolean} [s.duckEstimated]   duck the music under unrecorded clips too
 * @param {number} [s.fps]              frames per second; default 30
 * @returns {string} e.g. 'my-video-paper-bg-mixed-s07-nomusic'
 */
export function renderStem(s = {}) {
  const format = s.format ?? projectFormats(project)[0];
  if (!FORMATS[format]) throw new Error(`Unknown format "${format}"`);
  const brand = s.brand ?? project.brand;
  const bg = s.bg ?? (project.background ?? 'single');
  const portraitLayout = s.portraitLayout ?? projectPortraitLayouts(project)[0];
  const captionsOn = s.captionsOn ?? FORMATS[format].captions.on;
  const motion = s.motion ?? (project.motion ?? 'steady');
  const musicFile = s.musicFile === undefined ? (defaultMusic.file ?? null) : s.musicFile;
  const fps = s.fps ?? DEFAULT_FPS;

  // Defaults to compare against.
  const projectFormat = projectFormats(project)[0];
  const projectLayout = projectPortraitLayouts(project)[0];
  const projectMotion = project.motion ?? 'steady';
  const defaultMusicFile = defaultMusic.file ?? null;

  let name = project.slug;
  // 1-7: the look. Only what differs from project.config.js.
  if (brand !== project.brand) name += `-${brand}`;
  if (bg !== (project.background ?? 'single')) name += `-bg-${bg}`;
  if (format !== projectFormat) name += `-${format}`;
  if (format === 'portrait' && portraitLayout !== projectLayout) name += `-${portraitLayout}`;
  if (captionsOn !== FORMATS[format].captions.on) name += captionsOn ? '-captions' : '-nocaptions';
  if (motion !== projectMotion) name += `-motion-${motion}`;
  if (s.opener) name += `-opener-${s.opener}`;
  // 8-9: which part of the video.
  if (s.scene) name += `-${s.scene}`;
  if (s.from != null || s.to != null) name += `-${Number(s.from ?? 0).toFixed(0)}-${Number(s.to ?? 0).toFixed(0)}s`;
  // 10-13: the sound and the frame rate.
  if (musicFile !== defaultMusicFile) name += musicFile ? `-music-${musicSlug(musicFile)}` : '-nomusic';
  if (s.rawVoice) name += '-rawvoice';
  if (s.duckEstimated) name += '-duckest';
  if (fps !== DEFAULT_FPS) name += `-${fps}fps`;
  return name;
}
