// npm run docs:shots: screenshots of the preview and the record page for the documentation site, into
// docs/public/shots/. Uses the same headless browser as the render (tools/browser.mjs), in the demo brand.
// Run it again whenever the pages' look changes. Options: --browser "C:\path\to\chrome.exe"
//
// The screenshots show this project as it stands: run it on the template's demo, with no takes recorded.

import './brand-pack.mjs'; // first: writes src/brands/pack.generated.js, which the brand registry imports
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './manifest.mjs';
import { startRenderer } from './browser.mjs';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const OUT = path.join(ROOT, 'docs', 'public', 'shots');
fs.mkdirSync(OUT, { recursive: true });

const SHOTS = [
  // name, page and query, what to do before the shot
  { name: 'preview', url: 'index.html?brand=demo&bg=single&t=9', wait: '#summary .ok' },
  { name: 'preview-vertical', url: 'index.html?brand=demo&bg=single&format=portrait&t=9', wait: '#summary .ok', keys: ['s'] },
  { name: 'record', url: 'record.html', wait: '#clip-list > *' },
];

const r = await startRenderer({ browserPath: opt('browser') });
try {
  for (const s of SHOTS) {
    const page = await r.browser.newPage();
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await page.goto(`${r.url}${s.url}`, { waitUntil: 'load' });
    await page.waitForSelector(s.wait, { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
    for (const k of s.keys ?? []) {
      await page.mouse.click(5, 5); // focus the page, not a control
      await page.keyboard.press(k);
    }
    await new Promise((res) => setTimeout(res, 1500)); // let the seek, fonts and images settle
    const file = path.join(OUT, `${s.name}.png`);
    await page.screenshot({ path: file });
    console.log(`  ${path.relative(ROOT, file)}`);
    await page.close();
  }
} finally {
  await r.close();
}
