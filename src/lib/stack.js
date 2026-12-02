// Vertical stacking for portrait builds: place blocks one below another down a box and share out the height it has
// to spare, so one buildPortrait fills whatever content area it is given (900×1040 in the social layout, 900×1360 in
// the centred one; see PORTRAIT_LAYOUTS in src/formats.js) instead of bunching at the top.

/**
 * stack(box, sizes, options) -> one { top, cy, bottom } per block, top to bottom.
 *   box     the area to fill, usually ctx.frame.content (only y and h are used)
 *   sizes   each block's height in px, top to bottom (what it really covers: text from cap height to descender,
 *           a card's full height, a person from head to feet)
 *   gap     the least space between neighbours: one number, or one per gap (sizes.length - 1)
 *   grow    how much of the spare height each gap takes, relative to the others: one number, or one per gap
 *   edge    the share left above the first block and below the last, each, in the same units as grow
 * When the blocks don't fit, the gaps stay at their least and the stack is centred on the box.
 */
export function stack(box, sizes, { gap = 40, grow = 1, edge = 1 } = {}) {
  const n = sizes.length;
  const each = (v) => Array.from({ length: Math.max(0, n - 1) }, (_, i) => (Array.isArray(v) ? v[i] : v));
  const gaps = each(gap);
  const weights = each(grow);
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const used = sum(sizes) + sum(gaps);
  const shares = sum(weights) + 2 * edge;
  const unit = shares > 0 ? Math.max(0, box.h - used) / shares : 0;
  let y = box.y + (box.h - used - unit * sum(weights)) / 2;
  return sizes.map((h, i) => {
    const top = y;
    y += h + (i < n - 1 ? gaps[i] + unit * weights[i] : 0);
    return { top, cy: top + h / 2, bottom: top + h };
  });
}
