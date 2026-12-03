# Scenes

A scene is an entry in `src/script/narration.js` and a module in `src/scenes/`, registered under the same id in `src/scenes/index.js`. [Write your first scene](../start/on-your-computer#write-your-first-scene) walks through one.

::: tip Ask Claude · /build-scenes
Usually you describe a scene and `/build-scenes` writes it, under the rules on this page. `/storyboard` makes placeholder scenes first. This page is for writing scenes yourself and reviewing Claude's.
:::

## In the script

```js
{
  id: 's02',                 // permanent: never rename once recorded
  title: 'How it works',     // shown in the preview's scene menu and the web page's transcript
  clips: [
    { id: 's02-c1', text: '[[write]]Write the script, and [[mark]]mark where the pictures should appear.' },
  ],
},
```

- **Order:** scenes and clips play in array order.
- **Clips:** one clip is one recording, usually 1 to 3 sentences.
- **Cues:** `[[name]]` fires on the word after it. Cue names are unique across the whole script.
- **Emphasis:** `*word*` shows in italics on the teleprompter.

## The module

```js
export default {
  background: 'main',
  holds: { why: 2.0 },
  lead: 0.5,
  tail: 1.0,
  build(ctx) { /* the 16:9 layout */ },
  buildPortrait(ctx) { /* the vertical layout, if the project has one */ },
};
```

| Key | Default | What it does |
|---|---|---|
| `background` | `'main'` | The [background role](../guide/backgrounds#roles-not-colours): `main`, `section`, `emphasis` or `calm` |
| `holds` | none | `{ cueName: s }` or `{ clipId: s }`: [make the narration wait](../guide/timing#holds) after a cue or clip |
| `lead` | 0.5 | Seconds from the scene's start to its first clip |
| `tail` | 1.0 | Seconds from its last clip to its end |
| `minDuration` | none | The scene lasts at least this many seconds |
| `fadeIn`, `fadeOut` | 0.5 | Seconds to fade the scene in and out |
| `build(ctx)` | | Draws the scene in 16:9 |
| `buildPortrait(ctx)` | | Draws it in 9:16. Without it, the [vertical version](../guide/vertical) shows the 16:9 picture letterboxed |

To sketch a scene first, export a placeholder, with one note per cue:

```js
import { placeholder } from '../lib/placeholder.js';
export default placeholder({ notes: { write: 'Lines of script appear', mark: 'A marker drops in' }, holds: { mark: 1 } });
```

## ctx

What `build(ctx)` gets:

| Field | What it is |
|---|---|
| `root` | The SVG group to draw into. Coordinates are in the frame: 1920×1080, or 1080×1920 in portrait |
| `tl` | The one GSAP timeline, in absolute seconds. Add tweens with `tl.to`, `tl.set`, `tl.fromTo` |
| `cue(name, offset = 0)` | The time of a cue, plus an offset in seconds. An unknown name gives a warning on the preview and the scene's start |
| `clip(id)` | A clip's timing: `{ start, end, duration, words, wordTime(i), cueTimes, status, … }` |
| `start`, `end` | The scene's own start and end, in seconds |
| `scene` | `{ id, title, index, start, end, … }` |
| `layout` | The whole animation's timing: every scene, clip and cue |
| `role` | This scene's background role |
| `surface` | `{ name, light }`: the surface it landed on. `light` means dark text |
| `frame` | The active format: `{ name, w, h, cx, cy, portrait, safe, content }`. See [Formats](./formats) |
| `music` | `{ file, credit }`, or `null` with no music |
| `credits` | `{ ai, music, drawn }`: the [end credits](../guide/sharing#credits). The closing scene draws them with `endCredits(root, ctx, …)` from `src/lib/credits.js` |

## Rules for scenes

| Rule | Why, and what to do instead |
|---|---|
| Time everything from `cue('name', offset)`, never fixed seconds | A new recording moves every time. For a new timing point, add a `[[marker]]` |
| Draw everything up front in `build()`, and set starting states with `gsap.set` | The whole animation is built once, then the timeline is moved to any time |
| Only tweens that can be jumped to: `tl.to`, `tl.set`, and `tl.fromTo` with `immediateRender: false`. No `tl.call`, timers, `requestAnimationFrame` or CSS animation | A render jumps to each frame, so nothing may depend on having played up to it |
| No `Math.random()` | Frames must come out the same every time. Use `seeded()` from `src/lib/shapes.js` |
| Colours and fonts only from `theme` (`theme.ink`, `theme.accent`, `theme.series[i]`…), never a hex value or font name | The scene must work in every brand, and on light and dark surfaces |
| Read `theme` and call helpers inside `build()`, never at the top of the module | The brand can change while the preview is open, and the scene is rebuilt |
| Draw cards, headings, rules, people and so on with the [devices](./helpers#devices) | Each brand draws them its own way |
| Write image paths out in full: `new URL('../../assets/x.png', import.meta.url).href` | A path built from a variable can't be found when the page is built, and the picture silently breaks |
| Animate an inner group; position with an outer one | `fadeIn`, `popIn` and other tweens set `x`, `y` and `scale`, which replace a `transform` on the same element |
| Scenes must load in plain Node: no `.svg?raw` or other Vite-only imports | `npm run status` and the tools import every scene |

[Why the rules](../explain/rules) explains the thinking behind them.

## Checking a scene

::: tip Ask Claude · /check-scene
"Check scene 4." `/check-scene` takes the stills, looks at every brand and background mode (and the vertical version), and checks the file against the rules.
:::

- `npm run status` checks the script and timing, but doesn't run `build()`.
- A scene that throws shows "Scene sNN error" in the picture and a warning on the preview's bottom line.
- `npm run frames -- --scene N` takes stills in every brand and two background modes. Look at every contact sheet, especially after the cues where logos and images appear.
