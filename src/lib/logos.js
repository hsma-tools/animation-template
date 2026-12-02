// Logos, drawn as cropped <image>s centred on their own origin. Each brand lists its own logo files (`logos` in
// its index.js: { brand, onLight, files }), so the files and their crop boxes live with the brand.
// `new URL(..., import.meta.url)` is served by Vite in the browser and is harmless in Node
// (npm run status imports scene modules but never calls logo()).
//
// crop = the visible content box inside the file (in image pixels), so the padding some files have doesn't throw
// off the layout.
//
// Names: 'brand' always means the active brand's own logo (its logos.brand). Any other name is a key of some
// installed brand's logos.files (for example 'lambda'), whatever the active brand is.
//
// A brand whose logos.brand is null has no logo file yet, and logo(…, 'brand') draws a dashed placeholder of the
// same width instead. On a light background surface (theme.light, see src/theme.js), 'brand' means logos.onLight,
// the brand's dark version. A brand without one draws the placeholder, labelled so it is obvious, never a white
// logo on white.

import { el, group, text } from '../engine/svg.js';
import { brand, theme } from '../themeState.js';
import { brands, packInstalled } from '../brands/index.js';

/** Every installed brand's logo files, by name. */
export const LOGOS = Object.assign({}, ...Object.values(brands).map((b) => b.logos?.files ?? {}));

/** Draw logo `name` at `width` px wide, centred on (0,0). Returns the group; its height is in g.dataset.h. */
export function logo(parent, name, { width = 400 } = {}) {
  const own = brand().logos ?? {};
  const onLight = name === 'brand' && theme.light;
  const key = name === 'brand' ? (onLight ? own.onLight : own.brand) : name;
  if (name === 'brand' && !key) return placeholder(parent, width, onLight && own.brand ? 'Logo: dark version needed' : 'Logo');
  const L = LOGOS[key];
  if (!L) {
    const hint = packInstalled ? '' : " Brand logos come from the brand pack in brands/, which isn't installed.";
    throw new Error(`Unknown logo "${name}". Logos: brand, ${Object.keys(LOGOS).join(', ')}.${hint}`);
  }
  const [x0, y0, x1, y1] = L.crop;
  const cw = x1 - x0;
  const ch = y1 - y0;
  const height = (width * ch) / cw;
  const g = group(parent);
  const svg = el('svg', { x: -width / 2, y: -height / 2, width, height, viewBox: `${x0} ${y0} ${cw} ${ch}`, overflow: 'hidden' }, g);
  el('image', { href: L.url, x: 0, y: 0, width: L.size[0], height: L.size[1] }, svg);
  g.dataset.h = String(height);
  return g;
}

/** Stand-in for a brand logo that hasn't been supplied yet: a dashed box, width × width/3.2, centred on (0,0). */
function placeholder(parent, width, label) {
  const height = width / 3.2;
  const g = group(parent);
  el('rect', { x: -width / 2, y: -height / 2, width, height, rx: 6, fill: 'none', stroke: theme.inkFaint, 'stroke-width': 3, 'stroke-dasharray': '14 10' }, g);
  text(g, label, { x: 0, y: height * 0.1, size: Math.round(height * (label.length > 4 ? 0.16 : 0.28)), fill: theme.inkFaint, 'font-family': theme.fontLabel, 'font-weight': 500 });
  g.dataset.h = String(height);
  return g;
}
