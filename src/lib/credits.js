// End credits: the small print every video ends with. First how AI was used in making it (aiCredit in
// project.config.js, written with the ai-credit skill), then the music's credit where its licence needs one
// (`credit` in src/music.js).
//
// The closing scene calls endCredits() where its layout has room. If the last scene doesn't call it, the stage draws
// it anyway, at the bottom of the frame's content area, and warns: every video carries its credits.

import { group, text, wrapLines } from '../engine/svg.js';
import { theme } from '../themeState.js';
import { fadeIn } from './anim.js';

/** The lines to show, in order: the AI-use credit, then the music credit. Empty when there is neither. */
export function creditLines(ctx) {
  const c = ctx.credits ?? { ai: '', music: ctx.music?.credit ?? '' };
  return [c.ai, c.music ? `Music: ${c.music}` : ''].filter(Boolean);
}

/**
 * Draw the end credits into `parent`, centred on x, in theme.inkSoft, fading in at `at` (default: 4 s before the
 * scene ends, but not before its last clip starts). Give `bottom` (the last line's baseline, however many lines they wrap to) or `y` (the first
 * line's). Long credits wrap at `chars`. Returns the group, or null when there is nothing to show.
 */
export function endCredits(parent, ctx, { x, y, bottom, size = 22, chars = 140, lineHeight = 1.25, at } = {}) {
  if (ctx.credits) ctx.credits.drawn = true;
  const lines = creditLines(ctx);
  if (!lines.length) return null;

  const str = lines.join('\n');
  const n = lines.reduce((sum, l) => sum + wrapLines(l, chars).length, 0);
  const top = bottom != null ? bottom - (n - 1) * size * lineHeight : y;
  const g = group(parent); // no transform of its own: fadeIn sets x and y, which would replace it
  text(g, str, { x, y: top, size, lineHeight, maxChars: chars, fill: theme.inkSoft });

  fadeIn(ctx.tl, g, at ?? defaultAt(ctx));
  return g;
}

/** When the credits fade in if the scene doesn't say: 4 s before it ends, but not before its last clip starts. */
function defaultAt(ctx) {
  const last = ctx.scene?.clips?.[ctx.scene.clips.length - 1];
  return Math.max(ctx.start, last ? last.start : ctx.start, ctx.end - 4);
}

/** Where the stage puts the credits when the last scene doesn't draw them: the bottom of the content area. */
export function fallbackCredits(parent, ctx) {
  const box = ctx.frame.content;
  if (ctx.frame.portrait) return endCredits(parent, ctx, { x: box.cx, bottom: box.y + box.h - 20, size: 26, chars: 62 });
  // Landscape: above the bottom 110 px, where some brands draw a band.
  return endCredits(parent, ctx, { x: box.cx, bottom: Math.min(box.y + box.h - 20, ctx.frame.h - 130), size: 22, chars: 140 });
}
