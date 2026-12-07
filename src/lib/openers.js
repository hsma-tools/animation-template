// Openings: ready-made ways to start a video, so each video can begin its own way. Each one is drawn from the brand's
// devices (title, rule, card, label, node, logo, icon), so it wears every brand, and lays itself out from
// ctx.frame.content, so one call serves both build(ctx) and buildPortrait(ctx).
//
//   opener(root, ctx, 'split', {
//     title: project.title,                 // the heading
//     sub: 'A two-minute guide',            // optional: one short line under it
//     hook: '1 in 4',                       // 'hook' only: a number, question or short phrase shown first
//     icon: 'school',                       // 'split' only: a Material icon for the topic (else the logo goes in the card)
//     logo: true,                           // false: no logo
//     cues: { hook: cue('hook'), title: cue('title'), sub: cue('sub'), logo: cue('logo') },  // only title is needed
//   });
//
// Styles (OPENERS below): centred, split, words, wipe, hook, frame, cold. The storyboard stage proposes two or three
// for the user to choose from (.claude/skills/storyboard). ?opener=<style> in the preview and --opener <style> for
// frames and render override the style every opener() call asks for, to compare them with the real title.
//
// Draw the backdrop first (backdrop(root, ctx)), then call opener(). It returns { style, parts }, the groups it drew,
// for a scene that wants to add to them. 'cold' draws only a small title and logo, and leaves the picture to the scene.

import gsap from 'gsap';
import { group, el, wrapLines, centre } from '../engine/svg.js';
import { theme, state } from '../themeState.js';
import { title, label, rule, card, node } from './devices.js';
import { logo as drawLogo } from './logos.js';
import { icon as drawIcon } from './icons.js';
import { stack } from './stack.js';
import { fadeIn, popIn, headingIn, ruleIn, maskRise, splitText, wordsIn, wipeIn } from './anim.js';
import { dur, ease } from './feel.js';

const LINE = 1.25; // text()'s line height

/** Lines a heading wraps to (no wrap: one). */
const linesOf = (str, maxChars) => (maxChars ? wrapLines(str, maxChars).length : 1);

/** A heading block's height: cap top of the first line to the rule under the last. */
const headingH = (n, size) => size * 0.8 + (n - 1) * size * LINE + size * 0.5;

/** Where to put a heading's first baseline so its block is centred on cy. */
const firstBaseline = (cy, n, size) => cy - headingH(n, size) / 2 + size * 0.8;

/** The width of a heading's rule, for moving it under a left-aligned heading. */
function ruleWidth(line) {
  const w = parseFloat(line.getAttribute('width'));
  if (Number.isFinite(w)) return w;
  try {
    return line.getBBox().width;
  } catch {
    return 0;
  }
}

/**
 * title() with its rule moved under the last line. Brands place the rule by estimating the lines as
 * length / maxChars, which can be one short of how text() really wraps; this moves it down to match.
 */
function headingAt(parent, str, opts) {
  const h = title(parent, str, opts);
  if (h.line && opts.maxChars) {
    const short = linesOf(str, opts.maxChars) - Math.ceil(str.length / opts.maxChars);
    if (short > 0) gsap.set(h.line, { y: `+=${short * opts.size * LINE}` }); // relative: a brand's rule may sit on a translate
  }
  return h;
}

/** A heading from title(), set left-aligned on its group's origin: text starts at x = 0, its rule under the start. */
function alignStart(heading) {
  heading.text.setAttribute('text-anchor', 'start');
  if (heading.line) gsap.set(heading.line, { x: `+=${ruleWidth(heading.line) / 2}` });
  return heading;
}

/** A group placed at (x, y), for drawing into and animating: the position is on an outer group (fadeIn and the
 * other helpers set x and y, which would replace it). */
const placed = (parent, x, y) => group(group(parent, { transform: `translate(${x}, ${y})` }));

/**
 * The logo, unless the call says logo: false: an inner group to animate, centred on (x, y), or lower if its top
 * would come above `below` (logos differ in shape, so its height is known only once drawn).
 */
function logoAt(parent, o, x, y, width, below = -Infinity) {
  if (o.logo === false) return null;
  const outer = group(parent);
  const g = group(outer);
  const h = Number(drawLogo(g, 'brand', { width }).dataset.h) || width / 3.2;
  outer.setAttribute('transform', `translate(${x}, ${Math.max(y, below + h / 2)})`);
  return g;
}

/** When the logo arrives: its cue, else a little after the title. */
const logoTime = (o) => o.cues.logo ?? o.cues.title + dur(0.9);
/** When the sub line arrives: its cue, else a little after the title. */
const subTime = (o) => o.cues.sub ?? o.cues.title + dur(0.7);

// Each style draws into root from ctx.frame (portrait or not) and returns its parts.
const STYLES = {
  /** The heading centred with its rule drawing out, the logo below. */
  centred({ root, tl, frame }, o) {
    const P = frame.portrait;
    const box = frame.content;
    const size = P ? 104 : 110;
    const maxChars = P ? 14 : 24;
    const n = linesOf(o.title, maxChars);
    let ty = P ? box.y + box.h * 0.34 : 440;
    let ly = P ? box.y + box.h * 0.76 : 800;
    let sy = null;
    const subSize = 44;
    if (o.sub && P) {
      const [h, s, l] = stack(box, [headingH(n, size), subSize, 200], { gap: [50, 80] });
      ty = firstBaseline(h.cy, n, size);
      sy = s.bottom - subSize * 0.2;
      ly = l.cy;
    } else if (o.sub) sy = ty + (n - 1) * size * LINE + size * 0.4 + 90;

    const tg = group(root, { transform: `translate(${box.cx}, ${ty})` });
    const heading = headingAt(tg, o.title, { size, maxChars });
    headingIn(tl, heading, o.cues.title);
    let sub = null;
    if (o.sub) {
      sub = placed(root, box.cx, sy);
      label(sub, o.sub, { size: subSize, color: theme.inkSoft });
      fadeIn(tl, sub, subTime(o), { y: 16 });
    }
    const lg = logoAt(root, o, box.cx, ly, P ? 600 : o.sub ? 440 : 560, sy == null || P ? -Infinity : sy + 50);
    if (lg) popIn(tl, lg, logoTime(o));
    return { title: tg, heading, sub, logo: lg };
  },

  /** A left-aligned heading beside a card holding the topic's icon (or the logo). Portrait: the card above. */
  split({ root, tl, frame }, o) {
    const P = frame.portrait;
    const box = frame.content;
    const size = P ? 96 : 104;
    const maxChars = P ? 14 : 14;
    const n = linesOf(o.title, maxChars);
    const subSize = 44;
    const cardS = P ? 360 : 600;
    const smallLogo = o.icon && o.logo !== false;
    let x0, ty, cx, cy, sy, lx, ly;
    if (P) {
      const sizes = [cardS, headingH(n, size), ...(o.sub ? [subSize] : []), ...(smallLogo ? [90] : [])];
      const blocks = stack(box, sizes, { gap: 44 });
      x0 = box.x + 30;
      cx = box.cx;
      cy = blocks[0].cy;
      ty = firstBaseline(blocks[1].cy, n, size);
      sy = o.sub ? blocks[2].bottom - subSize * 0.2 : null;
      ly = smallLogo ? blocks[blocks.length - 1].cy : null;
    } else {
      x0 = 160;
      cx = 1430;
      cy = 500;
      const blockH = headingH(n, size) + (o.sub ? subSize + 50 : 0);
      ty = firstBaseline(cy - (o.sub ? (subSize + 50) / 2 : 0), n, size);
      sy = o.sub ? cy + blockH / 2 - subSize * 0.2 : null;
      ly = 900;
    }
    lx = x0 + (P ? 130 : 150);

    // The card slides in, then the icon (or logo) pops into it.
    const cardPos = group(root, { transform: `translate(${cx}, ${cy})` });
    const cardG = group(cardPos);
    card(cardG, { w: cardS, h: cardS, accent: theme.accent });
    fadeIn(tl, cardG, o.cues.title, { x: P ? 0 : 80, y: P ? 40 : 0 });
    const inner = group(cardG);
    if (o.icon) drawIcon(inner, o.icon, { size: cardS * 0.5, color: theme.accent });
    else if (o.logo !== false) drawLogo(inner, 'brand', { width: cardS * 0.72 });
    popIn(tl, inner, o.cues.title + dur(0.3));

    const tg = group(root, { transform: `translate(${x0}, ${ty})` });
    const heading = alignStart(headingAt(tg, o.title, { size, maxChars }));
    headingIn(tl, heading, o.cues.title + dur(0.15), { align: 'start' });
    let sub = null;
    if (o.sub) {
      sub = placed(root, x0, sy);
      label(sub, o.sub, { size: subSize, color: theme.inkSoft, anchor: 'start' });
      fadeIn(tl, sub, subTime(o), { x: -20 });
    }
    const lg = smallLogo ? logoAt(root, o, lx, ly, P ? 260 : 300) : null;
    if (lg) fadeIn(tl, lg, logoTime(o));
    return { title: tg, heading, sub, logo: lg, card: cardG };
  },

  /** Big left-aligned lines, revealed word by word, a rule drawing under them; a small logo in the corner. */
  words({ root, tl, frame }, o) {
    const P = frame.portrait;
    const box = frame.content;
    const lines = wrapLines(o.title, P ? 11 : 13);
    const size = P ? (lines.length > 4 ? 100 : 120) : lines.length > 3 ? 120 : 150;
    const lead = size * 1.08;
    const subSize = 44;
    const blockH = size * 0.8 + (lines.length - 1) * lead + size * 0.45;
    const x0 = P ? box.x + 40 : 160;
    let top, sy, lx, ly;
    if (P) {
      const sizes = [blockH, ...(o.sub ? [subSize] : []), ...(o.logo !== false ? [90] : [])];
      const blocks = stack(box, sizes, { gap: 60 });
      top = blocks[0].top;
      sy = o.sub ? blocks[1].bottom - subSize * 0.2 : null;
      lx = x0 + 130;
      ly = blocks[blocks.length - 1].cy;
    } else {
      top = 480 - (blockH + (o.sub ? subSize + 60 : 0)) / 2;
      sy = top + blockH + 60 + subSize * 0.8;
      lx = 1824 - 190;
      ly = 900;
    }

    const words = [];
    const tg = group(root, { transform: `translate(${x0}, ${top + size * 0.8})` });
    lines.forEach((ln, i) => {
      const row = group(tg, { transform: `translate(0, ${i * lead})` });
      const h = alignStart(title(row, ln, { size, underline: false }));
      words.push(...splitText(h.text, 'words'));
    });
    wordsIn(tl, words, o.cues.title, { stagger: 0.14 });
    const rg = group(tg, { transform: `translate(${P ? 90 : 110}, ${(lines.length - 1) * lead + size * 0.38})` });
    const bar = rule(rg, { w: P ? 180 : 220 });
    ruleIn(tl, bar, o.cues.title + dur(0.14) * words.length + dur(0.1), { from: 'start' });

    let sub = null;
    if (o.sub) {
      sub = placed(root, x0, sy);
      label(sub, o.sub, { size: subSize, color: theme.inkSoft, anchor: 'start' });
      fadeIn(tl, sub, subTime(o), { x: -20 });
    }
    const lg = logoAt(root, o, lx, ly, P ? 260 : 320);
    if (lg) fadeIn(tl, lg, logoTime(o));
    return { title: tg, words, sub, logo: lg };
  },

  /** A band wipes across the frame, then the title rises line by line out of it; the logo below. */
  wipe({ root, tl, frame }, o) {
    const P = frame.portrait;
    const box = frame.content;
    const size = P ? 96 : 104;
    const lines = wrapLines(o.title, P ? 12 : 24);
    const bandH = size * 0.8 + (lines.length - 1) * size * LINE + size * 0.3 + (P ? 140 : 160);
    const subSize = 44;
    let by, sy, ly;
    if (P) {
      const sizes = [bandH, ...(o.sub ? [subSize] : []), ...(o.logo !== false ? [190] : [])];
      const blocks = stack(box, sizes, { gap: 70 });
      by = blocks[0].cy;
      sy = o.sub ? blocks[1].bottom - subSize * 0.2 : null;
      ly = blocks[blocks.length - 1].cy;
    } else {
      by = 450;
      sy = by + bandH / 2 + 90;
      ly = o.sub ? 830 : 790;
    }
    const W = frame.w;

    const band = group(root, { transform: `translate(0, ${by})` });
    el('rect', { x: 0, y: -bandH / 2, width: W, height: bandH, fill: theme.bgSoft }, group(band));
    wipeIn(tl, band.firstChild, o.cues.title, { box: { x: 0, y: -bandH / 2, w: W, h: bandH }, dur: dur(0.7) });
    const stripe = group(band);
    el('rect', { x: 0, y: bandH / 2 - 10, width: W, height: 10, fill: theme.accent }, stripe);
    wipeIn(tl, stripe, o.cues.title + dur(0.15), { box: { x: 0, y: bandH / 2 - 10, w: W, h: 10 }, dur: dur(0.7) });

    const first = -((lines.length - 1) * size * LINE) / 2 + size * 0.3;
    const rows = lines.map((ln, i) => {
      const row = group(band, { transform: `translate(${frame.w / 2}, ${first + i * size * LINE})` });
      title(row, ln, { size, underline: false });
      maskRise(tl, row, o.cues.title + dur(0.4) + i * dur(0.12), { box: { x: -W / 2, y: -size * 0.95, w: W, h: size * 1.25 } });
      return row;
    });

    let sub = null;
    if (o.sub) {
      sub = placed(root, box.cx, sy);
      label(sub, o.sub, { size: subSize, color: theme.inkSoft });
      fadeIn(tl, sub, subTime(o), { y: 16 });
    }
    const lg = logoAt(root, o, box.cx, ly, P ? 520 : 400);
    if (lg) popIn(tl, lg, logoTime(o));
    return { band, rows, sub, logo: lg };
  },

  /**
   * A hook first: a number, question or short phrase, large, at the `hook` cue. At `title` it shrinks up out of the
   * way and the title arrives under it. Without a hook, the title itself is shown large and settles at `logo`.
   */
  hook({ root, tl, frame }, o) {
    const P = frame.portrait;
    const box = frame.content;
    const hasHook = !!o.hook;
    const big = hasHook ? o.hook : o.title;
    const short = big.length <= (P ? 7 : 10);
    const bigSize = short ? (P ? 200 : 220) : P ? 110 : 130;
    const bigChars = short ? 0 : P ? 12 : 18;
    const bigN = linesOf(big, bigChars);
    const settled = hasHook ? 0.55 : 0.6;
    const size = 96;
    const maxChars = P ? 14 : 26;
    const n = hasHook ? linesOf(o.title, maxChars) : 0;
    const bigAt = o.cues.hook ?? o.cues.title;
    const settleAt = hasHook ? Math.max(o.cues.title, bigAt + 1.2) : (o.cues.logo ?? o.cues.title + 1.5);

    // Where the big text starts (centred) and settles; the title and logo under it.
    let startY, endY, ty, ly;
    const logoW = P ? 420 : 340;
    if (P) {
      startY = box.cy;
      const sizes = [headingH(bigN, bigSize) * settled, ...(hasHook ? [headingH(n, size)] : []), ...(o.logo !== false ? [logoW / 3.2] : [])];
      const blocks = stack(box, sizes, { gap: 80 });
      endY = blocks[0].cy;
      ty = hasHook ? firstBaseline(blocks[1].cy, n, size) : null;
      ly = blocks[blocks.length - 1].cy;
    } else {
      startY = 480;
      endY = hasHook ? 260 : 380;
      ty = hasHook ? 580 : null;
      ly = hasHook ? 830 : 720;
    }

    const bigPos = group(root, { transform: `translate(${box.cx}, ${startY})` });
    const bigG = group(bigPos);
    const bigHeading = title(group(bigG, { transform: `translate(0, ${firstBaseline(0, bigN, bigSize)})` }), big, {
      size: bigSize,
      maxChars: bigChars,
      color: hasHook ? theme.accent : theme.ink,
      underline: false,
    });
    popIn(tl, bigG, bigAt);
    tl.to(bigG, { y: endY - startY, scale: settled, duration: dur(0.7), ease: ease('inOut'), ...centre }, settleAt);

    let heading = null;
    let tg = null;
    if (hasHook) {
      tg = group(root, { transform: `translate(${box.cx}, ${ty})` });
      heading = headingAt(tg, o.title, { size, maxChars });
      headingIn(tl, heading, settleAt + dur(0.4));
    }
    const ruleY = hasHook ? ty + (n - 1) * size * LINE + size * 0.4 : -Infinity;
    const lg = logoAt(root, o, box.cx, ly, logoW, ruleY + 50);
    if (lg) popIn(tl, lg, hasHook ? Math.max(logoTime(o), settleAt + dur(0.8)) : settleAt + dur(0.4));
    return { hook: bigG, bigHeading, title: tg, heading, logo: lg };
  },

  /** A large brand panel grows from its corner with three dots, and the title is set in it; the logo below. */
  frame({ root, tl, frame }, o) {
    const P = frame.portrait;
    const box = frame.content;
    const size = P ? 96 : 100;
    const maxChars = P ? 12 : 18;
    const n = linesOf(o.title, maxChars);
    const subSize = 44;
    const w = P ? box.w : 1360;
    const h = headingH(n, size) + (o.sub ? subSize + 50 : 0) + (P ? 240 : 220);
    let cy, ly;
    const logoW = P ? 420 : 320;
    if (P) {
      const blocks = stack(box, [h, ...(o.logo !== false ? [logoW / 3.2] : [])], { gap: 90 });
      cy = blocks[0].cy;
      ly = blocks[blocks.length - 1].cy;
    } else {
      cy = 450;
      ly = Math.max(800, cy + h / 2 + 110);
    }

    const pos = group(root, { transform: `translate(${box.cx}, ${cy})` });
    const panel = group(pos);
    card(panel, { w, h, accent: theme.accent });
    gsap.set(panel, { scale: 0, opacity: 0, transformOrigin: '0% 0%' });
    tl.to(panel, { scale: 1, opacity: 1, duration: dur(0.7), ease: ease('out') }, o.cues.title);

    const dots = theme.series.slice(0, 3).map((c, i) => {
      const d = placed(pos, w / 2 - 60 - i * 46, -h / 2 + 54);
      node(d, { r: 13, color: c });
      return d;
    });
    popIn(tl, dots, o.cues.title + dur(0.5), { stagger: dur(0.08) });

    const ty = firstBaseline(o.sub ? -(subSize + 50) / 2 : 0, n, size);
    const tg = group(pos, { transform: `translate(0, ${ty})` });
    const heading = headingAt(tg, o.title, { size, maxChars });
    headingIn(tl, heading, o.cues.title + dur(0.45));
    let sub = null;
    if (o.sub) {
      sub = placed(pos, 0, ty + (n - 1) * size * LINE + size * 0.5 + 50 + subSize * 0.8);
      label(sub, o.sub, { size: subSize, color: theme.inkSoft });
      fadeIn(tl, sub, subTime(o), { y: 16 });
    }
    const lg = logoAt(root, o, box.cx, ly, logoW);
    if (lg) popIn(tl, lg, logoTime(o));
    return { panel, dots, title: tg, heading, sub, logo: lg };
  },

  /**
   * No title slate: the title is a small label in the top corner and the logo a small mark, and the scene's own
   * content carries the opening. For brands whose guidelines advise against animated title slates.
   */
  cold({ root, tl, frame }, o) {
    const P = frame.portrait;
    const box = frame.content;
    const size = P ? 44 : 40;
    const x0 = P ? box.x + 20 : 160;
    const y0 = P ? box.y + 60 : 140;
    const tg = placed(root, x0, y0);
    const lines = wrapLines(o.title, P ? 30 : 60);
    lines.forEach((ln, i) => label(tg, ln, { y: i * size * LINE, size, color: theme.ink, anchor: 'start', weight: 600 }));
    const below = (lines.length - 1) * size * LINE;
    const rg = group(tg, { transform: `translate(40, ${below + size * 0.75})` });
    const bar = rule(rg, { w: 80, h: 5 });
    fadeIn(tl, tg, o.cues.title, { x: -20 });
    ruleIn(tl, bar, o.cues.title + dur(0.3), { from: 'start' });
    let sub = null;
    if (o.sub) {
      sub = placed(root, x0, y0 + below + size * 0.75 + 70);
      label(sub, o.sub, { size: P ? 44 : 32, color: theme.inkSoft, anchor: 'start' });
      fadeIn(tl, sub, subTime(o), { x: -20 });
    }
    const lg = P ? logoAt(root, o, box.x + box.w - 130, box.y + box.h - 60, 240) : logoAt(root, o, 1824 - 64 - 120, 130, 240);
    if (lg) fadeIn(tl, lg, logoTime(o));
    return { title: tg, sub, logo: lg };
  },
};

/** The opening styles, in the order the docs and the preview list them. */
export const OPENERS = Object.keys(STYLES);

/**
 * Draw and animate an opening: see the top of this file. `style` is one of OPENERS; ?opener= or --opener overrides it
 * to compare openings. Returns { style, parts }.
 */
export function opener(root, ctx, style, opts = {}) {
  let use = style;
  if (state.opener) {
    if (STYLES[state.opener]) use = state.opener;
    else console.warn(`Unknown opener "${state.opener}" (?opener= or --opener): using "${style}". Openers: ${OPENERS.join(', ')}`);
  }
  if (!STYLES[use]) throw new Error(`Unknown opener "${use}". Openers: ${OPENERS.join(', ')}`);
  if (!opts.title) throw new Error('opener() needs { title }');
  if (typeof opts.cues?.title !== 'number') throw new Error("opener() needs { cues: { title: cue('…') } }");
  const parts = STYLES[use]({ ...ctx, root }, opts);
  return { style: use, parts };
}
