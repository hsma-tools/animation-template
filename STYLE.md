# Style

Brands are chosen per project in `project.config.js` (`brand`), and the preview has a Brand dropdown (key **B**). `npm run render -- --brand <name>` renders another one. The template has two open brands built in, `demo` (Slate) and `paper` (Paper). Other brands come from the brand pack in `brands/` (see docs/guide/brands.md, "The brand pack"); when it is installed, its own rules are in `brands/STYLE.md`.

A brand's values live in its `theme.js` (`src/brands/demo/theme.js`, `src/brands/paper/theme.js`, or `brands/<name>/theme.js`). Scenes only ever use the token names.

## Background colours

Each scene asks for a background role by its content: `main`, `section` (a change of topic), `emphasis` (a key number, quote or call to action) or `calm` (a list, dense text, a summary). The project's mode (`single`, `dark` or `mixed`, set in `project.config.js`) turns the role into one of the brand's surfaces. In `single` mode every role is the main colour. Every surface keeps text at WCAG AA or better, and keeps the accent and chart colours at 3:1 or more against the background.

| Brand | Role | `dark` mode | `mixed` mode |
|---|---|---|---|
| Demo: Slate | main | Slate | Slate |
| | section | Deep blue | Deep blue |
| | emphasis | Plum | Plum |
| | calm | Slate | **Paper** (light) |
| Demo: Paper | main | Ink | **Paper** (light) |
| | section | Deep teal | Deep teal |
| | emphasis | Rust | Ink |
| | calm | Ink | **Sand** (light) |

Paper's main surface is light, so `single` mode is light throughout, and `dark` mode moves every role, `main` included, onto a dark surface.

## Every brand

- **Text** in `ink` and `inkSoft` meets WCAG 2.2 AA (4.5:1) on every surface it is used on. `inkFaint` is for outlines and incidental labels, at 3:1 or more. Accent and chart colours are at least 3:1 against the background, or are decoration only.
- **Light surfaces** (`light: true`) take dark text, and their own accent and series where the dark ones fail; logos and brand icons switch to their dark versions, or show a labelled placeholder.
- **Glows** only where the brand has them (`glows()`).
- **Full-frame devices** (backdrops, transitions) read the frame size from `W` and `H` when they draw, never 1920 and 1080, so they fill a vertical frame too.

## Variety: the opening and the motion

So that videos made from this template don't all start and move alike, two things are chosen for each video, by the
user, at the storyboard stage:

- **The opening** (`src/lib/openers.js`): `centred` (the template's default look), `split` (heading beside a topic
  icon), `words` (big lines revealed word by word), `wipe` (a band sweeps across, the title rises out of it), `hook`
  (a number, question or phrase first, then the title), `frame` (a brand panel grows and holds the title) or `cold`
  (no title slate: a small title in the corner, and the scene's own picture opens the video). Prefer an opening led
  by the content.
- **The motion feel** (`motion` in `project.config.js`, `src/lib/feel.js`): `steady`, `calm`, `snappy` or `playful`.
  It changes how fast things arrive, their easing and how far they travel, never the timing.

Within a video, each element's entrance suits what it is (a quote's words in turn, code typed, a number counting
up), not one fade for everything. Background roles are still chosen from the content, never for variety.

## Vertical version (when `formats` includes `'portrait'`)

The 9:16 frame is 1080×1920. The apps lay their own text and buttons over its edges, so in the default `social`
layout (`portraitLayout` in `project.config.js`):

- **Safe area:** x 90–990, y 250–1470. Nothing that matters goes outside it. Backdrops and other decoration may run to the edges.
- **Content area** (`ctx.frame.content`): x 90–990, y 250–1290. A scene's pictures and text go here.
- **Caption band:** y 1300–1470, below the content area. Captions are drawn into the picture there by default, so keep it clear.

The `centred` layout, for vertical video watched with nothing laid over it, uses the whole height with even margins:
safe area y 190–1740, content area y 190–1550, caption band y 1570–1740. So a `buildPortrait` lays its blocks down the
height of `ctx.frame.content` with `stack()` (`src/lib/stack.js`), which spreads them out in the taller box, rather
than at fixed distances from its top. Element sizes stay the same; the space between them grows.
- **Text:** 44 px or more; headings 80 px or more. Wrap headings to about 14–18 characters and body lines to about 26.
- **One idea at a time.** Stack vertically, and where a landscape scene shows three things side by side, show them as rows, or one after another at their cues.
- **The same cues and timing** as the landscape build, so both versions follow the same narration.

## Demo: Slate (`demo`)

A built-in brand, so the open template runs without the brand pack. It belongs to no organisation.

- **Surface:** Slate `#1f2933`, white text, Amber `#f6b73c` as the accent. Cards on a lifted slate, wells on a deepened one.
- **Series:** sky, amber, mint and pink on dark surfaces; deep blue, teal, berry and violet on Paper.
- **Paper** (the light surface): slate text, and the amber darkened to `#a15c07` (4.6:1) so it still reads.
- **Fonts:** Lexend for everything, Bebas Neue as the display face (both SIL OFL, in `assets/fonts`). Sentence-case headings.
- **Devices:** flat, rounded cards and rules, plain dots, no glow, no backdrop. No logo file, so `logo(parent, 'brand')` draws a dashed placeholder.

## Demo: Paper (`paper`)

The second built-in brand: light-led, to show a brand whose main surface is light. It belongs to no organisation.

- **Surface:** warm Paper `#f5f1e8`, Charcoal `#222a33` text, Terracotta `#b93c0b` as the accent (5.0:1 on paper). Cards are white with a faint outline.
- **Series:** teal, terracotta, olive and violet on light surfaces; lifted cyan, orange, lime and lilac (or their paler versions) on the dark ones.
- **Dark surfaces** (Ink, Deep teal, Rust): white text, with the accent lifted to orange or pale yellow so it still reads. **Sand** is a second light surface, for `calm` scenes in `mixed` mode.
- **Fonts:** Outfit for body text and labels, Bebas Neue for headings, uppercase and tracked (both SIL OFL, in `assets/fonts`).
- **Devices:** square corners (4 px), cards with a full-width accent band, a short square rule under headings, a faint dot grid as the backdrop, crisp-cornered people, a terminal with a solid title bar. No glow.
- **Logo:** a made-up SVG wordmark (`src/brands/paper/assets/`), dark on light surfaces and white on dark ones. It is free to use with the template.
