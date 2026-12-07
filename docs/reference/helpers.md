# Drawing helpers

Everything a scene draws with. Each draws into a `parent` group and returns what you animate. Origins are noted: place things with an outer `group(root, { transform: 'translate(x, y)' })`, and animate what the helper returns.

## Devices

From `src/lib/devices.js`. **Drawn by the active brand**, so they look right in each one: a demo card is rounded and flat, another brand's may be square or glowing. Prefer these to drawing your own panels and headings.

| Helper | Returns | Notes |
|---|---|---|
| `card(parent, { w, h, accent })` | `{ g, … }` | A panel, optionally with an accent edge. Origin at its centre |
| `rule(parent, { w })` | the element | An underline or divider. Draw it on with `scaleX` from 0 |
| `title(parent, str, { size, maxChars })` | `{ g, text, line }` | A heading with its rule. Origin at the baseline centre |
| `label(parent, str, { size })` | the element | A small label |
| `node(parent, { r, color })` | the element | A dot, for maps and timelines |
| `backdrop(parent, ctx)` | element or `null` | The brand's full-frame decoration, if it has one. Draw it first, and pass `ctx` so the brand can choose it by role and animate it |
| `terminal(parent, { title, lines })` | `{ …, reveal(tl, at) }` | A window whose lines type on from `at` |
| `nameCard(parent, { name, role })` | `{ g, panel }` | A lower-third name card. Origin at the panel's left edge, middle |
| `gradientDevice(parent, name, opts)` | element or `null` | A brand's own image-based graphic, where it has one |
| `person(parent, { color, scale })` | `{ g, frames }` | A standing person, about 300 tall, origin at the feet |
| `bust(parent, { color, scale })` | `g` | Head and shoulders, about 160 wide, origin at the bottom centre |
| `walk(tl, p, { at, dur, x0, y0, x1, y1 })` | | Walk a `person()` between two points, as the brand draws walking |
| `glows()` | `true` / `false` | Whether the brand uses glows: add a glow only where it does |

## Motion

From `src/lib/anim.js`. Each sets the starting state, then adds its tweens at time `t` (always `cue(…)`). Choose the entrance for what arrives: the same fade on everything is what makes videos look alike.

Durations, easings and slide distances come from the project's [motion feel](#motion-feel). A `dur` or `ease` you pass wins; `x` and `y` offsets are scaled by the feel.

| Helper | What it does |
|---|---|
| `fadeIn(tl, targets, t, { dur, x, y, stagger, ease, to })` | Fades in, sliding from offset `x`, `y`. Sets `x` and `y` on the targets |
| `fadeOut(tl, targets, t, { dur, to, stagger })` | Fades out (to `to`, default 0) |
| `popIn(tl, targets, t, { dur, stagger, from, ease })` | Scales up from `from` (default 0.5 in the steady feel) with a little overshoot |
| `flipIn(tl, targets, t, { dur, stagger })` | Flips in, like a card turning |
| `drawIn(tl, paths, t, { dur, stagger, ease })` | Draws a stroke prepared with `drawable()`, `tick()` or `strike()` |
| `arrowIn(tl, arrow, t, { dur })` | Draws an `arrow()`: the line, then the head |
| `headingIn(tl, heading, t, { y, align })` | A `title()` fades up, then its rule draws out (from the left with `align: 'start'`) |
| `ruleIn(tl, line, t, { from, dur })` | A rule or bar draws out from its centre, or its left end (`from: 'start'`) |
| `wipeIn(tl, target, t, { box, dir, dur, ease })` | An edge sweeps across `box` (`{ x, y, w, h }`, in the target's own coordinates) towards `dir` (`right`, `left`, `down`, `up`), revealing the target. For bars, bands and panels. Move the target's outer group, not the target |
| `maskRise(tl, target, t, { box, dur, ease })` | The target's contents rise into view from behind the bottom of `box`, as kinetic type reveals a line. Returns the inner group that moves |
| `splitText(text, 'words' \| 'chars')` | Splits a text from `text()`, `title()` or `label()` into one piece per word or character, in place, keeping its font and lines |
| `wordsIn(tl, words, t, { stagger, dur })` | Words from `splitText` fade in one after another: for a quote or a strong line |
| `typeOn(tl, chars, t, { dur, perChar })` | Characters from `splitText(…, 'chars')` appear one at a time: for code and commands |
| `countUp(tl, text, t, { from, to, dur, format })` | A number counts from `from` to `to`. Draw the text with the final value. It writes the number from the tween's own progress, so every seek shows the same number |
| `steps(tl, labels, times)` | Shows `labels[k]` from `times[k]`, like a counter ticking over |
| `repeatsFor(t0, t1, period)` | How many repeats of a looping tween fill `t0` to `t1` |

Anything else: write GSAP tweens yourself with `tl.to`, `tl.set`, or `tl.fromTo` with `immediateRender: false`, taking durations and easings from `dur()` and `ease()` below. See [Motion beyond the fades](../start/design#motion-beyond-the-fades).

## Motion feel

From `src/lib/feel.js`. One preset per project (`motion` in [`project.config.js`](./config)), tried live with the preview's Motion menu or `?motion=`, and with `--motion` for `frames` and `render`. It changes how things move, never when.

| Preset | Durations | Easing | Use for |
|---|---|---|---|
| `steady` (default) | as written | `power2.out`, a little overshoot on `popIn` | most videos |
| `calm` | about 1.4× | `sine`, no overshoot, small slides | serious or reflective subjects |
| `snappy` | about 0.7× | `expo.out`, crisp | busy, practical, upbeat |
| `playful` | about 1.1× | more overshoot, bigger slides | light-hearted, younger audiences |

| Helper | Returns |
|---|---|
| `dur(seconds)` | The duration in the active feel: use it in hand-written tweens |
| `ease(kind)` | The easing for `'out'` (arrivals), `'inOut'` (strokes and moves), `'pop'` or `'exit'` |
| `feel()` | The active preset |

## Openings

From `src/lib/openers.js`. A ready-made opening, drawn with the brand's devices and laid out from `ctx.frame`, so one call serves `build` and `buildPortrait`. Draw the backdrop first. The storyboard stage proposes two or three for the user to choose from; `?opener=` in the preview (its Opening menu) and `--opener` for `frames` and `render` try another in place of the one a scene asks for.

```js
opener(root, ctx, 'split', {
  title: project.title,
  sub: 'A two-minute guide',      // optional: one short line under the title (not in 'hook')
  hook: '1 in 4',                 // 'hook': shown first
  icon: 'school',                 // 'split': a Material icon for the topic (else the logo goes in the card)
  logo: true,                     // false: no logo
  cues: { hook: cue('hook'), title: cue('title'), sub: cue('sub'), logo: cue('logo') }, // only title is needed
});
```

| Style | What it does |
|---|---|
| `centred` | The heading centred, its rule drawing out, the logo below: the template's default look |
| `split` | A left-aligned heading beside a card holding the topic's icon; in portrait, the card above |
| `words` | Big left-aligned lines revealed word by word, a rule under them, a small logo in the corner |
| `wipe` | A band wipes across the frame, then the title rises out of it line by line |
| `hook` | A number, question or phrase, large, at `hook`; at `title` it shrinks up and the title arrives under it. Without a hook, the title is shown large and settles at `logo` |
| `frame` | A brand panel grows from its corner, with three dots in the series colours, and holds the title |
| `cold` | No title slate: a small title in the top corner and a small logo. The scene's own picture opens the video. For brands whose guidelines advise against title slates |

It returns `{ style, parts }`: the groups it drew, for a scene that adds to them.

## Shapes

From `src/lib/shapes.js`. Generic drawings, in `theme` colours by default.

| Helper | Notes |
|---|---|
| `arrow(parent, x1, y1, x2, y2, { color, width, headSize, curve })` | Returns `{ g, line, head }`; draw with `arrowIn` |
| `tick(parent, { size, color, width })`, `strike(parent, { w, color, width })` | Ready for `drawIn` |
| `drawable(path)` | Prepares any path for `drawIn` |
| `panel(parent, { w, h, fill, stroke, rx })`, `pill(parent, label, { size, … })` | Plain panel and label. Prefer `card` and `label` |
| `caption(parent, str, { size, maxChars, underline })` | Text with an underline that draws in |
| `bubble(parent, str, { size, thought })` | Speech or thought bubble, origin at the tail tip |
| `crowd(parent, { cols, rows, dx, dy, draw, seed })` | A grid of whatever `draw(cell, i)` draws. Returns `{ cells, items }`, `items` in a repeatable shuffle |
| `walkCycle(tl, p, { at, dur, x0, y0, x1, y1, stepped })` | The plain walk; prefer `walk` |
| `waveform`, `videoFrame`, `laptop`, `chartCard`, `slider`, `tank`, `drop` | Small props used by the demo scenes |
| `seeded(seed)` | Returns a function giving repeatable random numbers from 0 to 1. Use it in place of `Math.random()` |
| `textWidth(str, size)` | An estimate: 0.54 × size per character |
| `polylineLength(points)` | For stroke animations along a polyline |

## SVG

From `src/engine/svg.js`.

| Helper | Notes |
|---|---|
| `el(tag, attrs, parent)` | Any SVG element |
| `group(parent, attrs)` | A `<g>` |
| `text(parent, str, { x, y, size, maxChars, anchor, lineHeight, … })` | Text; `\n` breaks lines and `maxChars` wraps them |
| `wrapLines(str, maxChars)` | The lines `text()` would make, to centre or space wrapped text |
| `centre` | `{ transformOrigin: '50% 50%' }`, to scale or rotate about an element's centre |
| `W`, `H` | The frame size, read when drawing (not at the top of a module) |

## Logos, icons, layout

| Helper | From | Notes |
|---|---|---|
| `logo(parent, 'brand', { width })` | `src/lib/logos.js` | The active brand's logo, its dark version on light surfaces, or a dashed placeholder. Origin at its centre; its height is in `g.dataset.h` |
| `icon(parent, name, { size, color })` | `src/lib/icons.js` | A Material Symbol (`'school'`) or a brand's own icon (`'<set>:<name>'`). Origin at the centre. Add names with `npm run icon -- add <name>` |
| `stack(box, heights, { gap, grow, edge })` | `src/lib/stack.js` | Places blocks one below another down `box` (usually `ctx.frame.content`), sharing out the spare height. Returns `{ top, cy, bottom }` for each |
| `endCredits(parent, ctx, { x, y, bottom, size, chars, at })` | `src/lib/credits.js` | The [end credits](../guide/sharing#credits): the AI-use line, then the music credit, in small print centred on `x`. Give `bottom` (the last line's baseline, so the block grows upwards as it wraps) or `y` (the first line's). They fade in at `at`, by default 4 s before the scene ends. The closing scene calls it; if it doesn't, the stage draws the credits itself and warns |
| `placeholder({ notes, …timing })` | `src/lib/placeholder.js` | A whole scene that shows a note at each cue, for a rough preview |
