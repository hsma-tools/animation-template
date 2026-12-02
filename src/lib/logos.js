// Logo files in assets/brands, drawn as cropped <image>s centred on their own origin.
// `new URL(..., import.meta.url)` is served by Vite in the browser and is harmless in Node
// (npm run status imports scene modules but never calls logo()).
//
// crop = the visible content box inside the file (in image pixels), measured with
//   magick identify -format "%@" file.png      -> WxH+X+Y   so crop = [X, Y, X+W, Y+H]
// so the padding some files have doesn't throw off the layout.
//
// Names: 'brand' always means the active brand's own logo (HSMA's, or the NIHR one).

import { el, group } from '../engine/svg.js';
import { brand } from '../themeState.js';


export const LOGOS = {
  hsma: { url: new URL('../../assets/brands/hsma/logos/Chalky HSMA-07-wide white logo.png', import.meta.url).href, size: [4983, 1650], crop: [151, 88, 4798, 1567] },
  hsmaTagline: { url: new URL('../../assets/brands/hsma/logos/Chalky HSMA-07-wide white logo - new tagline.png', import.meta.url).href, size: [4983, 1650], crop: [287, 268, 4545, 1376] },
  hsmaTall: { url: new URL('../../assets/brands/hsma/logos/Chalky HSMA-07-wide white logo tall with tagline - new tagline.png', import.meta.url).href, size: [3465, 3465], crop: [395, 440, 3101, 3209] },
  hsmaIcon: { url: new URL('../../assets/brands/hsma/logos/hsma_icon_white.png', import.meta.url).href, size: [400, 400], crop: [3, 3, 397, 397] },
  lambda: { url: new URL('../../assets/brands/hsma/logos/lambda-logo-transparent-png.png', import.meta.url).href, size: [4000, 1384], crop: [656, 336, 3344, 1047] },
  nihr: { url: new URL('../../assets/brands/nihr/logos/nihr-logo.png', import.meta.url).href, size: [4912, 736], crop: [153, 154, 4765, 571] },
  arc: { url: new URL('../../assets/brands/nihr/logos/arc-white-coral.png', import.meta.url).href, size: [5446, 1531], crop: [510, 510, 4936, 1021] },
};

/** Which logo 'brand' means for each brand. */
const BRAND_LOGO = { nihr: 'nihr', hsma: 'hsma' };

/** Draw logo `name` at `width` px wide, centred on (0,0). Returns the group; its height is in g.dataset.h. */
export function logo(parent, name, { width = 400 } = {}) {
  const key = name === 'brand' ? BRAND_LOGO[brand().name] : name;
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
