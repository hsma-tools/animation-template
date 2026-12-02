# Why the rules

The rules for scenes and brands can look fussy. Each one protects one of four things.

## 1. Your recordings

Recording is the slow, human part, so the template never makes you redo it needlessly.

- **Nothing is timed in seconds.** Every animation is placed at a cue, so a new take moves the pictures with it.
- **Clip ids never change.** They're the folder names of your takes.
- **Moving a cue, or changing punctuation, doesn't make a take stale.** Only changing spoken words does. Holds make the narration wait for a picture, rather than cutting either.
- **Nothing edits `audio/`** except recording and word timing. Voice polish works on copies.

## 2. The preview matches the video

The render doesn't play the animation: it jumps to each frame's time and takes a screenshot. So any moment must be drawable on its own, without having played up to it.

- **Only seekable tweens:** `tl.to`, `tl.set`, and `tl.fromTo` with `immediateRender: false`. A `tl.call` runs a function as the playhead passes, which a jump skips.
- **No `Math.random()`:** it gives a different picture each time the stage is built. `seeded()` gives the same "random" numbers every time.
- **No timers, `requestAnimationFrame` or CSS animation:** they run on the clock, not the timeline.
- **Draw everything up front:** the stage is built once, then moved through time.

## 3. Every scene works in every brand

One animation can be rendered in any brand, and a brand pack can be updated under a finished project.

- **Colours and fonts come from `theme`,** never a hex value or font name. A scene asks for "the accent", and the brand decides what that is, on this surface.
- **Read `theme` inside `build()`.** The live theme is swapped when the brand or surface changes, so a value read at the top of a file goes stale.
- **Devices for cards, headings, people and so on,** so each brand draws them its own way: rounded or square, flat or glowing, smooth or pixel-art.
- **Background roles, not colours.** A scene says what it is (a section break, a key number) and the brand and mode choose the colour, keeping contrast safe on light and dark.
- **Brands import only through `src/brand-api.js`,** so the engine can change inside without breaking a brand pack.

## 4. It runs everywhere it needs to

The same scene files are loaded by the browser (the preview), by Vite (building pages), and by plain Node (`status`, `render`, `frames`).

- **Asset paths written out in full** (`new URL('…', import.meta.url)`), because Vite only finds paths it can read without running the code.
- **No Vite-only imports** in scenes (such as `?raw`), because Node can't load them.
- **The template runs without the brand pack,** so nothing outside one place names a pack brand.
