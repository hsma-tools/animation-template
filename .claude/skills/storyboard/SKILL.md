---
name: storyboard
description: Stage 2 of a new animation. Plan what appears on screen at each cue, choose each scene's background role, and set up placeholder scenes so the animatic plays at estimated timing; then stop for human review. Use when asked to storyboard, plan the visuals or shots, make an animatic, or "what goes on screen", after the script is approved.
argument-hint: "[scene numbers, default all]"
---

# Storyboard (stage 2 of 3)

Workflow: script → [review] → **storyboard → [review]** → build-scenes → [review] → record.
This skill does stage 2 only, then stops. The script must already be approved. Being asked to storyboard is that
approval, even in a new conversation that never saw the script stage: don't ask the user to confirm it. Only if
there is no script of theirs yet (`TRANSCRIPT.md` still holds the template's demo) say so and suggest `/script`.

## 1. Read
`src/script/narration.js`, `TRANSCRIPT.md`, `BACKGROUND.md`, `STYLE.md`, and in CLAUDE.md the sections
"When asked to change the animation" and "Brand rules". See what already exists to draw with:
`src/lib/devices.js` (card, rule, title, label, node, backdrop, terminal, nameCard, gradientDevice), `shapes.js`,
`icons.js` (`npm run icon -- search <text>`) and `logos.js`.

## 2. Vertical version? (ask once)
Read `formats` in `project.config.js`. If it is only `['landscape']` (or missing) and the user hasn't said, ask
once, in the stage's reply rather than by stopping: "Will this animation also need a vertical 9:16 version for
social media? It costs a second layout per scene; adding it later is safe but means revisiting every scene."
Don't change `formats` yourself unless the user says yes. If they say yes, add `'portrait'` to it, and ask
where it will be watched, and set `portraitLayout` from the answer: on TikTok, Reels or Shorts, `'social'` (the
default, leaving room for the app's text and buttons); with nothing laid over it, such as a website or LinkedIn,
`'centred'`; both, `['social', 'centred']` (one vertical video of each; list first the one to preview and render by
default). One `buildPortrait` per scene serves every layout.
Then plan a portrait composition for each scene as well (step 4), following "Vertical version" in STYLE.md.

## 3. Opening and feel (once per video)
So that every video doesn't open and move the same way, the user chooses how this one opens and moves. Propose; don't
decide.
1. **Openings.** Read the openings in `src/lib/openers.js`: `centred`, `split`, `words`, `wipe`, `hook`, `frame`
   and `cold`. Propose two or three that suit the tone in `BACKGROUND.md` and what the first clip says, each with one
   line on why it fits. Lead with the content where the script allows: `hook` when the first line has a number,
   question or striking phrase (name the hook text, and add a `[[hook]]` marker before it); `split` with an icon for
   the topic (name it: `npm run icon -- search <text>`); `cold` when the first scene's own picture should carry the
   opening, or the brand's guidelines advise against title slates (see `brands/STYLE.md` when the pack is installed).
   `centred` is the template's default look: offer it only when the user wants it plain.
2. **Feel.** Suggest one `motion` preset from `src/lib/feel.js` for the tone: `steady` (the default), `calm` (slower,
   gentle, no overshoot: serious or reflective subjects), `snappy` (quick and crisp: busy, practical, upbeat) or
   `playful` (bouncy, bigger moves: light-hearted, younger audiences). Set it in `project.config.js` (`motion`).
3. **Scene 1** is built now, not as a placeholder: one `opener(root, ctx, '<first proposal>', { title, sub, hook,
   icon, cues })` call after `backdrop(root, ctx)`, in `build` and (with a vertical version) `buildPortrait`, as in
   `src/scenes/s01-title.js`. Its `On screen:` line names the opening and the alternatives. With `cold`, the opening
   scene shows its own picture as well: plan it like any other scene, and make it a placeholder for the build stage.
4. In the reply, say how to compare: the preview's Opening and Motion menus (`npm run dev`, or `?opener=split` and
   `?motion=calm` in its address), or `npm run frames -- --scene 1 --opener words` for stills. Offer to note the
   chosen opening and feel in `BACKGROUND.md` ("Opening and feel"), so later stages keep to them.

## 4. For each scene
1. **Picture.** One clear idea per scene, built up cue by cue. Prefer few elements, large text and
   the brand's devices over custom drawings. Each element arrives at a cue, with an entrance that suits it
   (`src/lib/anim.js`: `wordsIn` for a quote, `typeOn` for code, `countUp` for a number, `maskRise` for a heading,
   `wipeIn` for a bar), not the same fade on everything. Say which in the notes when it matters.
2. **Background role**, chosen from the content, never for variety: `main` (most scenes), `section`
   (a change of topic), `emphasis` (a key number, quote or call to action), `calm` (a list, dense text,
   a summary).
3. **Cues.** If a visual needs a timing point the script lacks, add a `[[marker]]` to `narration.js`.
   Moving or adding a marker never needs a re-recording. **Never change the spoken words here**: if the
   words need changing, say so, and use the change-wording skill after approval.
4. **Holds.** If a picture needs reading time beyond the narration (a chart, a list), plan a hold:
   `holds: { cueName: seconds }`.
5. **TRANSCRIPT.md.** Under each clip, one `On screen:` line describing what appears, in cue order,
   naming the devices, icons and logos to use (for example "card per step with a Material icon; brand
   logo at `logo`"). This is the brief for the build stage. With a vertical version, add an
   `On screen (vertical):` line saying how the picture rearranges in the tall frame (for example "the three
   cards as stacked rows; the terminal replaces them at `terminal`"), with the same cues.
6. **Placeholder module.** Create `src/scenes/sNN-<short-name>.js` and register it in
   `src/scenes/index.js` (replacing any placeholder or demo entry for that id):

   ```js
   // Scene 3: Key number. Storyboard placeholder: the build-scenes stage replaces it.
   import { placeholder } from '../lib/placeholder.js';

   export default placeholder({
     background: 'emphasis',
     holds: { stat: 2.0 },
     notes: {
       stat: '"1 in 4" counts up in the accent colour',
       source: 'Source line fades in under it',
     },
   });
   ```

   Every key in `notes` and `holds` must be a cue in that scene (or a clip id, for holds).
   A demo scene file that is no longer registered can stay on disk; tell the user it can be deleted.
   The placeholder has a portrait layout of its own, so the animatic works in both formats.
7. **The closing scene** (the last in `narration.js`) ends with the end credits: the AI-use line and the music
   credit, in small print at the bottom. Say so in its `On screen:` line, and leave the bottom of the picture for
   them.

## 5. Check and stop
Run `npm run status` (it must pass) and note the new estimated runtime, since holds add time.
Then reply with the opening proposals and the suggested feel (step 3), and a short table, one row per scene: id,
title, background role, what appears, and any hold. Tell the user how to review: `npm run dev` plays the animatic, with each note appearing at its
cue at estimated timing (the summary line lists unknown cues). Then the next step: once they're happy with the
storyboard, start a new conversation (`/clear`) and type `/build-scenes`. Each stage reads what it needs from the files, so
nothing is lost, and a fresh conversation is quicker and uses less of their plan. Anything they want kept for
the whole video (tone, things to avoid) belongs in `BACKGROUND.md`: offer to add it there.

**Then end your turn.** Don't build any scene until the user approves the storyboard in a later message.
