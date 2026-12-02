// Captions drawn into the picture, for a vertical version (mostly watched muted) or wherever a player can't show
// subtitles. One block per caption chunk, shown from its start to its end with tl.set, so seek(t) is exact.
//
// Each block takes its colours from the surface of the scene it falls in (the stage makes that the live theme
// first), so it reads on every background. A brand can draw its own block (devices.subtitle, see src/lib/devices.js);
// the default is a rounded plate in theme.ink with the words in theme.bg.

import gsap from 'gsap';
import { el, group, text, wrapLines } from './svg.js';
import { theme } from '../themeState.js';
import { textWidth } from '../lib/shapes.js';
import { subtitle } from '../lib/devices.js';

function defaultBlock(parent, lines, { size, maxWidth }) {
  const lh = size * 1.25;
  const padX = size * 0.55;
  const padY = size * 0.3;
  // textWidth is a regular-weight estimate; captions are bold, so allow a little more.
  const w = Math.min(maxWidth, Math.max(...lines.map((ln) => textWidth(ln, size) * 1.12)) + padX * 2);
  const h = lines.length * lh + padY * 2;
  el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: Math.min(theme.radius ?? 16, h / 2) + 6, fill: theme.ink, opacity: 0.92 }, parent);
  // Baseline of the first line: centre the block of lines on the origin (cap height ~0.36 of the size below centre).
  const y0 = -((lines.length - 1) * lh) / 2 + size * 0.36;
  text(parent, lines.join('\n'), { y: y0, size, lineHeight: 1.25, fill: theme.bg, 'font-family': theme.font, 'font-weight': 700 });
}

/**
 * Draw the captions on `layer`. chunks: from buildCaptions(). opts: the format's captions settings
 * ({ band, size, maxChars }). beforeChunk(chunk): called before each block is drawn, so the stage can make the
 * surface of the scene under it the live theme.
 */
export function drawCaptions(layer, tl, chunks, { band, size, maxChars }, beforeChunk = () => {}) {
  for (const c of chunks) {
    beforeChunk(c);
    const lines = wrapLines(c.text, maxChars);
    if (!lines.length) continue;
    const g = group(layer, { transform: `translate(${band.cx}, ${band.cy})`, class: 'caption' });
    if (!subtitle(g, lines, { size, maxWidth: band.w })) defaultBlock(g, lines, { size, maxWidth: band.w });
    gsap.set(g, { autoAlpha: 0 });
    tl.set(g, { autoAlpha: 1 }, c.start);
    tl.set(g, { autoAlpha: 0 }, c.end);
  }
}
