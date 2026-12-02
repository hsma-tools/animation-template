// Brand-aware drawing devices. Scenes call these instead of drawing brand-specific decoration themselves, so the
// same scene looks right in every brand. Each call is sent to the active brand's devices.js (src/brands/demo/, or
// brands/<name>/ for a brand in the brand pack), which decides the look: flat or glowing, round or pixel-art.
//
//   card(parent, { w, h, accent })        panel, optionally with an accent edge
//   rule(parent, { w })                   underline / divider
//   title(parent, str, { size })          heading with its rule. Returns { g, text, line }
//   label(parent, str, { size })          small label
//   node(parent, { r, color })            map / timeline dot
//   backdrop(parent)                      optional full-frame decoration (a vignette, say), or null
//   terminal(parent, { title, lines })    window whose lines reveal one by one: .reveal(tl, at)
//   gradientDevice(parent, name, opts)    a brand's own image-based graphic device, or null where it has none
//   person(parent, { color, scale })      standing person, origin at the feet, ~300 tall. Returns { g, frames }
//   bust(parent, { color, scale })        head and shoulders, origin at bottom centre, ~160 wide. Returns g
//   walk(tl, p, { at, dur, x0, y0, x1, y1 })   walk a person() between two points, smoothly or stepped frame by
//                                         frame, as the brand draws it. Seekable.
//
// The filters #glow and #glow-soft exist on every stage, plus any a brand adds in its defs() (see engine/stage.js).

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
export const person = call('person');
export const bust = call('bust');
export const walk = call('walk');
export const brandDefs = call('defs');

/** True when the active brand draws glows. Use to switch a glow filter on only where it belongs. */
export const glows = () => brand().tokens.glow.on;
