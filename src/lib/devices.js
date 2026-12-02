// Brand-aware drawing devices. Scenes call these instead of drawing brand-specific decoration themselves, so the
// same scene looks right in NIHR, HSMA and Exeter style. Each call is sent to the active brand (src/brands/<name>/devices.js).
//
//   card(parent, { w, h, accent })        panel (NIHR: flat rounded; HSMA: glowing neon top edge; Exeter: flat, small corners)
//   rule(parent, { w })                   underline / divider (NIHR: coral bar; HSMA: gradient bar; Exeter: square green bar)
//   title(parent, str, { size })          heading with its rule. Returns { g, text, line }
//   label(parent, str, { size })          small label
//   node(parent, { r, color })            map / timeline dot
//   backdrop(parent)                      optional full-frame decoration (HSMA vignette), or null
//   terminal(parent, { title, lines })    window whose lines reveal one by one: .reveal(tl, at)
//   gradientDevice(parent, name, opts)    NIHR toolkit graphic device (null in HSMA and Exeter)
//
// The filters #glow, #glow-soft and (HSMA) #bloom and #hsma-gradient exist on every stage (see engine/stage.js).

import { brand } from '../themeState.js';

const call = (name) => (...args) => brand().devices[name](...args);

export const card = call('card');
export const rule = call('rule');
export const title = call('title');
export const label = call('label');
export const node = call('node');
export const backdrop = call('backdrop');
export const terminal = call('terminal');
export const gradientDevice = call('gradientDevice');
export const brandDefs = call('defs');

/** True when the active brand draws glows. Use to switch a glow filter on only where it belongs. */
export const glows = () => brand().tokens.glow.on;
