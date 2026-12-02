// One-off: create .venv and install faster-whisper for local word alignment.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { ROOT } from './manifest.mjs';
import { pythonPath } from './align.mjs';

const run = (cmd, args) => {
  console.log('>', cmd, args.join(' '));
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

if (!pythonPath()) run(process.platform === 'win32' ? 'python' : 'python3', ['-m', 'venv', path.join(ROOT, '.venv')]);
run(pythonPath(), ['-m', 'pip', 'install', '--upgrade', 'faster-whisper']);
console.log('\nAlignment ready. The Whisper model downloads on first use (~150 MB).');
