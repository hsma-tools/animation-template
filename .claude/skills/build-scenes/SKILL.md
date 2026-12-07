---
name: build-scenes
description: Stage 3 of a new animation, and any later change to the visuals. Build real scenes from the approved storyboard (or change existing ones), check them in every brand and background mode, and stop for review. Use when asked to build, animate or make the scenes, replace placeholders, or change how a scene looks or moves (make something stay on screen longer, move a visual to another word, restyle a scene).
argument-hint: "[scene numbers, default every placeholder scene]"
---

# Build scenes (stage 3 of 3, and later animation changes)

Workflow: script → [review] → storyboard → [review] → **build-scenes → [review and tweak]** → record.

Being asked to build the scenes is approval of the storyboard, even in a new conversation that never saw the
storyboard stage: don't ask the user to confirm it.

## 1. Read first
- CLAUDE.md: "When asked to change the animation" and "Brand rules". These are the rules; follow them exactly.
- The technical pattern in `src/scenes/s02-example.js` (or any finished scene) and the helpers it imports. The demo
  scenes show technique, not layouts to repeat: build what the storyboard describes.
- The opening and motion feel the user chose at the storyboard stage (`BACKGROUND.md`, "Opening and feel";
  `motion` in `project.config.js`). The opening scene uses `opener()` from `src/lib/openers.js`.
- For each scene: its `On screen:` lines in TRANSCRIPT.md and its placeholder `notes` (the brief),
  its cues in `src/script/narration.js`, and its `background` and `holds`.

Which scenes: the ones named, otherwise every scene still made with `placeholder(...)`, in order.

## 2. Build one scene at a time
1. Replace the placeholder with a real module in the same file. Keep `background` and `holds`.
2. Reuse before drawing: `src/lib/devices.js` for cards, rules, headings, labels, nodes, terminals,
   name cards and gradients, and `backdrop(root, ctx)` first in a scene that wants the brand's backdrop; `anim.js` for entrances, chosen for what
   arrives rather than fade-and-pop everywhere (`wordsIn` for a quote, `typeOn` for code, `countUp` for a number,
   `maskRise` for a heading, `wipeIn` for a bar or band, `drawIn` for a stroke, `headingIn` for a title(), `fadeIn`
   and `popIn` for the rest); `dur()` and `ease()` from `feel.js` in hand-written tweens; `shapes.js`; `icon()`;
   `logo(parent, 'brand')`. New Material icons: `npm run icon -- add <name>`.
3. Timing only from `cue('name', offset)`. Need a new timing point? Add a `[[marker]]` to the script
   (non-destructive). Need more time on screen? `holds`, `lead`, `tail` or `minDuration`. **Never touch
   `audio/`**, and never change spoken words here (use the change-wording skill).
4. The closing scene (the last in `narration.js`) draws the **end credits** with `endCredits(root, ctx, …)` from
   `src/lib/credits.js`: the AI-use line (`aiCredit` in `project.config.js`), then the music credit when the track
   has one. Leave room for them at the bottom, above the bottom 110 px (see `src/scenes/s03-close.js`). Never leave
   them out: without the call the stage draws them anyway, wherever they land, and warns.
5. **Vertical version**, only if `formats` in `project.config.js` includes `'portrait'`: also write
   `buildPortrait(ctx)` from the `On screen (vertical):` line, following item 6 of "When asked to change the
   animation" in CLAUDE.md and "Vertical version" in STYLE.md. Place everything from `ctx.frame.content`, laying blocks down it with `stack()` (`src/lib/stack.js`) so the build fills both portrait layouts. Move
   shared strings and shared drawing or animation out to module level first, so the two builds differ only in
   placement (see `src/scenes/s02-example.js`). A later change to how a scene looks goes into both builds.
   Without portrait in `formats`, write no `buildPortrait`. (To give a whole existing animation its second
   format, use the add-format skill instead.)
6. When a scene is done, run the **check-scene** skill on it and fix what it finds before moving on.

## 3. Report and stop
Run `npm run status`. Then reply with, per scene: what it shows, any cues or holds added, the
check-scene result (brands × modes, and formats and portrait layouts if there is a vertical version, checked; issues fixed), and the paths of the contact sheets
in `out/frames/` for the user to look at too. Mention runtime changes from new holds. If `aiCredit` in
`project.config.js` is empty or still describes the demo, say that the ai-credit skill should write it before the
video is shared.

**Then end your turn** for review. Tweak requests that follow are handled with this skill again,
one scene at a time, with check-scene after each change.
