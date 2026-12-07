// npm run contrast                    every installed brand
// npm run contrast -- --brand demo    one brand (or several: --brand demo,paper)
//
// Checks each brand's colours against the contrast rules in STYLE.md, on the main surface and on every surface its
// background modes use (`backgrounds` in its theme.js), with the surface's overrides on top of the tokens, as the
// stage applies them (surfaceTokens in src/theme.js):
//   ink, inkSoft on bg and bgSoft                    4.5:1 (WCAG 2.2 AA for text)
//   inkFaint on bg                                   3:1   (outlines and incidental labels)
//   accent, alert, highlight, each series[i] on bg   3:1   (or they may only be decoration)
// A colour that isn't a plain #hex or rgb() value (a gradient, a CSS variable) is listed as not checked.
// Exits with code 1 if any pair fails.

import './brand-pack.mjs'; // first: writes src/brands/pack.generated.js, which the brand registry imports
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './manifest.mjs';

const { brands, unknownBrand } = await import(pathToFileURL(path.join(ROOT, 'src/brands/index.js')).href);

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

if (args.includes('--help')) {
  console.log('Usage: npm run contrast [-- --brand <name>[,<name>]]. See the top of tools/contrast.mjs.');
  process.exit(0);
}

const brandArg = opt('brand', 'all');
const brandList = brandArg === 'all' ? Object.keys(brands) : list(brandArg);
for (const b of brandList) if (!brands[b]) throw unknownBrand(b);

/** [r, g, b] in 0–255 from #rgb, #rrggbb or rgb(r, g, b), or null for anything else. */
function parse(c) {
  if (typeof c !== 'string') return null;
  const s = c.trim().toLowerCase();
  let m = s.match(/^#([0-9a-f]{3})$/);
  if (m) return [...m[1]].map((h) => parseInt(h + h, 16));
  m = s.match(/^#([0-9a-f]{6})$/);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  m = s.match(/^rgb\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*\)$/);
  if (m) return m.slice(1, 4).map(Number);
  return null;
}

/** WCAG 2.x relative luminance. */
function luminance([r, g, b]) {
  const lin = (v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** The contrast ratio of two colours, or null when either isn't a plain colour. */
function ratio(a, b) {
  const pa = parse(a);
  const pb = parse(b);
  if (!pa || !pb) return null;
  const [hi, lo] = [luminance(pa), luminance(pb)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The pairs to check on one surface's tokens: [label, foreground, background, minimum]. */
function pairs(t) {
  const out = [];
  for (const fg of ['ink', 'inkSoft']) for (const bg of ['bg', 'bgSoft']) out.push([`${fg} on ${bg}`, t[fg], t[bg], 4.5]);
  out.push(['inkFaint on bg', t.inkFaint, t.bg, 3]);
  for (const fg of ['accent', 'alert', 'highlight']) out.push([`${fg} on bg`, t[fg], t.bg, 3]);
  (t.series ?? []).forEach((c, i) => out.push([`series[${i}] on bg`, c, t.bg, 3]));
  return out;
}

let failures = 0;
for (const name of brandList) {
  const brand = brands[name];
  const used = new Set(['main']);
  for (const mode of Object.values(brand.backgrounds ?? {})) for (const s of Object.values(mode)) used.add(s);
  console.log(`\n${brand.label ?? name} (${name})`);
  for (const surface of used) {
    if (surface !== 'main' && !brand.surfaces?.[surface]) {
      console.log(`  ${surface}: listed in backgrounds, but the brand has no such surface`);
      failures++;
      continue;
    }
    const t = { ...brand.tokens, ...(surface === 'main' ? {} : brand.surfaces[surface]) };
    const rows = pairs(t).map(([label, fg, bg, min]) => {
      const r = ratio(fg, bg);
      if (r !== null && r < min) failures++;
      const verdict = r === null ? 'not checked' : r >= min ? 'ok' : `FAIL (needs ${min}:1)`;
      return `    ${label.padEnd(18)} ${r === null ? '   -  ' : `${r.toFixed(2).padStart(5)}:1`}  ${verdict}`;
    });
    const bad = rows.filter((r) => r.includes('FAIL')).length;
    console.log(`  ${surface}${t.light ? ' (light)' : ''}: ${bad ? `${bad} failing` : 'all pass'}`);
    for (const r of rows) console.log(r);
  }
}

console.log(failures ? `\n${failures} pair(s) below the STYLE.md minimums.` : '\nEvery checked pair meets the STYLE.md minimums.');
process.exit(failures ? 1 : 0);
