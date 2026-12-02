---
name: add-format
description: Add a second format to an animation whose scenes already exist - a vertical 9:16 (portrait) version of a 16:9 one, or a 16:9 (landscape) version of a vertical one - from the same recordings. Turns the format on, plans the new layout of every scene and stops for review, then writes each scene's second build from its first without changing how the existing format looks, checks both, and stops again. Use when asked for a vertical, portrait, 9:16, social-media, TikTok, Reels or Shorts version of an existing animation, a horizontal, landscape, 16:9, YouTube or slides version of a vertical one, or to adapt, reformat or "make a portrait layout of" existing scenes.
argument-hint: "[portrait|landscape] [scene numbers, default every scene without one]"
---

# Add a format

Turns an existing animation into two versions that share one set of recordings. Each scene module has one build
function per format: `build(ctx)` draws it in landscape (16:9, 1920×1080), `buildPortrait(ctx)` in portrait (9:16,
1080×1920). A scene that lacks the active format's build is shown as its other picture scaled down (letterboxed in
portrait, pillarboxed in landscape): that is the stand-in this skill replaces.

For a new animation that hasn't been built yet, don't use this skill: the storyboard skill asks about formats, and
build-scenes writes both builds from the start.

## Ground rules
- **The format changes only the picture.** Never change the spoken words, `holds`, `lead`, `tail`, `minDuration`,
  or anything in `audio/`. Both builds use the same cues. If a new layout truly needs another timing point, adding
  a `[[marker]]` to `narration.js` is allowed (it never makes a take stale); prefer the existing cues.
- **The existing format must not change.** Refactoring a scene so both builds can share code must leave the
  existing build's output pixel-identical. Step 4 proves it.
- Every rule in CLAUDE.md ("When asked to change the animation", "Brand rules") still applies to the new build:
  colours and fonts from `theme`, seekable tweens only, `theme` read inside functions, devices from
  `src/lib/devices.js`.

## 1. Set up
1. **Which way.** Read `formats` in `project.config.js`. The new format is the one asked for; if the request is
   unclear, it is the one missing. Say which direction you are going.
2. **Read** `src/formats.js` (the frame, `safe` and `content` boxes of each format), STYLE.md ("Vertical
   version"), item 6 of "When asked to change the animation" in CLAUDE.md, every scene in `src/scenes/` that
   `narration.js` uses, and the `On screen:` lines in TRANSCRIPT.md.
3. **Turn it on.** Add the new format to `formats`, after the existing one. The first entry stays the project's
   default for the preview and `npm run render`; change the order only if the user asks. For portrait, unless
   `portraitLayout` is already set, ask (in the plan's reply, not by stopping) where it will be watched, and set `portraitLayout` from the answer: on TikTok, Reels or Shorts, `'social'` (the
   default, leaving room for the app's text and buttons); with nothing laid over it, such as a website or LinkedIn,
   `'centred'`; both, `['social', 'centred']` (one vertical video of each; list first the one to preview and render by
   default). One `buildPortrait` per scene serves every layout.
4. **Baseline.** Take stills of the existing format and copy them aside, before editing any scene:
   ```
   npm run frames -- --scene all --format <existing>
   ```
   Then copy `out/frames/` to `out/frames-baseline/`. `npm run frames` only replaces its own folders, so the copy
   is safe there. **Don't edit scene files while `npm run frames` runs**: the page reloads and the run fails.
5. **The to-do list.** `npm run status` lists, per format, the scenes still letterboxed or pillarboxed. Scenes
   named in the request narrow it.

## 2. Plan, then stop for review
For each scene on the list, decide how its picture rearranges in the new frame. Every element the existing version
shows should have a place, arriving at the same cue; say so when one is dropped or merged, and why.

- **Landscape to portrait** (content box 900×1040 from y 250, or 900×1360 from y 190 in the centred layout, captions below it):
  side by side becomes stacked (three cards in a row become three full-width rows); wide things (a chart, a
  timeline, a walk across the frame) get narrower or scale down inside a full-width card; long headings wrap to
  14–18 characters; text stays at 44 px or more; one idea at a time, so where a scene builds up a lot, later
  elements may replace earlier ones at their cue instead of all fitting at once.
- **Portrait to landscape** (content box about 1728×972): stacked becomes side by side; use the width, and move
  things the portrait version shows one after another into one picture where they fit; keep the bottom 110 px
  clear of anything important (some brands draw a band there).

Write the plan into TRANSCRIPT.md: under each clip, an `On screen (vertical):` line, or `On screen (16:9):`
for a landscape version, beside the existing `On screen:` line. Reply with a table, one row per scene: id, title,
how it rearranges, anything dropped or scaled, any cue to add.

**Then end your turn**, unless the user asked to go straight through. Build only once the plan is approved.

## 3. Build one scene at a time
1. **Refactor first, without changing output.** Move what both builds share to module level: plain data (strings,
   lists, steps) as constants, and drawing or animation as functions that take a parent group and the numbers
   that differ. Two patterns are in the demo scenes:
   - one `draw(ctx, L)` taking a layout object (`src/scenes/s03-close.js` to `s07-quote.js`): the existing build
     becomes a call with its old numbers, the new build a call with new ones;
   - separate functions per animated part (`src/scenes/s02-example.js`: each card's act draws into a strip it is
     given), when the two layouts differ more than in their numbers.

   Keep the order in which elements are created and tweens are added, and the exact text of each `transform`
   (`translate(960, 440)`, with no `scale(1)` added), or the existing format's stills will differ.
2. **Write the new build** (`buildPortrait` or `build`) from `ctx.frame.content` (`{ x, y, w, h, cx, cy }`), never
   from fixed frame coordinates. Sizes of things (a card 900 wide, text at 52 px) are fine as numbers. For a portrait
   build, lay the blocks down the box with `stack(box, heights, { gap, grow })` from `src/lib/stack.js`, so the build
   fills the box in either `portraitLayout` (see any demo scene's `buildPortrait`); check both with `--layout`.
3. **Things drawn at a fixed size inside a device** (the terminal's text, the name card) are scaled as a group
   (`translate(x, y) scale(1.3)`) rather than resized: see the terminal in s02 and the name card in s07.
4. **Wrapped text:** `maxChars` on `text()` and `title()`; `wrapLines()` from `src/engine/svg.js` says how many
   lines it will take, to centre it or place what follows.
5. **Look at it**, in one brand first, then in all of them:
   ```
   npm run frames -- --scene N --format <new> --brand demo --bg single
   npm run frames -- --scene N --format <new>
   ```
   In portrait the contact sheets draw the safe area (pink) and the content area (blue) over each still, and
   `npm run frames` takes every layout in `portraitLayout` (`<brand>-<bg>-portrait-centred.png` for any but the
   first). Even with one layout listed, look at the other once with `--layout`: the build should fill both. Fix
   what you see before moving on to the next scene.

## 4. Check
1. **The existing format is unchanged.** Take its stills again and compare every one with the baseline, byte
   for byte:
   ```
   npm run frames -- --scene all --format <existing>
   cd out && for f in $(cd frames-baseline && find . -path './s*/*/*.png'); do cmp -s "frames-baseline/$f" "frames/$f" || echo "DIFF $f"; done
   ```
   No output means identical. A difference means a refactor changed something: compare the two stills, find it
   (usually a reordered element, a changed `transform` string, or a default that moved) and fix it.
2. **The check-scene skill** on each scene, in the new format, in every brand and both background modes, and in
   portrait in every layout the project lists.
3. **`npm run status`:** no scene letterboxed or pillarboxed in a format the project ships.
4. To see the motion, render one scene: `npm run render -- --scene N --format <new>`, and with two portrait
   layouts once more with `--layout <the second>`. Never the whole video.

## 5. Report and stop
Reply with, per scene: how it was rearranged, anything dropped, scaled or added (cues), and the check-scene
result. Then: the existing format's stills are identical to before (how many), the paths of the new contact
sheets (each layout's, with two), and how to compare the versions: `npm run dev`, then **F** cycles the formats and
portrait layouts and **S** shows the safe area. With two layouts, say that each video is a render of its own
(`--layout`).
Delete `out/frames-baseline/` once the comparison is done. Don't commit.

**Then end your turn** for review. Later tweaks to a scene's look go into both builds (build-scenes skill).
