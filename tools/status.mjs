// npm run status: which clips need recording, alignment differences, and the runtime.

import './brand-pack.mjs'; // first: writes src/brands/pack.generated.js, which the brand registry imports
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { ROOT, loadScript, syncManifest, clipStatus, readTiming } from './manifest.mjs';

const { scenes, clips } = await loadScript();
const { computeLayout, fmtTime } = await import(pathToFileURL(path.join(ROOT, 'src/engine/layout.js')).href);
const { sceneModules } = await import(pathToFileURL(path.join(ROOT, 'src/scenes/index.js')).href);
const { music, tracks } = await import(pathToFileURL(path.join(ROOT, 'src/music.js')).href);
const { MUSIC_DIR, MUSIC_EXT, trackSettings } = await import(pathToFileURL(path.join(ROOT, 'src/engine/music.js')).href);

const { project } = await import(pathToFileURL(path.join(ROOT, 'project.config.js')).href);
const manifest = syncManifest(clips);
const rows = [];
const takes = {};
const timings = {};
for (const c of clips) {
  const s = clipStatus(c, manifest);
  rows.push({ c, s });
  if (s.status !== 'missing') {
    takes[c.id] = { duration: s.duration || 0, status: s.status };
    if (s.aligned) timings[c.id] = readTiming(c.id);
  }
}
const layout = computeLayout({ scenes, sceneModules, takes, timings });
const estimateOnly = computeLayout({ scenes, sceneModules });

const color = process.stdout.isTTY ? (code, s) => `\x1b[${code}m${s}\x1b[0m` : (_c, s) => s;
const LABEL = { ok: color(32, '● recorded'), stale: color(33, '⚠ STALE   '), missing: color(90, '○ missing ') };

console.log('\nClip     Status      Take    Est.   Aligned  Words');
console.log('───────  ──────────  ──────  ─────  ───────  ─────────────────────────────────────────');
let lastScene = null;
for (const { c, s } of rows) {
  if (c.sceneId !== lastScene) {
    lastScene = c.sceneId;
    const sc = scenes.find((x) => x.id === c.sceneId);
    console.log(color(36, `${sc.id}  ${sc.title}`));
  }
  const est = (c.parsed.words.length / project.wpm) * 60;
  const aligned = s.status === 'missing' ? '' : s.aligned ? (s.mismatches.length ? color(33, `${s.mismatches.length} diff`) : 'yes') : 'no';
  console.log(
    `${c.id.padEnd(7)}  ${LABEL[s.status]}  ${(s.duration ? s.duration.toFixed(1) + 's' : '').padEnd(6)}  ${(est.toFixed(1) + 's').padEnd(5)}  ${aligned.padEnd(7)}  ${c.parsed.spoken.slice(0, 44)}…`,
  );
}

const count = (st) => rows.filter((r) => r.s.status === st).length;
console.log(`\nRecorded ${count('ok')}/${rows.length}` + (count('stale') ? color(33, ` · ${count('stale')} stale`) : '') + ` · ${count('missing')} missing`);
console.log(`Runtime: ${fmtTime(layout.total)}${count('ok') + count('stale') < rows.length ? ` (missing clips estimated at ${project.wpm} wpm)` : ''} · all-estimated: ${fmtTime(estimateOnly.total)} · target ~${fmtTime(project.targetRuntime)}`);

// Formats: only when the project ships something other than landscape alone. Each scene needs a build per format
// (build for landscape, buildPortrait for portrait); without one it is shown scaled from its other build.
const { FORMATS, projectFormats, missingBuilds, projectPortraitLayouts } = await import(pathToFileURL(path.join(ROOT, 'src/formats.js')).href);
const formats = projectFormats(project);
if (formats.length > 1 || formats[0] !== 'landscape') {
  const parts = formats.map((f) => {
    const missing = missingBuilds(scenes, sceneModules, f);
    return `${f} builds ${scenes.length - missing.length}/${scenes.length}` + (missing.length ? color(33, ` (${FORMATS[f].fallback}: ${missing.join(', ')})`) : '');
  });
  const layouts = projectPortraitLayouts(project);
  const names = formats.map((f) => (f === 'portrait' ? `portrait (${layouts.join(' and ')} layout${layouts.length > 1 ? 's' : ''})` : f));
  console.log(`Formats: ${names.join(', ')} · ${parts.join(' · ')}`);
}

// The AI-use credit every video ends with (src/lib/credits.js), written with the ai-credit skill.
console.log(project.aiCredit ? `AI credit: ${project.aiCredit}` : color(33, '⚠ AI credit: not set (aiCredit in project.config.js): ask Claude to "credit the AI use"'));
const def = trackSettings(music.file);
if (!def) console.log('Music: none by default (set file in src/music.js)');
else if (!fs.existsSync(path.resolve(ROOT, def.file))) console.log(color(33, `⚠ Default music file missing: ${def.file} (the audio files aren't in git: see assets/music/README.md)`));
else console.log(`Music: ${def.file} (default)${def.credit ? ` · credit: ${def.credit}` : ' · no credit set'}`);
const musicDir = path.join(ROOT, MUSIC_DIR);
const onDisk = fs.existsSync(musicDir) ? fs.readdirSync(musicDir).filter((f) => MUSIC_EXT.test(f)).sort() : [];
if (onDisk.length) console.log(`  Tracks in ${MUSIC_DIR}/ (pick with ?music= or --music): ${onDisk.map((f) => (f in tracks ? f : `${f} (shared settings)`)).join(', ')}`);
const { loadVoiceSettings, fxHash } = await import(pathToFileURL(path.join(ROOT, 'tools/voice-fx.mjs')).href);
const voice = await loadVoiceSettings();
console.log(voice.enabled ? `Voice polish: on (src/voice.js, ${fxHash(voice)})` : 'Voice polish: off (src/voice.js)');

const diffs = rows.filter((r) => r.s.mismatches?.length);
if (diffs.length) {
  console.log('\nDifferences between takes and the script (possible misreads):');
  for (const { c, s } of diffs) for (const m of s.mismatches) console.log(`  ${c.id} @${m.at.toFixed(1)}s ${m.type}: script "${m.script}" · heard "${m.heard}"`);
}
const todo = rows.filter((r) => r.s.status !== 'ok').map((r) => r.c.id);
if (todo.length) console.log(`\nTo record: ${todo.join(', ')}`);
console.log('');
