# Make it look like yours

This guide is for you if you design how things look and move: brand, illustration, typography, motion. It shows what the canvas is, how far it goes, and how to make a brand of your own, bring in artwork and write motion that goes beyond the built-in fades.

You can do all of it through Claude, describing what you want and reviewing stills. Or do it by hand, which needs some comfort editing JavaScript. To run the project, use a Codespace ([Make a video with Claude](./with-claude#_1-open-your-own-copy)) or your own computer ([Set up](./on-your-computer#install)).

## Canvas and limits

| | |
|---|---|
| Frame | SVG, 1920×1080 (16:9). A [vertical version](../guide/vertical), 1080×1920, is optional |
| Motion | [GSAP](https://gsap.com/docs/v3/) tweens on one timeline that can jump to any time |
| Timing | Every animation starts at a **cue**, a word in the narration, plus an offset you choose. Never at a fixed second |
| Video | MP4 (H.264 and AAC), 30 fps unless you choose otherwise, plus `.srt` subtitles |
| Other outputs | PNG stills of any scene, and the sound alone as WAV |
| Look | A **brand**: colours, fonts, logo, and how cards, headings, people and backdrops are drawn |
| Scene changes | Scenes fade into each other. A brand can draw its own transition on the background behind them |

**Not built in:**
- square, 4K or other frame sizes;
- transparent video, or GIF export;
- video clips, Lottie files, canvas or WebGL inside a scene;
- wipes or pushes of a scene's content (only its background).

Adding any of these means changing the engine or the render tool. Anything animated must still draw the same frame for the same time, because the render jumps straight to each frame rather than playing through.

**Why the restrictions.** Recording again moves every cue, so nothing can be timed by hand. The render screenshots each frame after jumping to its time, so motion must be computable at any moment. And one scene must work in every brand, so it can't hard-code colours. [Why the rules](../explain/rules) explains each.

## See what's there

Open the preview and press:

- **B** to step through the brands;
- **G** to step through the background modes;
- **F** to swap to the vertical version, and **S** to see its safe area.

The demo animation shows most of what scenes can do: people, a crowd, a walk along a path, a video call, a quote with a name card, and a list. The scene files in [src/scenes/](https://github.com/hsma-tools/animation-template/tree/main/src/scenes) are the worked examples.

To look closely at one scene in every brand and background, render stills (in a terminal):

```sh
npm run frames -- --scene 5
```

Open the contact sheets in `out/frames/s05/`. This is the quickest way to judge a design change.

## Make a brand

A brand is a folder with three files:

| File | Holds |
|---|---|
| `theme.js` | Colours, fonts and other values (**tokens**), and the other background **surfaces** |
| `devices.js` | How cards, rules, headings, labels, people, terminals, name cards and backdrops are drawn |
| `index.js` | Its name, font files, logos and any icon set |

Scenes only ever ask for things by name: "a card", "the accent colour". So a new brand restyles every scene without touching them.

::: tip Ask Claude · /make-brand
Type `/make-brand` and give it your logo files, colours (with their names and where each is used), fonts and any brand guidelines. It asks whether the brand goes in your [brand pack](../guide/brands#the-brand-pack) or in this project, checks the font licences and the contrast, and shows you stills in every background mode, and in the vertical version if you have one. The steps below are what it does, for doing it yourself or checking its work.
:::

**By hand:**

1. **Copy** `src/brands/demo/` to `src/brands/<name>/`. It is fully commented. [src/brands/paper/](https://github.com/hsma-tools/animation-template/tree/main/src/brands/paper) is the second example, with a light main surface and a logo file.
2. **`index.js`:**
   - Set `name` and `label`.
   - Put your font files in `assets/fonts/<Family>/` with their licence, and list them in `fontFaces` and `fontsToLoad`.
   - Set `captionFont` too: it is used for the web page and burned-in captions, and needs TTF files.
   - For a logo, add a `logos.js` like paper's: a version for dark surfaces (`brand`) and one for light (`onLight`), each with its pixel size and crop box.
3. **`theme.js`:**
   - Change `palette` and `tokens`: surfaces (`bg`, `bgSoft`, `bgDeep`), text (`ink`, `inkSoft`, `inkFaint`), `accent`, the four `series` colours, fonts, `radius`, heading case.
   - Change **`surfaces` and `backgrounds`** too, or they keep the demo's blue, plum and paper.
   - Keep every token name. The [brand API](../reference/brand-api#tokens) lists them.
4. **Contrast.** Text in `ink` and `inkSoft` must reach 4.5:1 on every surface it's used on, and accents and chart colours 3:1. The rules are in [STYLE.md](https://github.com/hsma-tools/animation-template/blob/main/STYLE.md). `npm run contrast -- --brand <name>` checks every surface the brand uses, and fails until they're met.
5. **`devices.js`:**
   - Restyle cards, headings and the rest: corners, outlines, accent edges, glows, how people are drawn.
   - Optionally draw a `backdrop` behind every scene, a scene `transition`, and a `subtitle` style for captions in the picture.
   - Anything that fills the frame reads its size from `W` and `H`, so it fits the vertical version too.
   - Signatures are in the [brand API](../reference/brand-api#devices).
6. **Register** it in `src/brands/index.js` (import it and add it to `brands`) and set `brand` in `project.config.js`.
7. **Check it** in every background mode, and in vertical if you use it:

   ```sh
   npm run frames -- --scene all --brand <name> --bg single,dark,mixed
   npm run frames -- --scene all --brand <name> --format portrait
   ```

::: warning Fonts
- **Width is estimated.** Layout uses about 0.54 × the font size for each character, and scenes may be drawn before fonts finish loading. So check very wide or narrow typefaces in the stills, and don't size things by measuring text.
- **Licence.** The font's licence must allow embedding in video and, for the web page, shipping the file. SIL OFL fonts do.
:::

For brands shared between projects, or that can't be published, see [the brand pack](../guide/brands#the-brand-pack).

## Bring in your artwork

Place an SVG or PNG whole, or put an SVG's contents into a scene so its parts can move. [Your own artwork](../guide/artwork) has both, with the rules that keep it working in every brand.

## Motion beyond the fades

::: tip Ask Claude · /build-scenes
Describe the motion: "slide the cards in from the left, one after another", "have the arrow draw itself to the target". `/build-scenes` writes the tweens under the rules below, and `/check-scene` checks the stills.
:::

The motion helpers cover most needs: see [helpers](../reference/helpers#motion). Choose each entrance for what arrives: `wordsIn` for a quote, `typeOn` for code, `countUp` for a number, `maskRise` for a heading, `wipeIn` for a bar, `drawIn` for a stroke, and `fadeIn` and `popIn` for the rest. For anything else, write GSAP tweens yourself:

```js
// Inside build(ctx), with gsap, el (src/engine/svg.js) and theme imported as in the scene examples.
// Draw everything up front, set its starting state, then add tweens at cue times.
const dot = el('circle', { r: 20, fill: theme.accent }, root);
gsap.set(dot, { x: 200, y: 540 });
tl.to(dot, { x: 1720, duration: 2, ease: 'power1.inOut' }, cue('travel'));
tl.to(dot, { scale: 3, duration: dur(0.4), ease: ease('pop'), transformOrigin: '50% 50%' }, cue('arrive'));
```

`dur()` and `ease()` (from `src/lib/feel.js`) follow the project's motion feel, so a hand-written tween moves like the helpers do. Use plain numbers where the length is part of the meaning, like the two-second journey above.

What works:

- Any `tl.to`, `tl.set`, and `tl.fromTo` with `immediateRender: false`, at `cue('name', offset)`. Easing, staggers and repeats (`repeatsFor()` works out how many fit) all work.
- Organic variety with `seeded(n)` from `shapes.js`: random-looking, but the same every time.
- Strokes that draw on: `drawable(path)`, then `drawIn`.
- Walking people: `person()` and `walk()`, drawn the brand's way.

What doesn't:

- `Math.random()`, `tl.call`, timers, `requestAnimationFrame`, and CSS animations. They don't give the same frame for the same time, so the render and the preview would disagree.
- Animating a property on the same element that a `translate` positions. Position an outer group and animate an inner one.

## Openings and motion feel

So that every video made from the template doesn't open and move alike, each video chooses two things, usually at the storyboard stage, where Claude proposes two or three openings that suit the brief and the first line of the script:

- **The opening**, from `src/lib/openers.js`: `centred` (the template's default), `split`, `words`, `wipe`, `hook`, `frame` or `cold`. Each is one call, drawn in the brand's own devices and laid out for both formats. See [Openings](../reference/helpers#openings).
- **The motion feel**: `motion` in `project.config.js`, one of `steady`, `calm`, `snappy` and `playful`. It changes how things move, never when. See [Motion feel](../reference/helpers#motion-feel).

To compare, pick from the preview's **Opening** and **Motion** menus (or add `?opener=split` or `?motion=calm` to its address), take stills with `npm run frames -- --scene 1 --opener words`, or render the opening with `npm run render -- --scene 1 --motion calm`. The Opening menu only tries a style: the scene keeps the one it asks for until you change it, or ask Claude to.

## Where next

- [Brand API](../reference/brand-api): every token and device signature.
- [Vertical version](../guide/vertical): a second layout for each scene, and its safe areas.
- [Background colours](../guide/backgrounds): how scenes choose a surface.
- [Scenes reference](../reference/scenes) and [drawing helpers](../reference/helpers).
