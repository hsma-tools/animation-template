// The player: loads state from the dev server, lays out the timeline, builds the stage,
// and plays/seeks. Used by the preview page, the record page ("play in context") and the renderer.

import { scenes } from '../script/narration.js';
import { allClips } from '../script/text.js';
import { sceneModules } from '../scenes/index.js';
import { computeLayout } from './layout.js';
import { buildStage } from './stage.js';
import { AudioEngine } from './audio.js';
import { musicEnvelope, resolveMusicFile, trackSettings } from './music.js';
import { setBrand, brand, setBackgroundMode, setMotion, brandWarning } from '../theme.js';
import { state as themeState } from '../themeState.js';
import { brands } from '../brands/index.js';
import { registerFonts } from '../brands/fonts.js';
import { FORMATS, projectFormats, setPortraitLayout, projectPortraitLayout } from '../formats.js';
import { project } from '../../project.config.js';

registerFonts(Object.values(brands));

export async function fetchState() {
  const r = await fetch('api/state.json', { cache: 'no-store' });
  if (!r.ok) throw new Error(`Could not load state (${r.status})`);
  return r.json();
}

/**
 * voiceFx: play the voice-polished takes (src/voice.js) when the server offers them. The record page
 * turns it off so a new, unsaved take is heard alongside raw takes; the renderer processes its own.
 * music: which track to start with: a file name in assets/music/, 'none', or undefined for the default
 * (music.file in src/music.js). Change it later with setMusicTrack.
 * format: the frame format, a key of src/formats.js FORMATS (default landscape). captions: draw captions into the
 * picture, true or false; null (the default) follows the format. Change either later with setFormat / setCaptions.
 * portraitLayout: where the vertical picture sits, a key of src/formats.js PORTRAIT_LAYOUTS (default: the project's
 * portraitLayout). Change it later with setPortraitLayout.
 */
export function createPlayer({ svg, onFrame = () => {}, onLayout = () => {}, loadAudio = true, loadMusic = loadAudio, voiceFx = true, music: musicChoice, format = 'landscape', captions = null, portraitLayout = projectPortraitLayout(project) }) {
  if (!FORMATS[format]) throw new Error(`Unknown format "${format}"`);
  setPortraitLayout(portraitLayout);
  let formatName = format;
  let captionsChoice = captions;
  const audio = new AudioEngine();
  let state = { clips: {}, timings: {} };
  let buffers = {};
  const overrides = {};
  let layout = null;
  let tl = null;
  let warnings = [];
  let t = 0;
  let playing = false;
  let rate = 1;
  let range = null; // { from, to, loop }
  let raf = 0;
  let musicTrack = trackSettings(resolveMusicFile(musicChoice)); // the chosen track's settings, or null
  const musicBuffers = {}; // decoded tracks, by file, so switching back is instant
  let musicBuffer = null;
  let musicEnv = [];
  let musicOn = true;
  let musicLevels = {}; // { level, underVoice } in dB, tried in the preview in place of the track's own
  let duckMissing = false; // duck the music under unrecorded clips too (estimated timing)
  let musicWarning = null;
  let fxOn = voiceFx;
  const clipUrl = (c) => (fxOn && c.fxUrl) || c.url;

  function relayout() {
    const clips = allClips(scenes);
    const takes = {};
    const timings = {};
    for (const c of clips) {
      const s = state.clips[c.id];
      const ov = overrides[c.id];
      if (ov) {
        takes[c.id] = { duration: ov.duration, status: 'ok', file: '(unsaved take)' };
        continue;
      }
      if (!s) continue;
      const buf = buffers[c.id];
      takes[c.id] = { duration: buf?.duration ?? s.duration ?? 0, status: s.textHash === c.hash ? 'ok' : 'stale', file: s.active, url: s.url };
      const tm = state.timings[c.id];
      if (tm && !tm.error && tm.take === s.active && tm.textHash === c.hash) timings[c.id] = tm;
    }
    layout = computeLayout({ scenes, sceneModules, takes, timings });
    ({ tl, warnings } = buildStage(svg, layout, sceneModules, {
      music: musicTrack,
      format: formatName,
      captions: captionsChoice,
      warnFallback: projectFormats(project).includes(formatName),
    }));
    if (musicWarning) warnings = [...warnings, musicWarning];
    if (brandWarning) warnings = [...warnings, brandWarning];
    updateMusicEnv();
    t = Math.min(t, layout.total);
    tl.time(t, false);
    onLayout(layout, { state, warnings });
    onFrame(t);
  }

  function updateMusicEnv() {
    musicEnv = musicTrack && layout ? musicEnvelope(layout, { ...musicTrack, ...musicLevels, duckMissing }) : [];
  }

  async function loadClipBuffers() {
    const next = {};
    await Promise.all(
      Object.entries(state.clips).map(async ([id, c]) => {
        const url = clipUrl(c);
        try {
          next[id] = await audio.load(url);
        } catch (e) {
          console.warn(`Could not decode ${url}:`, e.message);
          // A failed polished copy falls back to the raw take, so playback never goes silent.
          if (url !== c.url) next[id] = await audio.load(c.url).catch(() => undefined);
        }
      }),
    );
    buffers = next;
  }

  async function load() {
    const wasPlaying = playing;
    if (wasPlaying) pause();
    try {
      state = await fetchState();
    } catch (e) {
      console.warn(e.message, '— previewing on estimated timing only');
      state = { clips: {}, timings: {} };
    }
    buffers = {};
    if (loadAudio) {
      await loadClipBuffers();
      await loadMusicBuffer();
    }
    relayout();
    if (wasPlaying) play();
  }

  async function loadMusicBuffer() {
    musicWarning = null;
    musicBuffer = null;
    if (!loadMusic || !musicTrack) return;
    const { file } = musicTrack;
    if (!musicBuffers[file]) {
      try {
        musicBuffers[file] = await audio.load(encodeURI(file));
      } catch (e) {
        musicWarning = `music file not found or unreadable: ${file}`;
        console.warn(musicWarning, e.message);
        return;
      }
    }
    if (musicTrack?.file === file) musicBuffer = musicBuffers[file]; // unless another track was picked meanwhile
  }

  function scheduled() {
    return layout.clips.map((c) => ({ start: c.start, end: c.end, buffer: overrides[c.id] || buffers[c.id] || null }));
  }

  function musicNow() {
    return musicOn && musicBuffer ? { buffer: musicBuffer, env: musicEnv, startOffset: musicTrack.startOffset, loop: musicTrack.loop } : null;
  }

  function frame() {
    if (!playing) return;
    t = audio.now();
    const stopAt = range ? range.to : layout.total;
    if (t >= stopAt) {
      if (range?.loop) {
        t = range.from;
        audio.start(t, scheduled(), rate, musicNow());
      } else {
        t = stopAt;
        tl.time(t, false);
        onFrame(t);
        pause();
        return;
      }
    }
    tl.time(t, false);
    onFrame(t);
    raf = requestAnimationFrame(frame);
  }

  async function play() {
    if (!layout) return;
    if (t >= (range ? range.to : layout.total) - 0.05) t = range ? range.from : 0;
    playing = true;
    await audio.start(t, scheduled(), rate, musicNow());
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(raf);
    audio.stop();
    onFrame(t);
  }

  function seek(time) {
    t = Math.max(0, Math.min(time, layout ? layout.total : 0));
    tl?.time(t, false);
    if (playing) audio.start(t, scheduled(), rate, musicNow());
    onFrame(t);
  }

  return {
    load,
    relayout,
    play,
    pause,
    seek,
    toggle: () => (playing ? pause() : play()),
    /** Play [from, to] once, or loop it. Pass null to clear. */
    setRange(r) {
      range = r;
    },
    setRate(r) {
      rate = r;
      if (playing) audio.start(t, scheduled(), rate, musicNow());
    },
    /** Switch brand style (a key of the brand registry, src/brands/index.js) and rebuild the stage. Timing is unaffected. */
    setBrand(name) {
      setBrand(name);
      if (layout) relayout();
    },
    get brand() {
      return brand().name;
    },
    /** Switch background mode ('single' | 'dark' | 'mixed') and rebuild the stage. Timing is unaffected. */
    setBackgroundMode(mode) {
      setBackgroundMode(mode);
      if (layout) relayout();
    },
    get backgroundMode() {
      return themeState.bgMode;
    },
    /** Switch the motion feel (a key of src/lib/feel.js MOTIONS) and rebuild the stage. Timing is unaffected. */
    setMotion(name) {
      setMotion(name);
      if (layout) relayout();
    },
    get motion() {
      return themeState.motion;
    },
    /** Override the opening style every opener() call asks for (src/lib/openers.js), or null for the scenes' own. */
    setOpener(name) {
      themeState.opener = name || null;
      if (layout) relayout();
    },
    get opener() {
      return themeState.opener;
    },
    /**
     * Switch the frame format (a key of src/formats.js FORMATS) and rebuild the stage. Timing is unaffected. Captions
     * in the picture go back to the new format's default.
     */
    setFormat(name) {
      if (!FORMATS[name]) throw new Error(`Unknown format "${name}"`);
      formatName = name;
      captionsChoice = null;
      if (layout) relayout();
    },
    get format() {
      return formatName;
    },
    /** Where the vertical picture sits: a key of src/formats.js PORTRAIT_LAYOUTS. Rebuilds the stage in portrait. */
    setPortraitLayout(name) {
      setPortraitLayout(name);
      if (layout && formatName === 'portrait') relayout();
    },
    get portraitLayout() {
      return FORMATS.portrait.layout;
    },
    /** Captions drawn into the picture: true, false, or null to follow the format's default. Rebuilds the stage. */
    setCaptions(on) {
      captionsChoice = on;
      if (layout) relayout();
    },
    /** Whether captions are drawn into the picture now. */
    get captions() {
      return captionsChoice ?? FORMATS[formatName].captions.on;
    },
    /** Background music on or off (preview toggle). */
    setMusic(on) {
      musicOn = on;
      if (playing) audio.start(t, scheduled(), rate, musicNow());
    },
    /** Try other music levels: { level, underVoice } in dB, each in place of the track's own (preview sliders). */
    setMusicLevels(levels) {
      musicLevels = { ...levels };
      updateMusicEnv();
      if (playing) audio.start(t, scheduled(), rate, musicNow());
    },
    /** The chosen track's own levels (src/music.js), or null with no music. */
    get musicDefaults() {
      return musicTrack ? { level: musicTrack.level, underVoice: musicTrack.underVoice } : null;
    },
    /** Duck the music under unrecorded clips as well (preview toggle). Default: only under recorded ones. */
    setDuckEstimated(on) {
      duckMissing = on;
      updateMusicEnv();
      if (playing) audio.start(t, scheduled(), rate, musicNow());
    },
    get hasMusic() {
      return !!musicBuffer;
    },
    /** Pick the background track: a path like 'assets/music/x.mp3', or null for none (preview menu). */
    async setMusicTrack(file) {
      musicTrack = trackSettings(file);
      if (loadAudio) await loadMusicBuffer();
      if (layout) relayout(); // the envelope and any warning
      if (playing) audio.start(t, scheduled(), rate, musicNow());
    },
    /** The chosen track's path, or null. */
    get musicTrack() {
      return musicTrack?.file ?? null;
    },
    /** The audio files in assets/music/, as paths (from the dev server). */
    get musicFiles() {
      return state.musicFiles || [];
    },
    /** Voice polish on or off (preview toggle). Same lengths either way, so no re-layout. */
    async setVoiceFx(on) {
      fxOn = on;
      if (!loadAudio) return;
      await loadClipBuffers();
      if (playing) audio.start(t, scheduled(), rate, musicNow());
    },
    /** True when the server offers polished takes (voice.enabled in src/voice.js). */
    get hasVoiceFx() {
      return !!state.voiceFx;
    },
    /** Use an unsaved AudioBuffer for a clip (record page). null to clear. */
    setOverride(clipId, buffer) {
      if (buffer) overrides[clipId] = buffer;
      else delete overrides[clipId];
      relayout();
    },
    get time() {
      return t;
    },
    get playing() {
      return playing;
    },
    get layout() {
      return layout;
    },
    get state() {
      return state;
    },
    get warnings() {
      return warnings;
    },
    get buffers() {
      return buffers;
    },
    audio,
  };
}
