// Shared by render.mjs and frames.mjs: start the Vite dev server and a headless Chrome/Edge, then open the preview
// in render mode, with the page sized to the format's frame (1920×1080, or 1080×1920 for a vertical version).

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import { ROOT } from './manifest.mjs';

const { FORMATS } = await import(pathToFileURL(path.join(ROOT, 'src/formats.js')).href);

export function findBrowser(explicit) {
  const candidates = [
    explicit,
    process.env.ANIM_BROWSER,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    process.env.LOCALAPPDATA && `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`, // per-user install
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error('No Chrome/Edge found. Pass --browser "path\\to\\chrome.exe".');
  return found;
}

/** Starts Vite (no auto-align) and a headless browser. Call close() when done. */
export async function startRenderer({ browserPath } = {}) {
  process.env.ANIM_NO_AUTOALIGN = '1';
  const server = await createServer({ root: ROOT, configFile: path.join(ROOT, 'vite.config.js'), logLevel: 'error', server: { port: 5199, strictPort: false } });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: findBrowser(browserPath),
      headless: true,
      defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
      // ANIM_BROWSER_NO_SANDBOX: for containers (such as Codespaces), where Chromium's sandbox can't start.
      args: ['--hide-scrollbars', '--force-color-profile=srgb', ...(process.env.ANIM_BROWSER_NO_SANDBOX ? ['--no-sandbox'] : [])],
    });
  } catch (e) {
    await server.close();
    throw e;
  }
  return {
    url,
    browser,
    async close() {
      await browser.close();
      await server.close();
    },
  };
}

/**
 * Opens the preview in render mode for a brand and background mode, and waits until fonts and images are loaded.
 * music: the --music choice (a file name in assets/music/, or 'none'), so scenes show the right credit; omit for the default.
 * format: a key of src/formats.js FORMATS (default landscape). captions: true or false to draw captions into the
 * picture, or null for the format's default. portraitLayout: a key of src/formats.js PORTRAIT_LAYOUTS, or null for
 * the project's portraitLayout. scale: device pixels per CSS pixel, for a render at another resolution (1 = the
 * format's own size; the scenes are vector, so they stay sharp).
 */
export async function openRenderPage(r, { brand, bg, music, format = 'landscape', captions = null, portraitLayout = null, motion = null, opener = null, scale = 1 }) {
  const f = FORMATS[format];
  if (!f) throw new Error(`Unknown format "${format}". Formats: ${Object.keys(FORMATS).join(', ')}`);
  const page = await r.browser.newPage();
  await page.setViewport({ width: f.w, height: f.h, deviceScaleFactor: scale });
  page.on('console', (m) => (m.type() === 'warn' || m.type() === 'error' ? console.log(`  [page] ${m.text()}`) : null));
  const query = [
    'render',
    `brand=${brand}`,
    `bg=${bg}`,
    music ? `music=${encodeURIComponent(music)}` : '',
    `format=${format}`,
    captions == null ? '' : `captions=${captions ? 'on' : 'off'}`,
    portraitLayout ? `layout=${portraitLayout}` : '',
    motion ? `motion=${motion}` : '',
    opener ? `opener=${opener}` : '',
  ].filter(Boolean);
  await page.goto(`${r.url}?${query.join('&')}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.anim, { timeout: 30000 });
  await page.evaluate(() => window.anim.ready);
  return page;
}
