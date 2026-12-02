# Brand API

A brand is an object `{ name, label, tokens, surfaces, backgrounds, devices, fontFaces, fontsToLoad, captionFont, logos, iconSet? }`. [src/brands/demo/](https://github.com/hsma-tools/animation-template/tree/main/src/brands/demo) is a complete, commented one, and [Make a brand](../start/design#make-a-brand) walks through making yours.

Brand code imports from the template only through `src/brand-api.js`:

| Import | What it is |
|---|---|
| `gsap` | GSAP |
| `el`, `group`, `text` | SVG helpers |
| `W`, `H`, `frame()` | The active frame's size, and its whole format (`{ name, w, h, safe, content, captions }`). Read them when drawing |
| `theme`, `brand` | The live tokens (the surface being drawn on) and the active brand |
| `glowFilter`, `textWidth`, `person`, `bust`, `bustSquare`, `walkCycle` | Plain drawings to build devices from |
| `BRAND_API_VERSION` | Currently `1`. A brand pack states the version it was written for |

## Tokens

Every brand has the same keys in `tokens` (its `theme.js`). Scenes read them as `theme.<key>`.

| Token | Use |
|---|---|
| `bg`, `bgSoft`, `bgDeep` | The background, cards and panels, and wells and screens |
| `ink`, `inkSoft`, `inkFaint` | Text, secondary text, and outlines and incidental labels |
| `accent`, `accentSoft` | The brand's accent, and a softer version |
| `alert`, `highlight` | A warning colour, and a highlight |
| `series` | Four categorical colours, in order, for charts and groups |
| `note`, `noteInk` | A paper note and its text |
| `glow` | `{ on, colour, blur }`: whether and how the brand glows |
| `radius` | Corner radius |
| `font`, `fontHeading`, `fontLabel`, `fontDisplay`, `fontDisplayGrooved` | Font stacks |
| `headingCase`, `headingTracking` | `'none'` or `'upper'`, and letter spacing |
| `light` | `true` on a light surface: dark text, and logos and icons switch to their dark versions |
| `palette` | The brand's named colours. For the brand's own files only: scenes never use them |

**Contrast:** text in `ink` and `inkSoft` must reach 4.5:1 on every surface it's used on; `inkFaint`, accents and series colours 3:1. See [STYLE.md](https://github.com/hsma-tools/animation-template/blob/main/STYLE.md).

## Surfaces and backgrounds

```js
export const surfaces = {
  deepBlue: { bg: '#16324f', bgSoft: '#21405f', bgDeep: '#0e2236', inkFaint: '#7f97ad' },
  paper: { light: true, bg: '#f4f1ea', ink: '#1f2933', accent: '#a15c07', /* … */ },
};
export const backgrounds = {
  dark: { main: 'main', section: 'deepBlue', emphasis: 'plum', calm: 'main' },
  mixed: { main: 'main', section: 'deepBlue', emphasis: 'plum', calm: 'paper' },
};
```

A **surface** overrides some tokens; `main` is the tokens themselves. `backgrounds` says which surface each [role](../guide/backgrounds#roles-not-colours) becomes in each mode (in `single` mode every role is `main`). A light surface sets `light: true` and its own dark `ink`, and its own accent and series where the dark ones fail.

## Devices

`devices.js` exports an object with these functions. `src/brands/demo/devices.js` is the plain version to start from.

| Device | Draws |
|---|---|
| `defs(svg)` | Filters and gradients, once per stage. Must provide `#glow` and `#glow-soft` |
| `card(parent, { w, h, accent })` | A panel, origin at its centre. Returns `{ g, … }` |
| `rule(parent, { w, color, h })` | An underline or divider, origin at its centre |
| `title(parent, str, { size, color, underline, maxChars })` | A heading and its rule. Returns `{ g, text, line }` |
| `label(parent, str, { size })` | A small label |
| `node(parent, { r, color })` | A dot |
| `backdrop(parent, ctx)` | Full-frame decoration, or `null`. Size it from `W` and `H`. May use `ctx.role`, and animate over `ctx.start` to `ctx.end` on `ctx.tl` |
| `terminal(parent, { title, lines })` | A window, with `.reveal(tl, at)` |
| `nameCard(parent, { name, role })` | A lower-third. Origin at the left edge, middle. Returns `{ g, panel }` |
| `gradientDevice(parent, name, opts)` | An image-based graphic, or `null` |
| `person(parent, { color, scale })` | About 300 tall, origin at the feet. Returns `{ g, frames }` |
| `bust(parent, { color, scale })` | About 160 wide, origin at the bottom centre |
| `walk(tl, p, { at, dur, x0, y0, x1, y1 })` | Moves a `person()`, seekably |
| `transition(layer, tl, { at, change, role, from, to })` | *Optional.* The brand's own scene change, drawn on the background layer at each boundary `at`. `change` says whether the colour changes; `from` and `to` are the two surfaces' tokens. Return `null` for the default diagonal sweep |
| `subtitle(parent, lines, { size, maxWidth })` | *Optional.* One block of captions drawn into the picture, centred on the origin. Return `null` for the default plate |

Everything a device draws must be seekable, like scenes: only `tl.to`, `tl.set` and `tl.fromTo` with `immediateRender: false`, and no `Math.random()`.

## Fonts and logos

In `index.js`:

```js
fontFaces: [{ family: 'Lexend', url: new URL('../../../assets/fonts/Lexend/lexend-v19-latin-regular.woff2', import.meta.url).href, weight: '400' }],
fontsToLoad: ["40px 'Lexend'"],          // what a render waits for before the first frame
captionFont: {                           // npm run site: the page and burned-in captions
  family: 'Lexend', dir: 'assets/fonts/Lexend',
  files: ['lexend-v19-latin-regular.ttf', 'OFL.txt'],
  faces: [{ file: 'lexend-v19-latin-regular.ttf', style: 'normal', weight: '400' }],
},
logos: {
  brand: 'myLogoLight', onLight: 'myLogoDark',   // names in files; null shows a placeholder
  files: { myLogoLight: { url: new URL('./assets/logo-light.svg', import.meta.url).href, size: [560, 160], crop: [8, 4, 512, 156] } },
},
```

- **Paths:** write them out in full with `new URL(…, import.meta.url)`, never built from a variable.
- **Logo sizes:** `size` is the image's size in pixels, and `crop` is the box `[x0, y0, x1, y1]` around its visible part, so padding in the file doesn't affect layout.
- **Icon sets:** a brand may add its own icon set (`iconSet`): see the comments in `src/brands/demo/index.js` and `src/lib/icons.js`.
