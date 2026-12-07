Please refer to BACKGROUND.md for additional contextual information.

Refer to STYLE.md for the style rules every brand follows. If the brand pack is installed (`brands/index.js` exists), also read `brands/CLAUDE.md` and `brands/STYLE.md`: they add the rules for its brands.

Do not commit without asking or active approval.

# How this project works

This is a template for animations timed by the user's own recorded voice-over. The full workflow is documented in `docs/` (if the project still has it): `docs/guide/` for each task, `docs/reference/` for every command, option, config key and helper. README.md is only the front page. In short:

- `project.config.js` holds the project name, the default brand (`demo` or `paper`, built in, or a brand from the brand pack in `brands/`), the target runtime and the speaking rate.
- `src/script/narration.js` holds the spoken script, split into clips. **One clip is one recorded take.**
- `[[cueName]]` markers in the clip text mark where visuals fire; a cue fires on the word after it. Scenes in `src/scenes/` animate at `cue('cueName')`. They never use hard-coded seconds.
- `audio/` holds the user's recordings and is irreplaceable: `takes/`, `manifest.json` and `timings/`.

**The guiding rule:** never destroy recorded work. Each edit should leave as many existing takes valid as possible, and should say clearly which clips need re-recording.

## Workflow skills

The staged workflow has a skill for each step, in `.claude/skills/`. Use the matching skill for each request. The rules below still apply; the skills add the order of the steps and the review stops.

- **script → storyboard → build-scenes**: the three stages of a new animation. Each one ends by stopping for the user's review. Never go on to the next stage in the same turn, or before the user approves. build-scenes also handles every later change to how a scene looks or moves.
- **change-wording**: any change to the spoken words, once a script exists.
- **check-scene**: after building or changing a scene, before calling it finished.
- **ai-credit**: writing the "AI use" line at the end of the video (`aiCredit` in `project.config.js`), from the git history and the user's answers. Use it before a video is shared, or when the preview or `npm run status` warns that no AI-use credit is set.
- **make-brand**: making a new brand from an organisation's colours, fonts, logo and guidelines, in the brand pack or in the project. It checks contrast and stills in every background mode, then stops for review.
- **add-format**: adding a vertical (9:16) version to an animation whose scenes already exist, or a 16:9 version to a vertical one. It stops for review after the plan and again after the build.

The skills cite this file's section headings and item numbers (for example item 6 of "When asked to change the animation"). When editing this file, keep those stable, or update the skills in the same change.

## When asked to change the transcript or wording

1. Update **both** `TRANSCRIPT.md` (the human-facing document) and `src/script/narration.js`, and keep them in step.
2. Change only the clips whose words actually change. Changing a clip's spoken words marks its take ⚠ stale. That is expected and fine, but don't touch clips that didn't need changing.
   - Moving a `[[cue]]` marker, or changing punctuation or `*emphasis*`, does **not** make a take stale. Prefer these when they achieve the goal.
3. **Never rename an existing clip ID.** IDs are folder names under `audio/takes/`.
   - When adding text, add it to an existing clip or create a new ID (for example `s02-c3`). The new ID doesn't need to be in number order; clip order is the order in the array.
   - When removing a clip, delete it from `narration.js` only. Its audio stays on disk.
4. Keep cue names unique across the whole script. When a cue is renamed or removed, update every `cue('…')` that uses it in `src/scenes/`, and update the `holds` and placeholder `notes` keys too.
5. Afterwards, run `npm run status` and tell the user exactly which clips now need re-recording, and how the runtime changed against the target in `project.config.js`.

## When asked to change the animation

1. Edit the scene file in `src/scenes/` (registered in `src/scenes/index.js`).
2. Position visuals with `cue('name', offset)`. A new timing point needs a new `[[marker]]` in `narration.js`; adding one is non-destructive.
3. To make a visual stay on screen longer, use the scene's `holds: { cueOrClipId: seconds }`, `lead`, `tail` or `minDuration`. Never shorten or edit audio to make a visual fit.
4. Give each scene a `background` role chosen from its content, not for variety: `main` (most scenes), `section` (a change of topic), `emphasis` (a key number, quote or call to action) or `calm` (a list, dense text, a summary). Never pick a background colour by name. The project's background mode (`single`, `dark` or `mixed`) decides what each role becomes in each brand.
   - In `mixed` mode a scene may land on a light surface with dark text. So use `theme.ink`, `theme.inkSoft`, `theme.accent` and the other tokens for every colour, never `theme.palette.white` or another fixed palette colour, and check the scene with `--bg mixed` too.
5. Follow the technical pattern the demo scenes share (`src/scenes/s02-example.js` shows it in full). It is how to build a scene, not a layout to copy: a video's opening and motion feel are chosen at the storyboard stage (`src/lib/openers.js`, `motion` in `project.config.js`).
   - Draw everything up front.
   - Set initial states with `gsap.set`.
   - Use only seekable tweens on the master timeline (`tl.to`, `tl.fromTo` with `immediateRender: false`, `tl.set`). Use no `tl.call`, timers, `requestAnimationFrame`, CSS or SMIL animation (including inside artwork) or `Math.random()` (use `seeded()` from `src/lib/shapes.js`), so that `seek(t)` always gives the same frame.
   - Set the position on an outer group and animate an inner one. `fadeIn`, `popIn` and the other motion helpers set `x`, `y` and `scale`, which replace a `transform` on the same element.
   - Use the motion helpers in `src/lib/anim.js`, chosen for what arrives (not the same fade on everything). In hand-written tweens, take durations and easings from `dur()` and `ease()` in `src/lib/feel.js`, so the scene follows the project's motion feel.
   - Scenes must load in plain Node, because `status`, `frames` and `render` import every scene. So no `?raw` or other Vite-only imports, and no GSAP plugin unless it imports cleanly in Node and stays seekable. An SVG's contents go in a `.js` file (docs/guide/artwork.md), with ids prefixed so they are unique across all scenes.
   - Text width is only estimated (0.54 × size per character), and fonts may not have loaded when a scene is drawn. Wrap text with `maxChars` or `wrapLines()`, and never size anything by measuring text.
6. **Formats.** `formats` in `project.config.js` lists the versions the project ships: `'landscape'` (16:9, 1920×1080, drawn by a scene's `build(ctx)`) and `'portrait'` (9:16, 1080×1920, drawn by `buildPortrait(ctx)`). Write the build for each listed format, and no other. Landscape alone is the default; then ignore the rest of this item. To add a format to existing scenes, use the add-format skill.
   - With both formats, when you change how a scene looks or moves, change both builds.
   - In `buildPortrait`, place everything from `ctx.frame.content` (`{ x, y, w, h, cx, cy }`), never from fixed coordinates. Its height depends on the portrait layout (1040 in `'social'`, 1360 in `'centred'`; `portraitLayout` in `project.config.js` may list both, for a video of each), so lay blocks down it with `stack()` from `src/lib/stack.js`, not at fixed distances from its top. One `buildPortrait` serves every layout. Keep text at 44 px or more (headings 80 px or more), and keep everything out of the caption band below the content area.
   - Keep content both builds share (strings, lists) and shared drawing or animation at module level, as plain data or functions that read `theme` only when called.
   - Use the same cues in both builds. The format never changes timing: `holds`, `lead` and `tail` are shared.
   - A scene with no build for a listed format is shown as its other picture, scaled down (letterboxed in portrait, pillarboxed in landscape), and `npm run status` lists it. That is a stop-gap, not a finished scene.
7. To check your work:
   - Run `npm run status`. It fails on duplicate cues and shows the layout.
   - `npm run status` doesn't run `build()`. A scene that throws only shows "Scene sNN error" in the preview or the stills, so a passing status doesn't prove a scene works.
   - Unknown cues appear as warnings on the preview page's summary line.
   - For a visual check, run `npm run frames -- --scene N` and look at each contact sheet it writes to `out/frames/`. It takes a still after each cue in every installed brand, in the project's background mode and in `mixed`, and in each of the project's formats; `--brand`, `--bg` and `--format` narrow it. To see the motion, render a single scene with `npm run render -- --scene N` (add `--brand`, `--bg` and `--format` as needed), or use `npm run dev`.
   - Don't edit a scene file while `npm run frames` is running: the page reloads and the run fails.

## Brand rules (every scene must work in every installed brand: the two built-in demos, `demo` and `paper`, and each brand in the brand pack)

- Take colours and fonts only from `theme` (`src/theme.js`): `theme.bg`, `theme.ink`, `theme.accent`, `theme.series[i]` and so on. **Never write a hex value or a font name in a scene.** The token list is in `src/brands/demo/theme.js` (every brand has the same keys).
- Read `theme` and call helpers **inside `build()`**, never at the top of a module. `theme` is replaced when the brand changes, so module-level reads go stale in the preview's brand switch.
- Draw cards, rules, headings, labels, nodes and terminals with `src/lib/devices.js`, so each brand gets its own treatment. Use `glows()` to switch a glow on only where the brand has glows.
- Logos come from `logo(parent, 'brand')` (the active brand's own) or a named logo in `src/lib/logos.js`. Icons come from `icon(parent, name)` in `src/lib/icons.js`; add a new Material icon with `npm run icon -- add <name>`.
- In 16:9, keep the bottom 110 px clear of anything important: some brands draw a band there.
- Image and font paths must be written out in full: `new URL('./assets/logos/x.png', import.meta.url).href`. Never build the path from a variable or template string (`` `…${name}…` ``). Vite can't resolve those and silently turns the URL into `undefined`, which shows as a broken picture in the browser, while `npm run status` still passes.
- Before finishing a scene, check it in **every** brand (and, with a vertical version, in both formats) with `npm run frames -- --scene N` and look at each contact sheet. Pay particular attention to the stills taken after the scene's logo and image cues have fired, since earlier frames can look fine with the images missing.
- To change a brand's palette or fonts, edit its `theme.js` (`src/brands/demo/`, `src/brands/paper/`, or `brands/<name>/` for a brand in the pack). A brand's font files are listed in `fontFaces` in its `index.js`.
- To make a new brand, use the make-brand skill. It follows "Make a brand" in docs/start/design.md: copy `src/brands/demo/`, keep every token key, change `surfaces` and `backgrounds` too, register it in `src/brands/index.js` (or `brands/index.js` in the pack), check that the font licence allows embedding, run `npm run contrast -- --brand <name>` until it passes, and check it in every background mode.
- Brands are drawn by the brand's own code. Brand code imports from the engine only through `src/brand-api.js`; a scene never imports from a brand folder.
- The brand pack (`brands/`) is a separate, private repository, added as a git submodule. The template must keep working without it: never import from `brands/` outside `tools/brand-pack.mjs`, and never name a pack brand, logo or icon set in `src/engine/`, `src/lib/` or `tools/`. A project's scenes may use a pack logo (`logo(parent, 'lambda')`) or icon (`'nihr:school'`), but that scene then needs the pack; prefer `logo(parent, 'brand')` and Material icons, which work everywhere.

## End credits

- Every video ends with its credits: first how AI was used in making it (`aiCredit` in `project.config.js`), then the music's credit (`credit` in `src/music.js`).
- The closing scene (the last in `narration.js`) draws them with `endCredits(root, ctx, …)` from `src/lib/credits.js`, with room for them at the bottom. Never remove that call. If a closing scene doesn't call it, the stage draws the credits at the bottom of the frame and warns.
- Write `aiCredit` with the ai-credit skill. Never make it claim more human work than the history and the user's answers support. Never put a person's name in it unless the user chooses to.

## Music and voice

- Tracks live in `assets/music/` and are **never committed**: the folder is gitignored apart from its README and the sample track (CC BY 4.0, which allows sharing the file), because stock-music licences forbid redistributing the file. Don't `git add -f` one.
- The default track and the per-track settings (loop points, level, credit) are in `src/music.js`. The preview's music menu, `?music=` and `--music` pick another. Record every track's licence in `assets/music/README.md`.
- Voice polish (`src/voice.js`) works on copies in `.cache/voice/`. Every filter must keep a take's exact length, or the word timings drift, so add no filter that delays the sound (such as ffmpeg's `afftdn`).
- You can't hear the audio. After changing music or voice settings, ask the user to listen: **M** and **V** in the preview, or `npm run render -- --scene N --audio-only`.

## Saving and sharing

- The project's repository must stay private, because `audio/` holds the user's voice. When asked to save work to GitHub, make the repository private and say so; never make it public. A public web page goes in a separate public repository that holds only `site/` (docs/guide/sharing.md).
- When a commit is approved, stage the paths you mean by name, never `git add -A` or `git commit -a`. If `git status` shows `modified: brands`, leave it out and tell the user (see "Keeping the pack up to date" in docs/guide/brands.md).
- `out/`, `site/` and music the user added aren't in git. In a Codespace, remind the user to download renders before deleting it.

## Docs

While `docs/` exists: when you change a command, option, config key, helper or workflow step, update the matching page in `docs/reference/` or `docs/guide/`, and any skill that describes it, in the same change. Keep README.md a front page; don't grow it.

## Never, unless the user explicitly asks

- Delete, move, overwrite or edit anything in `audio/`. That includes hand-editing `manifest.json` or `timings/`; let the tools maintain them.
- Run `npm run align -- --force`. Ordinary `npm run align` is safe.
- Render the full video. It can take many minutes; render one scene instead.
- Commit.
- Edit anything under `reference/`.
- Commit inside `brands/`, or record a new brand-pack commit in the project.
