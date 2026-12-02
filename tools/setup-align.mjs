// One-off: create .venv and install faster-whisper for local word alignment.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { ROOT } from './manifest.mjs';
import { pythonPath } from './align.mjs';

const run = (cmd, args) => {
  console.log('>', cmd, args.join(' '));
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit' });
  if (r.error) console.error(`\nCould not run ${cmd}: ${r.error.message}. Is Python 3 installed and on your PATH?`);
  else if (r.status !== 0) console.error('\nSetup failed (see above). If .venv/ is half-made, delete it and run this again. On Debian or Ubuntu, install python3-venv first.');
  if (r.status !== 0) process.exit(r.status ?? 1);
};

if (!pythonPath()) run(process.platform === 'win32' ? 'python' : 'python3', ['-m', 'venv', path.join(ROOT, '.venv')]);
run(pythonPath(), ['-m', 'pip', 'install', '--upgrade', 'faster-whisper']);
console.log('\nAlignment ready. The Whisper model downloads on first use (~150 MB).');
