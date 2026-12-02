// npm run icon -- add school groups bar_chart     copy Google Material Symbols (outlined) into src/brands/icons/material.js
// npm run icon -- list                            icons already available
// npm run icon -- search chart                    find icon names in the full set
//
// Icons are copied in as path data (not read from node_modules at run time), so they work in the browser, in the
// render and in Node (`npm run status` imports scenes without a DOM). Material Symbols is Apache-2.0.
// The NIHR guidelines (p.65) say their icons are based on Material icons with a coral accent.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './manifest.mjs';

const SRC = path.join(ROOT, 'node_modules/@material-symbols/svg-400/outlined');
const FILE = path.join(ROOT, 'src/brands/icons/material.js');
const [cmd, ...names] = process.argv.slice(2);

const existing = fs.existsSync(FILE) ? (await import(pathToFileURL(FILE).href + `?t=${Date.now()}`)).materialIcons : {};

if (cmd === 'list') {
  console.log(Object.keys(existing).sort().join('\n') || '(none)');
} else if (cmd === 'search') {
  const q = names[0] || '';
  const hits = fs.readdirSync(SRC).map((f) => f.replace(/\.svg$/, '')).filter((n) => n.includes(q));
  console.log(hits.slice(0, 60).join('\n') + (hits.length > 60 ? `\n… and ${hits.length - 60} more` : ''));
} else if (cmd === 'add' && names.length) {
  for (const n of names) {
    const f = path.join(SRC, `${n}.svg`);
    if (!fs.existsSync(f)) {
      console.error(`No icon "${n}". Try: npm run icon -- search ${n.split('_')[0]}`);
      continue;
    }
    const svg = fs.readFileSync(f, 'utf8');
    existing[n] = { d: /<path d="([^"]+)"/.exec(svg)[1], viewBox: /viewBox="([^"]+)"/.exec(svg)[1] };
    console.log(`added ${n}`);
  }
  const body = Object.keys(existing).sort().map((k) => `  ${k}: { d: '${existing[k].d}', viewBox: '${existing[k].viewBox}' },`).join('\n');
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, `// Google Material Symbols (outlined, weight 400), Apache-2.0. Add more with: npm run icon -- add <name> ...\n// Written by tools/icons.mjs; edit by running it.\n\nexport const materialIcons = {\n${body}\n};\n`);
} else {
  console.log('Usage: npm run icon -- add <name> [<name> ...] | list | search <text>');
  process.exit(cmd ? 1 : 0);
}
