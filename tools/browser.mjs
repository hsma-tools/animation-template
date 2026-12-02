// Shared by render.mjs and frames.mjs: start the Vite dev server and a headless Chrome/Edge
// sized to the 1920×1080 stage, then open the preview in render mode.

import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import { ROOT } from './manifest.mjs';

export function findBrowser(explicit) {
  const candidates = [
    explicit,
    process.env.ANIM_BROWSER,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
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
 */
export async function openRenderPage(r, { brand, bg, music }) {
  const page = await r.browser.newPage();
  page.on('console', (m) => (m.type() === 'warn' || m.type() === 'error' ? console.log(`  [page] ${m.text()}`) : null));
  await page.goto(`${r.url}?render&brand=${brand}&bg=${bg}${music ? `&music=${encodeURIComponent(music)}` : ''}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.anim, { timeout: 30000 });
  await page.evaluate(() => window.anim.ready);
  return page;
}
