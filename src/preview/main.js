// Preview page. Also the render target: ?render gives a bare 1920×1080 stage
// driven by window.anim.seek(t) (see tools/render.mjs).

import { createPlayer } from '../engine/player.js';
import { fmtTime } from '../engine/layout.js';
import { buildCaptions } from '../engine/captions.js';
import { createScrubber } from './scrubber.js';
import { brands, allFontsToLoad, BG_MODES } from '../brands/index.js';
import { theme } from '../theme.js';

const params = new URLSearchParams(location.search);
const renderMode = params.has('render');
const $ = (id) => document.getElementById(id);
const svg = $('stage');

let captions = [];
let lastStripKey = '';

const player = createPlayer({
  svg,
  loadMusic: !renderMode, // the renderer mixes the music with ffmpeg
  voiceFx: !renderMode, // and polishes the voice itself (tools/voice-fx.mjs)
  music: params.get('music') ?? undefined, // a file name in assets/music/, or 'none'; default from src/music.js
  onLayout(layout, { warnings }) {
    captions = buildCaptions(layout);
    if (renderMode) return;
    scrubber.setLayout(layout);
    fillSceneSelect(layout);
    fillMusicSelect();
    summarise(layout, warnings);
    lastStripKey = '';
    updateLoopRange();
  },
  onFrame(t) {
    if (renderMode) return;
    $('time').textContent = `${fmtTime(t)} / ${fmtTime(player.layout?.total ?? 0)}`;
    $('play').textContent = player.playing ? '❚❚' : '▶';
    scrubber.setTime(t);
    updateStrip(t);
    updateCaption(t);
    if (player.layout) $('scene-select').value = player.layout.sceneAt(t).id;
  },
});

// ---------------- Render mode ----------------
if (renderMode) {
  document.body.classList.add('render');
  window.anim = {
    ready: (async () => {
      await player.load();
      // Fonts and logo images load lazily: wait for them so the first rendered frames are complete.
      await Promise.all(allFontsToLoad.map((f) => document.fonts.load(f)));
      await document.fonts.ready;
      const urls = [...new Set([...svg.querySelectorAll('image')].map((im) => im.getAttribute('href')))];
      await Promise.all(urls.map((u) => new Promise((res) => {
        const img = new Image();
        img.onload = img.onerror = () => res();
        img.src = u;
      }).then(() => null)));
      return true;
    })(),
    seek: (t) => player.seek(t),
    info() {
      const L = player.layout;
      return {
        total: L.total,
        scenes: L.scenes.map((s) => ({ id: s.id, title: s.title, start: s.start, end: s.end })),
        clips: L.clips.map((c) => ({ id: c.id, start: c.start, end: c.end, status: c.status, url: c.url, file: c.file })),
        cues: L.cues, // cue name -> time; tools/frames.mjs takes a still after each one
        captions,
        warnings: player.warnings,
      };
    },
  };
}

// ---------------- Interactive preview ----------------
const scrubber = renderMode ? null : createScrubber($('scrubber'), { onSeek: (t) => player.seek(t) });

function fillSceneSelect(layout) {
  const sel = $('scene-select');
  sel.replaceChildren(
    ...layout.scenes.map((s, i) => {
      const o = document.createElement('option');
      o.value = s.id;
      o.textContent = `${i + 1}. ${s.title}  (${fmtTime(s.end - s.start)})`;
      return o;
    }),
  );
}

function summarise(layout, warnings) {
  const n = layout.clips.length;
  const ok = layout.clips.filter((c) => c.status === 'ok').length;
  const stale = layout.clips.filter((c) => c.status === 'stale').length;
  const aligned = layout.clips.filter((c) => c.aligned).length;
  const est = layout.clips.some((c) => c.estimated);
  const align = player.state.align;
  const parts = [
    `<span class="ok">● ${ok}/${n} recorded</span>`,
    stale ? `<span class="stale">⚠ ${stale} stale (wording changed)</span>` : '',
    `${aligned}/${n} word-aligned`,
    `runtime ${fmtTime(layout.total)}${est ? ' (partly estimated)' : ''}`,
    player.hasMusic ? `♪ ${player.musicTrack.split('/').pop()}` : '',
    player.hasVoiceFx ? ($('voicefx').checked ? '🎙 voice polish' : '🎙 raw voice') : '',
    align?.running ? '⟳ aligning…' : '',
    align && !align.available ? '<span class="warn">alignment not set up (npm run setup:align)</span>' : '',
    align?.error ? `<span class="warn">alignment: ${align.error}</span>` : '',
    ...warnings.map((w) => `<span class="warn">${w}</span>`),
  ];
  $('summary').innerHTML = parts.filter(Boolean).join(' · ');
}

/** The music menu: "No music", then every audio file in assets/music/. */
function fillMusicSelect() {
  const sel = $('music-track');
  const files = [...player.musicFiles];
  const current = player.musicTrack;
  const name = (f) => f.split('/').pop();
  const option = (value, label) => Object.assign(document.createElement('option'), { value, textContent: label });
  const opts = [option('none', 'No music'), ...files.map((f) => option(name(f), name(f).replace(/\.\w+$/, '')))];
  // A chosen track that isn't on disk still shows, so it's clear why there is no music.
  if (current && !files.includes(current)) opts.push(option(name(current), `${name(current)} (missing)`));
  sel.replaceChildren(...opts);
  sel.value = current ? name(current) : 'none';
}

function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

function updateStrip(t) {
  const L = player.layout;
  if (!L) return;
  const clip = L.clipAt(t) || L.clips.filter((c) => c.start <= t).pop() || L.clips[0];
  let now = -1;
  for (let i = 0; i < clip.words.length; i++) if (clip.wordTime(i) <= t) now = i;
  const fired = Object.values(clip.cueTimes).filter((ct) => ct <= t).length;
  const key = `${clip.id}|${now}|${fired}`;
  if (key === lastStripKey) return;
  lastStripKey = key;

  const cueAt = {};
  for (const [name, ct] of Object.entries(clip.cueTimes)) {
    const idx = clip.words.findIndex((_, i) => Math.abs(clip.wordTime(i) - ct) < 1e-6);
    (cueAt[idx === -1 ? clip.words.length : idx] ||= []).push([name, ct <= t]);
  }
  const status = { ok: clip.aligned ? '● recorded · aligned' : '● recorded · not aligned yet', stale: '⚠ stale: wording changed', missing: '○ not recorded (estimated timing)' }[clip.status];
  let html = `<span class="meta">${clip.id} · ${status}</span>`;
  const cueTags = (i) => (cueAt[i] || []).map(([n, f]) => `<span class="cue${f ? ' fired' : ''}">${n}</span>`).join('');
  clip.words.forEach((w, i) => {
    html += cueTags(i) + `<span class="w${i < now ? ' past' : i === now ? ' now' : ''}">${escapeHtml(w)}</span> `;
  });
  html += cueTags(clip.words.length);
  $('script-strip').innerHTML = html;
}

function updateCaption(t) {
  const el = $('caption');
  if (!$('cc').checked) return (el.hidden = true);
  const c = captions.find((x) => t >= x.start && t < x.end);
  el.hidden = !c;
  if (c) {
    el.textContent = c.text;
    el.style.fontFamily = theme.font;
  }
}

function updateLoopRange() {
  const L = player.layout;
  if (!L) return;
  if ($('loop').checked) {
    const s = L.sceneAt(player.time);
    const r = { from: s.start, to: s.end, loop: true };
    player.setRange(r);
    scrubber.setRange(r);
  } else {
    player.setRange(null);
    scrubber.setRange(null);
  }
}

function jumpScene(delta) {
  const L = player.layout;
  const i = L.scenes.indexOf(L.sceneAt(player.time));
  const s = L.scenes[Math.max(0, Math.min(L.scenes.length - 1, i + delta))];
  player.seek(s.start);
  updateLoopRange();
}

if (!renderMode) {
  $('play').onclick = () => player.toggle();
  $('scene-select').onchange = (e) => {
    player.seek(player.layout.scenes.find((s) => s.id === e.target.value).start);
    updateLoopRange();
  };
  const brandSel = $('brand');
  brandSel.replaceChildren(...Object.values(brands).map((b) => Object.assign(document.createElement('option'), { value: b.name, textContent: b.label })));
  brandSel.value = player.brand;
  const setBrandUi = (name) => {
    player.setBrand(name);
    brandSel.value = name;
    const u = new URL(location.href);
    u.searchParams.set('brand', name);
    history.replaceState(null, '', u);
  };
  brandSel.onchange = (e) => setBrandUi(e.target.value);
  const bgSel = $('bg-mode');
  bgSel.value = player.backgroundMode;
  const setBgUi = (mode) => {
    player.setBackgroundMode(mode);
    bgSel.value = mode;
    const u = new URL(location.href);
    u.searchParams.set('bg', mode);
    history.replaceState(null, '', u);
  };
  bgSel.onchange = (e) => setBgUi(e.target.value);
  $('music-track').onchange = async (e) => {
    const choice = e.target.value; // a file name, or 'none'
    await player.setMusicTrack(choice === 'none' ? null : `assets/music/${choice}`);
    const u = new URL(location.href);
    u.searchParams.set('music', choice);
    history.replaceState(null, '', u);
  };
  $('loop').onchange = updateLoopRange;
  $('rate').onchange = (e) => player.setRate(Number(e.target.value));
  $('cc').onchange = () => updateCaption(player.time);
  $('music').onchange = (e) => player.setMusic(e.target.checked);
  $('duck-est').onchange = (e) => player.setDuckEstimated(e.target.checked);
  const setVoiceFx = (on) => player.setVoiceFx(on).then(() => player.layout && summarise(player.layout, player.warnings));
  $('voicefx').onchange = (e) => setVoiceFx(e.target.checked);

  window.addEventListener('keydown', (e) => {
    if (e.target.closest('select, input')) return;
    const k = e.key;
    if (k === ' ' && e.target.tagName === 'BUTTON') return; // the focused button's own click handles it
    if (k === ' ') player.toggle();
    else if (k === 'ArrowLeft') player.seek(player.time - (e.shiftKey ? 10 : 2));
    else if (k === 'ArrowRight') player.seek(player.time + (e.shiftKey ? 10 : 2));
    else if (k === '[' || k === 'PageUp') jumpScene(-1);
    else if (k === ']' || k === 'PageDown') jumpScene(1);
    else if (k === 'Home') player.seek(0);
    else if (k === 'l' || k === 'L') {
      $('loop').checked = !$('loop').checked;
      updateLoopRange();
    } else if (k === 'c' || k === 'C') {
      $('cc').checked = !$('cc').checked;
      updateCaption(player.time);
    } else if (k === 'm' || k === 'M') {
      $('music').checked = !$('music').checked;
      player.setMusic($('music').checked);
    } else if (k === 'b' || k === 'B') {
      const names = Object.keys(brands);
      setBrandUi(names[(names.indexOf(player.brand) + 1) % names.length]);
    } else if (k === 'g' || k === 'G') {
      setBgUi(BG_MODES[(BG_MODES.indexOf(player.backgroundMode) + 1) % BG_MODES.length]);
    } else if (k === 'v' || k === 'V') {
      $('voicefx').checked = !$('voicefx').checked;
      setVoiceFx($('voicefx').checked);
    } else return;
    e.preventDefault();
  });

  // Keep the playhead across reloads (e.g. after editing a scene or the script).
  window.addEventListener('beforeunload', () => sessionStorage.setItem('anim:t', String(player.time)));
  const startAt = params.has('t') ? Number(params.get('t')) : Number(sessionStorage.getItem('anim:t') || 0);

  player.load().then(() => player.seek(startAt));

  // Takes saved / alignment finished: re-layout without losing place.
  if (import.meta.hot) import.meta.hot.on('anim:state', () => player.load());
}
