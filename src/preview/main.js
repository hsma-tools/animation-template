// Preview page. Also the render target: ?render gives a bare stage at the format's frame size (1920×1080, or
// 1080×1920 with ?format=portrait) driven by window.anim.seek(t) (see tools/render.mjs).

import { createPlayer } from '../engine/player.js';
import { fmtTime } from '../engine/layout.js';
import { buildCaptions } from '../engine/captions.js';
import { el, group } from '../engine/svg.js';
import { createScrubber } from './scrubber.js';
import { phones } from './phones.js';
import { brands, allFontsToLoad, BG_MODES } from '../brands/index.js';
import { theme } from '../theme.js';
import { MOTIONS } from '../lib/feel.js';
import { OPENERS } from '../lib/openers.js';
import { FORMATS, projectFormats, PORTRAIT_LAYOUTS, projectPortraitLayout } from '../formats.js';
import { scenes } from '../script/narration.js';
import { sceneModules } from '../scenes/index.js';
import { project } from '../../project.config.js';
import { music as musicConfig } from '../music.js';

const params = new URLSearchParams(location.search);
const renderMode = params.has('render');
const $ = (id) => document.getElementById(id);
const svg = $('stage');

let captions = [];
let lastStripKey = '';
let runtimeEstimated = false; // some clips aren't recorded: the total shows as ~1:21.5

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
  $('guides').checked = guidesOn;
  $('phone-ui').classList.toggle('guides', guidesOn); // the Phone view shades what the phone itself covers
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
    $('time-now').textContent = `${fmtTime(t)} / ${runtimeEstimated ? '~' : ''}${fmtTime(player.layout?.total ?? 0)}`;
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
  // How much is recorded sits beside the Record button; music and voice polish show in the Sound group.
  $('rec-status').innerHTML = [
    `<span><span${ok === n ? ' class="ok"' : ''}>● ${ok}/${n} recorded</span>${stale ? ` · <span class="stale">⚠ ${stale} stale</span>` : ''}</span>`,
    `<span>${aligned}/${n} word-aligned</span>`,
  ].join('');
  $('rec-status').title = `Clips recorded, and clips whose words have been matched to the recording (alignment).${stale ? ` ${stale} stale: the wording changed after the take, so re-record ${stale === 1 ? 'it' : 'them'}.` : ''}`;
  // The runtime is the total in the time display, labelled estimated (~) or actual underneath.
  runtimeEstimated = est;
  const guessed = layout.clips.filter((c) => c.estimated).length;
  const kind = $('runtime-kind');
  kind.className = est ? 'est' : 'actual';
  kind.textContent = est ? `estimated · ${guessed} clip${guessed === 1 ? '' : 's'} not recorded` : 'actual · all recorded';
  $('time').title = est
    ? `Playhead / runtime. The runtime is estimated: ${guessed} of ${n} clips aren't recorded yet, so their length is a guess from the speaking rate in project.config.js`
    : 'Playhead / runtime. The runtime is actual: every clip is recorded';
  // Against targetRuntime in project.config.js.
  const target = $('runtime-target');
  const goal = project.targetRuntime;
  target.hidden = !goal;
  if (goal) {
    const d = layout.total - goal;
    const mmss = `${Math.floor(goal / 60)}:${String(Math.round(goal % 60)).padStart(2, '0')}`;
    const by = Math.abs(d) >= 60 ? fmtTime(Math.abs(d)) : `${Math.abs(d).toFixed(1)} s`;
    target.className = Math.abs(d) < 1 ? 'on' : d > 0 ? 'over' : '';
    target.textContent = Math.abs(d) < 1 ? `on the ${mmss} target` : `${by} ${d > 0 ? 'over' : 'under'} the ${mmss} target`;
    target.title = `targetRuntime in project.config.js: ${mmss}`;
  }
  // Only what needs attention: alignment running or failing, and warnings. Empty, the line is hidden.
  const parts = [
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
  const own = musicConfig.file ? name(musicConfig.file) : 'none'; // the project's default track
  const mark = (n) => (n === own ? ' (default)' : '');
  const opts = [option('none', `No music${mark('none')}`), ...files.map((f) => option(name(f), `${name(f).replace(/\.\w+$/, '')}${mark(name(f))}`))];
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
  // 'Theme: Demo · Slate': the brand's own label, its colon swapped so it doesn't clash with the menu's.
  brandSel.replaceChildren(...Object.values(brands).map((b) => Object.assign(document.createElement('option'), { value: b.name, textContent: `Theme: ${b.label.replace(/: /g, ' · ')}${b.name === project.brand ? ' (default)' : ''}` })));
  brandSel.value = player.brand;
  const setBrandUi = (name) => {
    player.setBrand(name);
    brandSel.value = name;
    updateSaveButtons();
    const u = new URL(location.href);
    u.searchParams.set('brand', name);
    history.replaceState(null, '', u);
  };
  brandSel.onchange = (e) => setBrandUi(e.target.value);
  const bgSel = $('bg-mode');
  for (const o of bgSel.options) if (o.value === (project.background ?? 'single')) o.textContent += ' (default)';
  bgSel.value = player.backgroundMode;
  const setBgUi = (mode) => {
    player.setBackgroundMode(mode);
    bgSel.value = mode;
    updateSaveButtons();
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

  // Phone view (P): the picture on a phone's screen, at about the size it would be in the hand. The phones are in
  // phones.js. ?phone=, ?phonefit= and ?sideways=1 keep the choice across reloads.
  const phoneSel = $('phone-select');
  const phoneFit = $('phone-fit');
  const phoneRotate = $('phone-rotate');
  const phoneChoices = ['', ...Object.keys(phones)];
  phoneSel.replaceChildren(
    ...phoneChoices.map((k) => Object.assign(document.createElement('option'), { value: k, textContent: k ? phones[k].label : 'Phone preview: off' })),
  );
  phoneSel.value = phones[params.get('phone')] ? params.get('phone') : '';
  phoneFit.value = params.get('phonefit') === 'fill' ? 'fill' : 'fit';
  phoneRotate.checked = params.get('sideways') === '1';
  // A browser can't tell how big the monitor is, so "real size" starts from the nominal 96 CSS px to the inch and the
  // Size slider corrects it. The setting is kept per screen, as monitors differ.
  const phoneSize = $('phone-size');
  const sizeKey = () => `anim:ppi:${screen.width}x${screen.height}@${devicePixelRatio}`;

  function layoutPhone() {
    const p = phones[phoneSel.value];
    const f = FORMATS[player.format];
    const aspect = f.w / f.h;
    const sideways = !!p && aspect > 1 && phoneRotate.checked;
    // A 16:9 video on an upright phone sits in a feed at the full width: there is nothing to fill or fit.
    const feed = !!p && aspect > 1 && !sideways;
    document.body.classList.toggle('phone', !!p);
    phoneFit.hidden = !p || feed;
    $('phone-rotate-label').hidden = !p || aspect <= 1;
    $('phone-note').hidden = !p;
    $('phone-size-label').hidden = !p;
    if (!p) return;

    const [w, h] = sideways ? [p.h, p.w] : [p.w, p.h];
    const [bezelX, bezelY] = sideways ? [p.bezel[1], p.bezel[0]] : p.bezel;
    // Real size: the monitor's CSS px to the inch over the phone's points to the inch.
    const set = Number(localStorage.getItem(sizeKey()));
    phoneSize.value = set || 96;
    const real = (set || 96) / (Math.hypot(p.w, p.h) / p.inches);
    const wrap = $('stage-wrap');
    const roomW = wrap.clientWidth - 26; // the wrap's padding, and the body's border
    const roomH = wrap.clientHeight - 66; // and the note under the phone (up to two lines)
    const pt = Math.max(0.1, Math.min(real, roomW / (w + 2 * bezelX), roomH / (h + 2 * bezelY)));
    const screenW = w * pt;
    const screenH = h * pt;
    const fill = !feed && phoneFit.value === 'fill';
    const byWidth = feed || (fill ? aspect <= screenW / screenH : aspect > screenW / screenH);
    const stageW = byWidth ? screenW : screenH * aspect;
    const stageH = byWidth ? screenW / aspect : screenH;

    const style = $('phone').style;
    const px = { 'screen-w': screenW, 'screen-h': screenH, 'stage-w': stageW, 'stage-h': stageH, 'stage-x': (screenW - stageW) / 2, 'stage-y': (screenH - stageH) / 2, 'bezel-x': bezelX * pt, 'bezel-y': bezelY * pt, 'screen-radius': p.radius * pt, 'body-radius': (p.radius ? p.radius + p.bezel[0] : 55) * pt, pt };
    for (const [k, v] of Object.entries(px)) style.setProperty(`--${k}`, `${v}px`);
    style.setProperty('--start', p.top);
    style.setProperty('--end', p.bottom);

    $('screen').classList.toggle('feed', feed);
    const ui = $('phone-ui').classList;
    ui.toggle('sideways', sideways);
    ui.toggle('island', p.cutout === 'island');
    ui.toggle('punch', p.cutout === 'punch');
    ui.toggle('has-home', p.bottom > 0);
    $('phone-note').textContent =
      // Past what fits, Match size has no visible effect: say why, rather than give a shrinking percentage.
      pt < real ? 'Too big for this window, so shown smaller. Match size has no effect until the window is taller (or press F11).'
      : set ? `Matched to a real phone on this screen (you set Match size to ${set}). Drag to change; double-click to reset.`
      : "Not matched to this screen yet: hold your phone up to it and drag Match size until they're the same.";
  }
  function phoneChanged() {
    setUrlParam('phone', phoneSel.value || null);
    setUrlParam('phonefit', phoneFit.value === 'fill' ? 'fill' : null);
    setUrlParam('sideways', phoneRotate.checked ? '1' : null);
    layoutPhone();
  }
  phoneSel.onchange = phoneFit.onchange = phoneRotate.onchange = phoneChanged;
  phoneSize.oninput = () => {
    localStorage.setItem(sizeKey(), phoneSize.value);
    layoutPhone();
  };
  phoneSize.ondblclick = () => {
    localStorage.removeItem(sizeKey());
    layoutPhone();
  };
  phoneSize.onchange = () => phoneSize.blur(); // so the keyboard shortcuts work again
  window.addEventListener('resize', () => requestAnimationFrame(layoutPhone)); // e.g. maximised on another screen
  // A frame later: showing the phone's menus can re-wrap the toolbar, which resizes the box being observed.
  new ResizeObserver(() => requestAnimationFrame(layoutPhone)).observe($('stage-wrap'));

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
    layoutPhone(); // the picture's shape may have changed
    updateCaption(player.time);
  };
  fmtSel.onchange = (e) => setFormatUi(e.target.value);
  $('guides').onchange = (e) => {
    guidesOn = e.target.checked;
    drawGuides();
  };
  $('burn').onchange = (e) => {
    player.setCaptions(e.target.checked);
    setUrlParam('captions', e.target.checked ? 'on' : 'off');
    updateCaption(player.time);
  };
  $('music-track').onchange = async (e) => {
    const choice = e.target.value; // a file name, or 'none'
    await player.setMusicTrack(choice === 'none' ? null : `assets/music/${choice}`);
    showMusicLevels();
    updateSaveButtons();
    const u = new URL(location.href);
    u.searchParams.set('music', choice);
    history.replaceState(null, '', u);
  };
  // Music levels: the track's own (src/music.js) until a slider moves. ?musiclevel= and ?musicunder= keep a change
  // across reloads, and Render uses it (--music-level, --music-under). Double-click a slider for the track's own again.
  const levelCtl = [
    { input: $('music-level'), out: $('music-level-out'), key: 'level', param: 'musiclevel', what: 'Music level in the pauses' },
    { input: $('music-under'), out: $('music-under-out'), key: 'underVoice', param: 'musicunder', what: 'Music level under the voice' },
  ];
  const musicLevels = {};
  for (const c of levelCtl) if (params.get(c.param) != null && Number.isFinite(Number(params.get(c.param)))) musicLevels[c.key] = Number(params.get(c.param));
  function showMusicLevels() {
    const own = player.musicDefaults; // null with no music
    for (const c of levelCtl) {
      const v = musicLevels[c.key] ?? own?.[c.key] ?? 0;
      const label = c.input.closest('label');
      c.input.value = v;
      c.input.disabled = !own;
      c.out.textContent = own ? `${v} dB` : '–';
      label.classList.toggle('changed', !!own && v !== own[c.key]);
      label.title = own
        ? `${c.what}, in dB. The track's own: ${own[c.key]} dB (src/music.js). The preview and Render use this one; to keep it, set it in src/music.js. Double-click to go back`
        : `${c.what}: no music chosen`;
    }
  }
  function applyMusicLevels() {
    player.setMusicLevels(musicLevels);
    for (const c of levelCtl) setUrlParam(c.param, musicLevels[c.key] ?? null);
    showMusicLevels();
  }
  for (const c of levelCtl) {
    c.input.oninput = () => {
      musicLevels[c.key] = Number(c.input.value);
      applyMusicLevels();
    };
    c.input.ondblclick = () => {
      delete musicLevels[c.key];
      applyMusicLevels();
    };
    c.input.onchange = () => c.input.blur(); // so the keyboard shortcuts work again
  }
  player.setMusicLevels(musicLevels);
  showMusicLevels();

  // Save as default (Look, Sound): shown while the theme, background or track differs from the project's own. The
  // dev server writes it into project.config.js or src/music.js, and the page reloads with it as the default.
  const projectBg = project.background ?? 'single';
  const ownTrack = () => (musicConfig.file ? musicConfig.file.split('/').pop() : 'none');
  const shownTrack = () => (player.musicTrack ? player.musicTrack.split('/').pop() : 'none');
  // A project brand that isn't installed here (the brand pack is missing) is never overwritten from this page.
  const lookChoice = () => ({ ...(brands[project.brand] && player.brand !== project.brand ? { brand: player.brand } : {}), ...(player.backgroundMode !== projectBg ? { background: player.backgroundMode } : {}) });
  function updateSaveButtons() {
    const look = lookChoice();
    const lookBtn = $('look-save');
    lookBtn.hidden = !Object.keys(look).length;
    lookBtn.title = `Make ${[look.brand && `the ${brands[look.brand].label} theme`, look.background && `the "${look.background}" background`].filter(Boolean).join(' and ')} the project's default (writes project.config.js). Everyone opening the preview, and every render, then gets it`;
    const musicBtn = $('music-save');
    musicBtn.hidden = shownTrack() === ownTrack();
    musicBtn.title = `Make ${shownTrack() === 'none' ? 'no music' : shownTrack()} the project's default track (writes src/music.js). Everyone opening the preview, and every render, then gets it`;
  }
  async function saveDefaults(btn, body) {
    btn.disabled = true;
    btn.textContent = 'Saving…';
    const res = await fetch('api/defaults', { method: 'POST', body: JSON.stringify(body) }).catch(() => null);
    if (!res?.ok) {
      const { error } = res ? await res.json().catch(() => ({})) : {};
      alert(error || 'Saving a default needs the dev server (npm run dev).');
      btn.disabled = false;
      btn.textContent = '★ Save as default';
      return;
    }
    // They are the defaults now: out of the address, so the reload that the file change brings opens plainly.
    for (const k of Object.keys(body)) setUrlParam({ brand: 'brand', background: 'bg', music: 'music' }[k], null);
    btn.textContent = '✓ Saved';
  }
  $('look-save').onclick = () => saveDefaults($('look-save'), lookChoice());
  $('music-save').onclick = () => saveDefaults($('music-save'), { music: shownTrack() });
  updateSaveButtons();
  $('loop').onchange = updateLoopRange;
  $('rate').onchange = (e) => player.setRate(Number(e.target.value));
  $('cc').onchange = () => updateCaption(player.time);
  $('music').onchange = (e) => player.setMusic(e.target.checked);
  $('duck-est').onchange = (e) => player.setDuckEstimated(e.target.checked);
  // Hide transcript (T): the script strip above the controls. Remembered across reloads.
  const stripBtn = $('strip-toggle');
  const setStripHidden = (on) => {
    document.body.classList.toggle('no-strip', on);
    stripBtn.textContent = on ? '▴ Transcript' : '▾ Hide transcript';
    stripBtn.title = on ? 'Show the transcript again (T)' : 'Hide the transcript above the controls (T)';
    stripBtn.setAttribute('aria-expanded', String(!on));
    localStorage.setItem('anim:no-strip', on ? '1' : '');
  };
  setStripHidden(localStorage.getItem('anim:no-strip') === '1');
  stripBtn.onclick = () => setStripHidden(!document.body.classList.contains('no-strip'));

  // Hide settings (H): leaves the script strip and the playing controls. Remembered across reloads.
  const settingsBtn = $('settings-toggle');
  const setCompact = (on) => {
    document.body.classList.toggle('compact', on);
    settingsBtn.textContent = on ? '▴ Settings' : '▾ Hide settings';
    settingsBtn.title = on ? 'Show the settings again (H)' : 'Hide the settings, leaving the script and the playing controls (H)';
    settingsBtn.setAttribute('aria-expanded', String(!on));
    localStorage.setItem('anim:compact', on ? '1' : '');
  };
  setCompact(localStorage.getItem('anim:compact') === '1');
  settingsBtn.onclick = () => setCompact(!document.body.classList.contains('compact'));
  // Keyboard shortcuts (?): the list shows on hover; clicking the button or pressing ? pins it open, Esc closes it.
  const keysHelp = $('keys-help');
  const setKeysOpen = (on) => {
    keysHelp.classList.toggle('open', on);
    $('keys-btn').setAttribute('aria-expanded', String(on));
  };
  $('keys-btn').onclick = () => setKeysOpen(!keysHelp.classList.contains('open'));
  document.addEventListener('pointerdown', (e) => !keysHelp.contains(e.target) && setKeysOpen(false));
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
  // Frame rate and resolution: ?fps= and ?res= keep a choice other than the default across reloads.
  for (const [id, param] of [['render-fps', 'fps'], ['render-res', 'res']]) {
    const sel = $(id);
    const byDefault = sel.querySelector('option[selected]').value;
    if ([...sel.options].some((o) => o.value === params.get(param))) sel.value = params.get(param);
    sel.onchange = () => setUrlParam(param, sel.value === byDefault ? null : sel.value);
  }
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
      fps: Number($('render-fps').value),
      resolution: Number($('render-res').value),
      musicLevel: musicLevels.level ?? null,
      musicUnder: musicLevels.underVoice ?? null,
      scene: scope.endsWith('scene') ? $('scene-select').value : null,
      // Playback speed, the CC overlay, looping, the safe-area guides and the phone view are preview-only.
    };
  }

  const roughly = (s) => (s >= 90 ? `${Math.round(s / 60)} min` : `${Math.round(s)} s`);

  // How long a video render takes per frame on this computer, learnt from the last one that finished (start-up and
  // mixing included), for the estimate before rendering the whole video. Until there is one, a cautious guess.
  // Kept as the time for a 1080p frame: seeking costs the same at any size, capturing and encoding grow with the pixels.
  const FIRST_GUESS_SEC_PER_FRAME = 0.15;
  const pixelCost = (res) => 0.5 + 0.5 * (res / 1080) ** 2;
  function learnRenderSpeed(r) {
    if (!r.out || !r.frames || !r.startedAt || !r.finishedAt || /\.wav$/i.test(r.out)) return;
    if (localStorage.getItem('anim:render-learnt') === String(r.finishedAt)) return;
    const res = Number(r.argv?.match(/--resolution (\d+)/)?.[1] ?? 1080);
    localStorage.setItem('anim:render-sec-per-frame', String((r.finishedAt - r.startedAt) / 1000 / r.frames / pixelCost(res)));
    localStorage.setItem('anim:render-learnt', String(r.finishedAt));
  }

  /** The question asked before rendering the whole video: how long it should take, and when it's worth doing. */
  function wholeRenderQuestion() {
    const L = player.layout;
    const fps = Number($('render-fps').value);
    const res = Number($('render-res').value);
    const frames = Math.round((L?.total ?? 0) * fps);
    const learnt = Number(localStorage.getItem('anim:render-sec-per-frame'));
    const minutes = Math.max(1, Math.round((frames * (learnt || FIRST_GUESS_SEC_PER_FRAME) * pixelCost(res)) / 60));
    const missing = L ? L.clips.filter((c) => c.status === 'missing').length : 0;
    const stale = L ? L.clips.filter((c) => c.status === 'stale').length : 0;
    return [
      'Render the whole video?',
      '',
      `That's ${frames.toLocaleString()} frames (${res === 2160 ? '4K' : `${res}p`}, ${fps} fps), so expect it to take about ${minutes} minute${minutes === 1 ? '' : 's'}` +
        (learnt ? ', going by the last render on this computer.' : ' (a rough guess until you have rendered once on this computer).'),
      '',
      "It's best done once you're happy with how the video looks and sounds in the preview: any later change means rendering it all again.",
      ...(missing ? ['', `${missing} clip${missing === 1 ? " isn't" : "s aren't"} recorded yet, so the video will be silent where ${missing === 1 ? 'it goes' : 'they go'}.`] : []),
      ...(stale ? ['', `${stale} clip${stale === 1 ? ' is' : 's are'} stale: the take no longer matches the script's wording.`] : []),
    ].join('\n');
  }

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
      learnRenderSpeed(r);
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
    if (settings.scope === 'whole' && !confirm(wholeRenderQuestion())) return;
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
    } else if (k === '?') {
      setKeysOpen(!keysHelp.classList.contains('open'));
    } else if (k === 'Escape' && keysHelp.classList.contains('open')) {
      setKeysOpen(false);
    } else if (k === 't' || k === 'T') {
      stripBtn.click();
    } else if (k === 'h' || k === 'H') {
      settingsBtn.click();
    } else if (k === 'p' || k === 'P') {
      phoneSel.value = phoneChoices[(phoneChoices.indexOf(phoneSel.value) + 1) % phoneChoices.length];
      phoneChanged();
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
