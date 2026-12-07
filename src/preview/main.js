// Preview page. Also the render target: ?render gives a bare stage at the format's frame size (1920×1080, or
// 1080×1920 with ?format=portrait) driven by window.anim.seek(t) (see tools/render.mjs).

import { createPlayer } from '../engine/player.js';
import { fmtTime } from '../engine/layout.js';
import { buildCaptions } from '../engine/captions.js';
import { el, group } from '../engine/svg.js';
import { createScrubber } from './scrubber.js';
import { brands, allFontsToLoad, BG_MODES } from '../brands/index.js';
import { theme } from '../theme.js';
import { MOTIONS } from '../lib/feel.js';
import { OPENERS } from '../lib/openers.js';
import { FORMATS, projectFormats, PORTRAIT_LAYOUTS, projectPortraitLayout } from '../formats.js';
import { scenes } from '../script/narration.js';
import { sceneModules } from '../scenes/index.js';
import { project } from '../../project.config.js';

const params = new URLSearchParams(location.search);
const renderMode = params.has('render');
const $ = (id) => document.getElementById(id);
const svg = $('stage');

let captions = [];
let lastStripKey = '';

// Format: ?format= (any format, for a quick look), else the project's first. ?captions=on|off overrides the format's
// default for captions drawn into the picture.
const formats = projectFormats(project);
const startFormat = FORMATS[params.get('format')] ? params.get('format') : formats[0];
const startCaptions = { on: true, off: false }[params.get('captions')] ?? null;
// Portrait layout: ?layout= (social or centred), else the first in the project's portraitLayout.
const projectLayout = projectPortraitLayout(project);
const startLayout = PORTRAIT_LAYOUTS[params.get('layout')] ? params.get('layout') : projectLayout;
function applyFormatCss(name) {
  const f = FORMATS[name];
  const s = document.documentElement.style;
  s.setProperty('--aspect', String(f.w / f.h));
  s.setProperty('--w', `${f.w}px`);
  s.setProperty('--h', `${f.h}px`);
}
applyFormatCss(startFormat);

// The safe-area guides (S): preview only, drawn over the stage after each rebuild. Never in render mode.
let guidesOn = false;
function drawGuides() {
  svg.querySelector('.guides')?.remove();
  if (!guidesOn || renderMode) return;
  const f = FORMATS[player.format];
  const g = group(svg, { class: 'guides', 'pointer-events': 'none' });
  const box = (b, attrs) => el('rect', { x: b.x, y: b.y, width: b.w, height: b.h, fill: 'none', ...attrs }, g);
  // What the app lays over the picture (portrait, social layout): shaded, with what goes there.
  for (const c of f.covered) {
    box(c, { fill: '#000', 'fill-opacity': 0.45 });
    const wide = c.w > c.h;
    el('text', {
      text: `Covered by ${c.label}`,
      x: c.cx, y: c.cy, 'text-anchor': 'middle', 'dominant-baseline': 'middle', fill: '#fff', 'fill-opacity': 0.8,
      'font-size': 30, 'font-family': 'system-ui, sans-serif',
      transform: wide ? null : `rotate(90, ${c.cx}, ${c.cy})`,
    }, g);
  }
  box(f.captions.band, { fill: '#e0459b', 'fill-opacity': 0.15 });
  box(f.content, { stroke: '#3d8bfd', 'stroke-width': 3, 'stroke-dasharray': '8 8' });
  box(f.safe, { stroke: '#e0459b', 'stroke-width': 4, 'stroke-dasharray': '24 12' });
}

const player = createPlayer({
  svg,
  loadMusic: !renderMode, // the renderer mixes the music with ffmpeg
  voiceFx: !renderMode, // and polishes the voice itself (tools/voice-fx.mjs)
  music: params.get('music') ?? undefined, // a file name in assets/music/, or 'none'; default from src/music.js
  format: startFormat,
  captions: startCaptions,
  portraitLayout: startLayout,
  onLayout(layout, { warnings }) {
    captions = buildCaptions(layout);
    if (renderMode) return;
    drawGuides();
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
        format: player.format,
        portraitLayout: player.portraitLayout,
        frame: { w: FORMATS[player.format].w, h: FORMATS[player.format].h },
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
  if (!$('cc').checked || player.captions) return (el.hidden = true); // the stage draws them itself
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
  const setUrl = (k, v) => {
    const u = new URL(location.href);
    if (v) u.searchParams.set(k, v);
    else u.searchParams.delete(k);
    history.replaceState(null, '', u);
  };
  // Motion feel (src/lib/feel.js) and an opening style to try in place of the scene's own (src/lib/openers.js).
  const motionSel = $('motion');
  motionSel.replaceChildren(...Object.entries(MOTIONS).map(([k, m]) => Object.assign(document.createElement('option'), { value: k, textContent: `Motion: ${m.label}` })));
  motionSel.value = player.motion;
  motionSel.onchange = (e) => {
    player.setMotion(e.target.value);
    setUrl('motion', e.target.value === (project.motion ?? 'steady') ? null : e.target.value);
  };
  const openerSel = $('opener');
  openerSel.replaceChildren(
    Object.assign(document.createElement('option'), { value: '', textContent: "Opening: the scene's own" }),
    ...OPENERS.map((k) => Object.assign(document.createElement('option'), { value: k, textContent: `Opening: try ${k}` })),
  );
  openerSel.value = player.opener ?? '';
  openerSel.onchange = (e) => {
    player.setOpener(e.target.value);
    setUrl('opener', e.target.value);
  };

  // Format: shown when the project ships more than one, when a scene in the script has a build of its own for every
  // format (a placeholder's don't count), or when a format or caption setting was asked for in the URL.
  const fmtSel = $('format');
  const bothBuilt = scenes.some((s) => {
    const m = sceneModules[s.id];
    return m && !m.placeholder && Object.values(FORMATS).every((f) => m[f.build]);
  });
  const fmtNames = [...new Set([...formats, ...(bothBuilt ? Object.keys(FORMATS) : []), startFormat])];
  // Portrait is offered once per layout (the project's first), so F swaps between them too: 'portrait/centred'.
  const layoutNames = [projectLayout, ...Object.keys(PORTRAIT_LAYOUTS).filter((l) => l !== projectLayout)];
  const fmtChoices = fmtNames.flatMap((f) => (f === 'portrait' ? layoutNames.map((l) => `portrait/${l}`) : [f]));
  const choiceLabel = (c) => {
    const [f, l] = c.split('/');
    return l ? `${FORMATS[f].label} · ${PORTRAIT_LAYOUTS[l].label}` : FORMATS[f].label;
  };
  const currentChoice = () => (player.format === 'portrait' ? `portrait/${player.portraitLayout}` : player.format);
  fmtSel.replaceChildren(...fmtChoices.map((c) => Object.assign(document.createElement('option'), { value: c, textContent: choiceLabel(c) })));
  fmtSel.value = currentChoice();
  $('format-group').hidden = fmtChoices.length < 2 && startCaptions == null;
  $('burn').checked = player.captions;
  const setUrlParam = (k, v) => {
    const u = new URL(location.href);
    if (v == null) u.searchParams.delete(k);
    else u.searchParams.set(k, v);
    history.replaceState(null, '', u);
  };
  const setFormatUi = (choice) => {
    const [name, layoutName] = choice.split('/');
    applyFormatCss(name);
    if (name === player.format && layoutName) player.setPortraitLayout(layoutName); // only the layout changes
    else {
      if (layoutName) player.setPortraitLayout(layoutName); // no rebuild yet: the format is not portrait
      player.setFormat(name); // captions go back to the format's default
      setUrlParam('captions', null);
    }
    fmtSel.value = currentChoice();
    $('burn').checked = player.captions;
    setUrlParam('format', name);
    setUrlParam('layout', layoutName && layoutName !== projectLayout ? layoutName : null);
    updateCaption(player.time);
  };
  fmtSel.onchange = (e) => setFormatUi(e.target.value);
  $('burn').onchange = (e) => {
    player.setCaptions(e.target.checked);
    setUrlParam('captions', e.target.checked ? 'on' : 'off');
    updateCaption(player.time);
  };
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

  // ---------------- Render ----------------
  // The button runs the same `npm run render` the terminal does: POST api/render hands the settings
  // below to tools/render.mjs as a child process (tools/server-plugin.mjs), and the page polls
  // api/render.json for its progress. The file it writes is named after these settings, so two
  // renders made with different ones never overwrite each other (tools/out-name.mjs).
  const renderBtn = $('render');
  const scopeSel = $('render-scope');
  const renderStatus = $('render-status');
  let renderPoll = null;

  /** Everything tools/render.mjs needs to make exactly what the preview is showing. */
  function renderSettings() {
    const scope = scopeSel.value;
    return {
      scope,
      brand: player.brand,
      bg: player.backgroundMode,
      format: player.format,
      layout: player.format === 'portrait' ? player.portraitLayout : null,
      captions: player.captions ? 'on' : 'off',
      motion: player.motion,
      opener: player.opener || null,
      // The ♪ Music checkbox silences the bed; the menu beside it chooses the track.
      music: $('music').checked && player.musicTrack ? player.musicTrack.split('/').pop() : 'none',
      rawVoice: player.hasVoiceFx && !$('voicefx').checked,
      duckEstimated: $('duck-est').checked,
      scene: scope.endsWith('scene') ? $('scene-select').value : null,
      // Playback speed, the CC overlay, looping and the safe-area guides are preview-only.
    };
  }

  const roughly = (s) => (s >= 90 ? `${Math.round(s / 60)} min` : `${Math.round(s)} s`);

  function showRender(r) {
    if (!r || (!r.running && !r.startedAt)) return void (renderStatus.hidden = true);
    renderStatus.hidden = false;
    const link = (p) => `<a href="${encodeURI(p)}" target="_blank" rel="noopener">${escapeHtml(p)}</a>`;
    if (r.running) {
      const parts = [`⏺ Rendering ${escapeHtml(r.label ?? '')}`];
      if (r.pct != null) parts.push(`${r.pct}%`);
      if (r.frame != null) parts.push(`frame ${r.frame}/${r.frames}`);
      parts.push(r.etaSec != null ? `~${roughly(r.etaSec)} left` : 'starting a browser…');
      parts.push('<span class="note">leave the scene files alone until it finishes</span>');
      renderStatus.innerHTML = parts.join(' · ');
    } else if (r.stopped) {
      // Asked for: nothing went wrong, so don't shout, and don't dredge up the log.
      renderStatus.innerHTML = '<span class="note">⏹ Render stopped. Nothing was saved.</span>';
    } else if (r.error) {
      const tail = (r.log || []).slice(-3).map(escapeHtml).join('<br>');
      renderStatus.innerHTML = `<span class="warn">⚠ ${escapeHtml(r.error)}</span>${tail ? `<br><span class="note">${tail}</span>` : ''}`;
    } else if (r.out) {
      const took = r.finishedAt && r.startedAt ? ` in ${roughly((r.finishedAt - r.startedAt) / 1000)}` : '';
      renderStatus.innerHTML =
        `<span class="ok">✓ Rendered${took}:</span> ${link(r.out)}${r.srt ? ` + ${link(r.srt)}` : ''}` +
        `${r.note ? ` · <span class="note">${escapeHtml(r.note)}</span>` : ''}`;
    }
    renderBtn.textContent = r.running ? '■ Stop' : '⏺ Render';
    renderBtn.toggleAttribute('data-busy', !!r.running);
    scopeSel.disabled = !!r.running;
  }

  async function pollRender() {
    try {
      const res = await fetch('api/render.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const r = await res.json();
      showRender(r);
      if (r.running && !renderPoll) renderPoll = setInterval(pollRender, 1000);
      if (!r.running && renderPoll) {
        clearInterval(renderPoll);
        renderPoll = null;
      }
    } catch {
      // No dev server behind the page (a static build): there is nothing to render with.
      renderBtn.disabled = true;
      renderBtn.title = 'Rendering needs the dev server (npm run dev)';
    }
  }

  renderBtn.onclick = async () => {
    if (renderBtn.hasAttribute('data-busy')) {
      await fetch('api/render/stop', { method: 'POST' });
      return pollRender();
    }
    const settings = renderSettings();
    // The whole video is thousands of frames and many minutes; one scene is about a minute.
    if (settings.scope === 'whole' && !confirm('Render the whole video? That can take many minutes. One scene is much quicker.')) return;
    renderStatus.hidden = false;
    renderStatus.textContent = '⏺ Starting the render…';
    const res = await fetch('api/render', { method: 'POST', body: JSON.stringify(settings) });
    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: `The server said ${res.status}.` }));
      renderStatus.innerHTML = `<span class="warn">⚠ ${escapeHtml(error)}</span>`;
      return;
    }
    pollRender();
  };
  pollRender(); // a render may already be running: the page was reloaded, or opened in another tab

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
    } else if ((k === 'f' || k === 'F') && fmtChoices.length > 1) {
      setFormatUi(fmtChoices[(fmtChoices.indexOf(currentChoice()) + 1) % fmtChoices.length]);
    } else if (k === 's' || k === 'S') {
      guidesOn = !guidesOn;
      drawGuides();
    } else if (k === 'v' || k === 'V') {
      $('voicefx').checked = !$('voicefx').checked;
      setVoiceFx($('voicefx').checked);
    } else if (k === 'r' || k === 'R') renderBtn.click();
    else return;
    e.preventDefault();
  });

  // Keep the playhead across reloads (e.g. after editing a scene or the script).
  window.addEventListener('beforeunload', () => sessionStorage.setItem('anim:t', String(player.time)));
  const startAt = params.has('t') ? Number(params.get('t')) : Number(sessionStorage.getItem('anim:t') || 0);

  player.load().then(() => player.seek(startAt));

  // Takes saved / alignment finished: re-layout without losing place.
  if (import.meta.hot) import.meta.hot.on('anim:state', () => player.load());
}
