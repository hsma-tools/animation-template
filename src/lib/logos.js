// Logo files in assets/brands, drawn as cropped <image>s centred on their own origin.
// `new URL(..., import.meta.url)` is served by Vite in the browser and is harmless in Node
// (npm run status imports scene modules but never calls logo()).
//
// crop = the visible content box inside the file (in image pixels), measured with
//   magick identify -format "%@" file.png      -> WxH+X+Y   so crop = [X, Y, X+W, Y+H]
// so the padding some files have doesn't throw off the layout.
//
// Names: 'brand' always means the active brand's own logo (HSMA's, the NIHR one, ...).
//
// A brand mapped to null in BRAND_LOGO has no logo file yet, and logo(…, 'brand') draws a dashed placeholder
// of the same width instead. Exeter is one: its guidelines forbid recreating the logo, so it waits for the
// official file. To add it: put the file in assets/brands/exeter/logos/, add a LOGOS.exeter entry with its
// path written out in full, and set BRAND_LOGO.exeter = 'exeter'.
//
// On a light background surface (theme.light, see src/theme.js), 'brand' means the brand's dark version from
// LIGHT_LOGO. A brand without one draws the placeholder, labelled so it is obvious, never a white logo on white.

import { el, group, text } from '../engine/svg.js';
import { brand, theme } from '../themeState.js';


export const LOGOS = {
  hsma: { url: new URL('../../assets/brands/hsma/logos/Chalky HSMA-07-wide white logo.png', import.meta.url).href, size: [4983, 1650], crop: [151, 88, 4798, 1567] },
  hsmaTagline: { url: new URL('../../assets/brands/hsma/logos/Chalky HSMA-07-wide white logo - new tagline.png', import.meta.url).href, size: [4983, 1650], crop: [287, 268, 4545, 1376] },
  hsmaTall: { url: new URL('../../assets/brands/hsma/logos/Chalky HSMA-07-wide white logo tall with tagline - new tagline.png', import.meta.url).href, size: [3465, 3465], crop: [395, 440, 3101, 3209] },
  hsmaIcon: { url: new URL('../../assets/brands/hsma/logos/hsma_icon_white.png', import.meta.url).href, size: [400, 400], crop: [3, 3, 397, 397] },
  lambda: { url: new URL('../../assets/brands/hsma/logos/lambda-logo-transparent-png.png', import.meta.url).href, size: [4000, 1384], crop: [656, 336, 3344, 1047] },
  nihr: { url: new URL('../../assets/brands/nihr/logos/nihr-logo.png', import.meta.url).href, size: [4912, 736], crop: [153, 154, 4765, 571] },
  arc: { url: new URL('../../assets/brands/nihr/logos/arc-white-coral.png', import.meta.url).href, size: [5446, 1531], crop: [510, 510, 4936, 1021] },
  nihrNavy: { url: new URL('../../assets/brands/nihr/toolkit/logos/core/core-01.png', import.meta.url).href, size: [1634, 376], crop: [124, 123, 1512, 253] },
};

/** Which logo 'brand' means for each brand. */
const BRAND_LOGO = { nihr: 'nihr', hsma: 'hsma', exeter: null };
/** The dark version of each brand's logo, for light background surfaces (null: none yet). */
const LIGHT_LOGO = { nihr: 'nihrNavy', hsma: null, exeter: null };

/** Draw logo `name` at `width` px wide, centred on (0,0). Returns the group; its height is in g.dataset.h. */
export function logo(parent, name, { width = 400 } = {}) {
  const onLight = name === 'brand' && theme.light;
  const key = name === 'brand' ? (onLight ? LIGHT_LOGO : BRAND_LOGO)[brand().name] : name;
  if (name === 'brand' && !key) return placeholder(parent, width, onLight && BRAND_LOGO[brand().name] ? 'Logo: dark version needed' : 'Logo');
  const L = LOGOS[key];
  if (!L) throw new Error(`Unknown logo "${name}". Logos: brand, ${Object.keys(LOGOS).join(', ')}`);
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
