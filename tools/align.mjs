// Word-timing alignment for recorded takes (runs tools/align.py in the local .venv).
//
//   npm run align                 align every take whose audio or wording changed
//   npm run align -- s01-c2       just these clips
//   npm run align -- --force      redo everything
//   npm run align -- --model small.en   more accurate, slower (default base.en)

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { ROOT, TIMINGS, loadScript, syncManifest, readTiming, takeFile, writeJson } from './manifest.mjs';

export function pythonPath() {
  const candidates = [path.join(ROOT, '.venv', 'Scripts', 'python.exe'), path.join(ROOT, '.venv', 'bin', 'python')];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

/** Which clips need (re-)aligning: active take changed, or wording changed. */
export function clipsNeedingAlign(clips, manifest, { only = null, force = false } = {}) {
  return clips.filter((c) => {
    if (only && only.length && !only.includes(c.id)) return false;
    const active = manifest.clips[c.id]?.active;
    if (!active) return false;
    if (force) return true;
    const t = readTiming(c.id);
    return !t || t.take !== active || t.textHash !== c.hash || t.error;
  });
}

/**
 * Align the given clips. Resolves to { done: [ids], failed: [ids] }.
 * @param {(line: string) => void} log
 */
export async function runAlign({ only = null, force = false, model = 'base.en', log = console.log } = {}) {
  const py = pythonPath();
  if (!py) throw new Error('Alignment is not set up. Run: npm run setup:align');

  const { clips } = await loadScript();
  const manifest = syncManifest(clips);
  const todo = clipsNeedingAlign(clips, manifest, { only, force });
  if (!todo.length) {
    log('Alignment: everything is up to date.');
    return { done: [], failed: [] };
  }

  const job = {
    model,
    clips: todo.map((c) => ({
      id: c.id,
      audio: takeFile(c.id, manifest.clips[c.id].active),
      text: c.parsed.spoken,
      words: c.parsed.words,
    })),
  };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'anim-align-'));
  const jobFile = path.join(tmp, 'job.json');
  const outFile = path.join(tmp, 'result.json');
  fs.writeFileSync(jobFile, JSON.stringify(job));

  log(`Alignment: ${todo.map((c) => c.id).join(', ')}`);
  await new Promise((resolve, reject) => {
    const p = spawn(py, [path.join(ROOT, 'tools', 'align.py'), jobFile, outFile], { cwd: ROOT, env: { ...process.env, PYTHONIOENCODING: 'utf-8', HF_HUB_DISABLE_SYMLINKS_WARNING: '1' } });
    p.stderr.on('data', (d) => String(d).split(/\r?\n/).filter(Boolean).forEach((l) => log('  ' + l)));
    p.stdout.on('data', (d) => log('  ' + String(d).trim()));
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`align.py exited with code ${code}`))));
  });

  const results = JSON.parse(fs.readFileSync(outFile, 'utf8'));
  fs.rmSync(tmp, { recursive: true, force: true });

  const done = [];
  const failed = [];
  for (const c of todo) {
    const r = results[c.id];
    const record = {
      take: manifest.clips[c.id].active,
      textHash: c.hash,
      model,
      alignedAt: new Date().toISOString(),
      ...(r || { error: 'no result' }),
    };
    writeJson(path.join(TIMINGS, `${c.id}.json`), record);
    if (record.error) {
      failed.push(c.id);
      log(`  ${c.id}: FAILED (${record.error})`);
    } else {
      done.push(c.id);
      const mm = record.mismatches.length;
      log(`  ${c.id}: aligned${mm ? `, ${mm} difference(s) from the script` : ''}`);
      for (const m of record.mismatches) log(`      ${m.type}: script "${m.script}"  heard "${m.heard}"  @${m.at.toFixed(1)}s`);
    }
  }
  return { done, failed };
}

// CLI
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const mi = args.indexOf('--model');
  const model = mi >= 0 ? args[mi + 1] : 'base.en';
  const only = args.filter((a, i) => !a.startsWith('--') && !(mi >= 0 && i === mi + 1));
  runAlign({ only, force, model }).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
