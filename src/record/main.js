// Record mode: teleprompter, lossless mic capture, keep/discard, takes history, play in context.

import { scenes } from '../script/narration.js';
import { allClips, teleprompterText } from '../script/text.js';
import { createPlayer, fetchState } from '../engine/player.js';
import { fmtTime } from '../engine/layout.js';
import { project } from '../../project.config.js';
import { processTake, encodeWav } from './processing.js';

const $ = (id) => document.getElementById(id);
const clips = allClips(scenes);
const sceneById = Object.fromEntries(scenes.map((s, i) => [s.id, { ...s, index: i }]));

let state = { clips: {}, timings: {} };
let current = Number(sessionStorage.getItem('anim:recclip') || 0);
let pending = null; // { buffer, samples, sr, report }
let phase = 'idle'; // idle | countdown | recording | review | saving
let editing = false; // the wording editor is open (only ever while phase is idle)

// ---------------- Mini player for "play in context" ----------------
const player = createPlayer({
  svg: $('mini-stage'),
  voiceFx: false, // hear a new (raw) take next to raw takes, like for like
  onLayout(L) {
    const lc = L.clips.find((x) => x.id === clips[current].id);
    if (lc && !player.playing) player.seek(lc.start + 0.3);
  },
});
player.load();

// ---------------- Status helpers ----------------
function statusOf(clip) {
  const s = state.clips[clip.id];
  if (!s) return 'missing';
  return s.textHash === clip.hash ? 'ok' : 'stale';
}
const ICON = { ok: '●', stale: '⚠', missing: '○' };

async function refresh() {
  try {
    state = await fetchState();
  } catch (e) {
    $('take-status').textContent = `Could not reach the dev server: ${e.message}`;
  }
  renderList();
  renderClip();
}

// ---------------- Clip list ----------------
function renderList() {
  const only = $('only-needed').checked;
  const list = $('clip-list');
  list.replaceChildren();
  let lastScene = null;
  clips.forEach((c, i) => {
    const st = statusOf(c);
    if (only && st === 'ok' && i !== current) return;
    if (c.sceneId !== lastScene) {
      lastScene = c.sceneId;
      const h = document.createElement('div');
      h.className = 'scene-head';
      h.textContent = `${sceneById[c.sceneId].index + 1}. ${sceneById[c.sceneId].title}`;
      list.appendChild(h);
    }
    const row = document.createElement('div');
    row.className = 'clip-row' + (i === current ? ' sel' : '');
    row.innerHTML = `<span class="dot ${st}">${ICON[st]}</span><span>${c.id.split('-')[1]}</span><span class="preview"></span>`;
    row.querySelector('.preview').textContent = c.parsed.spoken;
    row.onclick = () => select(i);
    list.appendChild(row);
  });
}

function select(i) {
  if (phase === 'recording' || phase === 'countdown' || phase === 'saving') return;
  closeEditor();
  discard();
  current = Math.max(0, Math.min(clips.length - 1, i));
  sessionStorage.setItem('anim:recclip', String(current));
  renderList();
  renderClip();
  document.querySelector('.clip-row.sel')?.scrollIntoView({ block: 'nearest' });
}

// ---------------- Teleprompter + clip details ----------------
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmtEmph = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
const sentences = (s) => s.split(/(?<=[.?!]["”]?)\s+/);

function renderClip() {
  const c = clips[current];
  const sc = sceneById[c.sceneId];
  const inScene = clips.filter((x) => x.sceneId === c.sceneId);
  const st = statusOf(c);
  const s = state.clips[c.id];
  const estSecs = (c.parsed.words.length / project.wpm) * 60;
  $('clip-title').innerHTML =
    `Scene ${sc.index + 1} · ${esc(sc.title)} — clip ${inScene.indexOf(c) + 1} of ${inScene.length} · <b>${c.id}</b> · ` +
    `<span class="${st}">${{ ok: '● recorded', stale: '⚠ wording changed since this was recorded', missing: '○ not recorded' }[st]}</span>` +
    ` · ~${estSecs.toFixed(0)}s at ${project.wpm} wpm${s?.duration ? ` · current take ${s.duration.toFixed(1)}s` : ''}`;

  const prev = clips[current - 1];
  const next = clips[current + 1];
  $('ctx-prev').innerHTML = prev ? '… ' + fmtEmph(sentences(teleprompterText(prev.text)).pop()) : '';
  $('current').innerHTML = fmtEmph(teleprompterText(c.text));

  // Park the mini preview on this clip's opening frame.
  const lc = player.layout?.clips.find((x) => x.id === c.id);
  if (lc && !player.playing) player.seek(lc.start + 0.3);
  $('ctx-next').innerHTML = next ? fmtEmph(sentences(teleprompterText(next.text))[0]) + ' …' : '';

  // Takes
  const takes = $('takes');
  takes.replaceChildren();
  for (const t of s?.takes || []) {
    const row = document.createElement('div');
    row.className = 'take' + (t.file === s.active ? ' active' : '');
    const when = new Date(t.recordedAt).toLocaleString();
    row.innerHTML = `<span class="when">${t.file === s.active ? '● ' : ''}${esc(when)}</span><span>${t.duration ? t.duration.toFixed(1) + 's' : ''}</span>${t.textHash !== c.hash ? '<span class="stale">older wording</span>' : ''}`;
    const play = document.createElement('button');
    play.textContent = '▶';
    play.onclick = () => new Audio(t.url).play();
    row.appendChild(play);
    if (t.textHash !== c.hash) {
      const ok = document.createElement('button');
      ok.textContent = 'Says the current words';
      ok.title = 'This take already speaks the script as it is now (e.g. you fixed the script to match what you said)';
      ok.onclick = async () => {
        if (!confirm('Mark this take as matching the current script?\n\nCheck the Alignment panel afterwards for any differences between the script and what was heard.')) return;
        const res = await fetch(`api/take-matches/${c.id}`, { method: 'POST', body: JSON.stringify({ file: t.file }) });
        $('take-status').textContent = res.ok ? `✓ ${c.id}: take marked as matching the current wording. Re-aligning…` : `Could not mark the take: ${(await res.json()).error}`;
        refresh();
      };
      row.appendChild(ok);
    }
    if (t.file !== s.active) {
      const use = document.createElement('button');
      use.textContent = 'Use this take';
      use.onclick = async () => {
        await fetch(`api/active/${c.id}`, { method: 'POST', body: JSON.stringify({ file: t.file }) });
        refresh();
      };
      row.appendChild(use);
    }
    takes.appendChild(row);
  }
  if (!s?.takes?.length) takes.textContent = 'None yet. Files dropped into audio/takes/' + c.id + '/ also appear here.';

  // Alignment
  const tm = state.timings[c.id];
  const info = $('align-info');
  const al = state.align || {};
  if (!s) info.textContent = '—';
  else if (al.running && (!al.current || al.current.includes(c.id))) info.textContent = '⟳ Aligning…';
  else if (!al.available) info.textContent = 'Word alignment is not set up (npm run setup:align). Cues use estimated positions.';
  else if (!tm || tm.textHash !== c.hash) info.textContent = 'Not aligned yet.';
  else if (tm.error) info.textContent = `Alignment failed: ${tm.error}`;
  else if (!tm.mismatches.length) info.textContent = '✓ Aligned. The take matches the script word for word.';
  else
    info.innerHTML =
      `Aligned, with ${tm.mismatches.length} difference(s) from the script (check for misreads):<br>` +
      tm.mismatches.map((m) => `<span class="diff">@${m.at.toFixed(1)}s ${m.type}: script “${esc(m.script)}” · heard “${esc(m.heard)}”</span>`).join('<br>');
}

// ---------------- Microphone ----------------
let ctx = null;
let node = null;
let stream = null;
let chunks = [];
let capturing = false;

async function enableMic(deviceId) {
  ctx ||= new AudioContext({ sampleRate: 48000 });
  if (!node) await ctx.audioWorklet.addModule(new URL('./recorder-worklet.js', import.meta.url));
  await ctx.resume();
  stream?.getTracks().forEach((t) => t.stop());
  stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: deviceId ? { exact: deviceId } : undefined,
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      channelCount: 1,
    },
  });
  node?.disconnect();
  node = new AudioWorkletNode(ctx, 'anim-recorder');
  const silent = ctx.createGain();
  silent.gain.value = 0;
  ctx.createMediaStreamSource(stream).connect(node);
  node.connect(silent).connect(ctx.destination); // keeps the worklet running; no monitoring
  node.port.onmessage = ({ data }) => {
    $('meter-fill').style.width = `${Math.min(100, Math.sqrt(data.peak) * 100)}%`;
    if (capturing) chunks.push(data.data);
  };

  const devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
  const active = stream.getAudioTracks()[0].getSettings().deviceId;
  $('mic').replaceChildren(
    ...devices.map((d) => {
      const o = document.createElement('option');
      o.value = d.deviceId;
      o.textContent = d.label || 'Microphone';
      o.selected = d.deviceId === active;
      return o;
    }),
  );
  localStorage.setItem('anim:mic', active);
  $('enable-mic').hidden = true;
}

$('enable-mic').onclick = () => enableMic(localStorage.getItem('anim:mic')).catch((e) => alert(`Microphone error: ${e.message}`));
$('mic').onchange = (e) => enableMic(e.target.value);

// ---------------- Record / review / keep ----------------
function setPhase(p) {
  phase = p;
  $('rec').textContent = p === 'recording' ? '■ Stop' : '● Record';
  $('rec').append(Object.assign(document.createElement('kbd'), { textContent: 'R' }));
  $('rec').classList.toggle('recording', p === 'recording');
  $('prompter').classList.toggle('rec', p === 'recording');
  $('play-take').disabled = !pending;
  $('keep').disabled = !pending || p === 'saving';
  const live = p === 'recording' || p === 'countdown';
  $('discard').disabled = !pending && !live;
  $('redo').disabled = !(live || p === 'review');
  $('edit').disabled = p !== 'idle';
  const save = $('save-state');
  save.className = p;
  save.textContent = {
    idle: '✓ All kept takes saved',
    countdown: '● Recording, not saved yet',
    recording: '● Recording, not saved yet',
    review: 'Unkept take: K to keep, Esc to discard',
    saving: 'Saving…',
  }[p];
}

// Kept takes are on disk already; only a take in progress or awaiting Keep lives in memory.
const unsaved = () => phase !== 'idle';
window.addEventListener('beforeunload', (e) => {
  if (!unsaved()) return;
  e.preventDefault();
  e.returnValue = '';
});
$('preview-link').addEventListener('click', (e) => {
  if (phase !== 'review') return; // other unsaved phases fall through to the beforeunload prompt
  e.preventDefault();
  $('take-status').textContent = 'Keep (K) or discard (Esc) this take before leaving.';
  const save = $('save-state');
  save.classList.remove('flash');
  void save.offsetWidth; // restart the animation on repeated clicks
  save.classList.add('flash');
});
$('save-state').addEventListener('animationend', (e) => e.currentTarget.classList.remove('flash'));

// Each countdown gets a number; cancelling bumps it, so a cancelled countdown can't carry on
// alongside a newer one.
let attempt = 0;

async function startRecording() {
  if (!node) await enableMic(localStorage.getItem('anim:mic'));
  discard();
  const mine = ++attempt;
  setPhase('countdown');
  const cd = $('countdown');
  cd.hidden = false;
  for (const n of [3, 2, 1]) {
    cd.textContent = n;
    await new Promise((r) => setTimeout(r, 700));
    if (attempt !== mine || phase !== 'countdown') return;
  }
  cd.hidden = true;
  chunks = [];
  capturing = true;
  setPhase('recording');
  const t0 = performance.now();
  const tick = () => {
    if (phase !== 'recording') return;
    $('take-status').textContent = `● Recording ${((performance.now() - t0) / 1000).toFixed(1)}s`;
    requestAnimationFrame(tick);
  };
  tick();
}

function stopRecording() {
  capturing = false;
  const len = chunks.reduce((a, c) => a + c.length, 0);
  const raw = new Float32Array(len);
  let o = 0;
  for (const c of chunks) {
    raw.set(c, o);
    o += c.length;
  }
  chunks = [];
  const sr = ctx.sampleRate;
  const { samples, report } = processTake(raw, sr, { trim: $('trim').checked, levelMatch: $('level').checked });
  const buffer = ctx.createBuffer(1, samples.length, sr);
  buffer.copyToChannel(samples, 0);
  pending = { buffer, samples, sr, report };
  player.setOverride(clips[current].id, buffer);
  setPhase('review');
  drawWave(samples);
  $('take-status').textContent =
    `New take ${buffer.duration.toFixed(1)}s` +
    (report.found ? ` · trimmed ${report.trimmedStart.toFixed(1)}s / ${report.trimmedEnd.toFixed(1)}s` : ' · no speech detected!') +
    ($('level').checked ? ` · gain ${report.gainDb >= 0 ? '+' : ''}${report.gainDb.toFixed(1)} dB` : '') +
    ' — Space to listen, K to keep, P to hear it in context';
}

let takeSource = null;
function playTake() {
  if (!pending) return;
  if (takeSource) {
    takeSource.stop();
    takeSource = null;
    return;
  }
  ctx.resume();
  takeSource = ctx.createBufferSource();
  takeSource.buffer = pending.buffer;
  takeSource.connect(ctx.destination);
  takeSource.onended = () => (takeSource = null);
  takeSource.start();
}

async function keep() {
  if (!pending || phase === 'saving') return;
  const c = clips[current];
  setPhase('saving');
  $('take-status').textContent = 'Saving…';
  const res = await fetch(`api/take/${c.id}`, { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: encodeWav(pending.samples, pending.sr) });
  if (!res.ok) {
    $('take-status').textContent = `Save failed: ${(await res.json()).error}`;
    return setPhase('review');
  }
  const { file } = await res.json();
  $('take-status').textContent = `✓ Saved to audio/takes/${c.id}/${file}. Aligning in the background…`;
  pending = null;
  player.setOverride(c.id, null);
  setPhase('idle');
  await refresh();
}

function discard() {
  attempt++; // cancels any countdown in progress
  $('countdown').hidden = true;
  capturing = false; // stop collecting audio if a recording was under way
  chunks = [];
  takeSource?.stop();
  takeSource = null;
  if (pending) player.setOverride(clips[current].id, null);
  pending = null;
  drawWave(null);
  setPhase('idle');
}

// Throw away the take being recorded (or just recorded) and go straight back into the countdown.
// An unkept take only exists in memory, so nothing on disk is touched.
function recordAgain() {
  if (phase !== 'recording' && phase !== 'review' && phase !== 'countdown') return;
  const secs = phase === 'review' ? pending?.buffer.duration : phase === 'recording' ? chunks.reduce((a, c) => a + c.length, 0) / ctx.sampleRate : null;
  $('take-status').textContent = secs != null ? `Discarded ${secs.toFixed(1)}s take. Again…` : 'Restarting the countdown…';
  startRecording();
}

// ---------------- Edit wording ----------------
// Saves to narration.js and TRANSCRIPT.md through the dev server. Changing narration.js reloads the page
// (same clip, via sessionStorage), so the message about what happened is carried across the reload.
function openEditor() {
  if (phase !== 'idle' || editing) return;
  editing = true;
  $('prompter').classList.add('editing');
  $('editor').hidden = false;
  $('rec').disabled = true;
  const ta = $('edit-text');
  ta.value = clips[current].text;
  ta.focus();
}

function closeEditor() {
  if (!editing) return;
  editing = false;
  $('prompter').classList.remove('editing');
  $('editor').hidden = true;
  $('rec').disabled = false;
  $('edit-save').disabled = false;
}

async function saveEditor() {
  if (!editing) return;
  const c = clips[current];
  $('edit-save').disabled = true;
  $('take-status').textContent = 'Saving the wording…';
  let r;
  try {
    const res = await fetch(`api/clip-text/${c.id}`, { method: 'POST', body: JSON.stringify({ text: $('edit-text').value, base: c.text }) });
    r = await res.json();
    if (!res.ok) throw new Error(r.error);
  } catch (e) {
    $('take-status').textContent = `Not saved: ${e.message}`;
    $('edit-save').disabled = false;
    return;
  }
  if (r.unchanged) {
    $('take-status').textContent = 'No change to the wording.';
    return closeEditor();
  }
  const msg =
    `✓ ${c.id} updated in narration.js` +
    (r.transcript === 'updated' ? ' and TRANSCRIPT.md' : '. TRANSCRIPT.md has no line for this clip: update it by hand') +
    (!state.clips[c.id] ? '.' : r.wordsChanged ? '. The words changed, so the clip needs re-recording (or use “Says the current words” on a take).' : '. Only punctuation, emphasis or cue positions changed: takes are still valid.');
  sessionStorage.setItem('anim:recflash', JSON.stringify({ msg, at: Date.now() }));
  $('take-status').textContent = msg + ' Reloading…';
}

$('edit').onclick = openEditor;
$('edit-save').onclick = saveEditor;
$('edit-cancel').onclick = closeEditor;
$('edit-text').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    saveEditor();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeEditor();
  }
});

function playInContext() {
  const L = player.layout;
  if (!L) return;
  if (player.playing) return player.pause();
  const clip = L.clips.find((x) => x.id === clips[current].id);
  const from = Math.max(0, clip.start - 2);
  player.setRange({ from, to: clip.end + 1.5, loop: false });
  player.seek(from);
  player.play();
}

function drawWave(samples) {
  const cv = $('wave');
  const dpr = devicePixelRatio || 1;
  cv.width = cv.clientWidth * dpr;
  cv.height = cv.clientHeight * dpr;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, cv.width, cv.height);
  if (!samples) return;
  const w = cv.width;
  const h = cv.height;
  const step = Math.max(1, Math.floor(samples.length / w));
  g.fillStyle = '#3d8bfd';
  for (let x = 0; x < w; x++) {
    let mx = 0;
    for (let i = x * step; i < Math.min(samples.length, (x + 1) * step); i++) mx = Math.max(mx, Math.abs(samples[i]));
    g.fillRect(x, h / 2 - (mx * h) / 2, 1, Math.max(1, mx * h));
  }
}

$('rec').onclick = () => (phase === 'recording' ? stopRecording() : phase === 'countdown' ? discard() : startRecording());
$('redo').onclick = recordAgain;
$('play-take').onclick = playTake;
$('keep').onclick = keep;
$('discard').onclick = discard;
$('context').onclick = playInContext;
$('only-needed').onchange = renderList;

window.addEventListener('keydown', (e) => {
  if (editing || e.target.closest('select, input, textarea') || e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === 'e') openEditor();
  else if (k === 'r') $('rec').onclick();
  else if (k === ' ') playTake();
  else if (k === 'k') keep();
  else if (k === 'p') playInContext();
  else if (k === 'escape') discard();
  else if (k === 'backspace') recordAgain();
  else if (k === 'arrowdown') select(current + 1);
  else if (k === 'arrowup') select(current - 1);
  else if (k === 'n') {
    const i = clips.findIndex((c, j) => j > current && statusOf(c) !== 'ok');
    const j = i >= 0 ? i : clips.findIndex((c) => statusOf(c) !== 'ok');
    if (j >= 0) select(j);
  } else return;
  e.preventDefault();
});

// Buttons shouldn't keep focus, or Space would both "click" them and play the take.
document.addEventListener('click', (e) => e.target.closest('button')?.blur());

if (import.meta.hot)
  import.meta.hot.on('anim:state', () => {
    refresh();
    player.load();
  });
setPhase('idle');
refresh();

// A message from just before the page reloaded (after saving new wording).
try {
  const flash = JSON.parse(sessionStorage.getItem('anim:recflash') || 'null');
  sessionStorage.removeItem('anim:recflash');
  if (flash && Date.now() - flash.at < 30000) $('take-status').textContent = flash.msg;
} catch {}
