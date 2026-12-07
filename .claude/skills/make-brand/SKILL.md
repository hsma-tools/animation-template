---
name: make-brand
description: Make a new brand (an organisation's colours, fonts, logo and drawing style) so every scene can be drawn in it, in the brand pack (brands/) or in the project itself (src/brands/). Takes in the logo, colours, fonts and guidelines, checks the font licences, builds the brand from the demo, checks its contrast and takes stills in every background mode and format, then stops for review. Use when asked to make, add or create a brand, use an organisation's colours, logo or fonts, restyle the animation to a brand, or add a brand to the brand pack. Not for using a brand that already exists (set `brand` in project.config.js).
argument-hint: "[brand name]"
---

# Make a brand

The rules are in CLAUDE.md, "Brand rules", and STYLE.md (every brand follows it). The steps for doing it by hand are
in docs/start/design.md, "Make a brand": follow them, with the additions below.

## 1. Where it goes (ask once if unclear)
- **The brand pack**, `brands/<name>/`, registered in `brands/index.js`: for a brand shared between projects or one
  that can't be published. The default when `brands/index.js` exists. Read the pack's own `CLAUDE.md` and
  `STYLE.md` too.
- **The project only**, `src/brands/<name>/`, registered in `src/brands/index.js`: for a brand used in this one
  project. The project's repository is private, so it can hold the brand's files.

If the user wants a pack but `brands/` is empty or has no `index.js`, stop: say how to make one ("Making a pack" in
docs/guide/brands.md: a copy of the `hsma-tools/animation-brand-pack` template, added at `brands/`) and that you can
carry on once it's there. A Codespace can't fetch a private pack: there, offer the project-only brand instead.

## 2. What you need from the user
- **Colours**, with their names and where each is used (backgrounds, text, accents, charts). Guidelines often list
  the uses; ask when they don't.
- **Fonts**: the font files, and their licence. The licence must allow embedding in video and shipping the file
  with a web page (SIL OFL fonts do). If it is unknown or doesn't, say so, and use the nearest open font (the
  template's `assets/fonts/` holds Lexend, Outfit, Inclusive Sans, Bebas Neue and VT323) until it's cleared.
  Never add a font file whose licence you haven't seen.
- **Logo** files (SVG preferred, or PNG): a version for dark surfaces and one for light. With none, leave the dashed
  placeholder (`logos: { brand: null, onLight: null, files: {} }`). Never draw or invent a logo.
- **Guidelines** (a PDF or toolkit), saved in `reference/` and read from there. Never edit anything in
  `reference/`.
- A **name** (lower case, no spaces: the folder and `--brand` name) and a **label** (shown in the Brand menu).

Ask for what's missing, in one message. Don't build on guessed colours.

## 3. Build it
1. Copy `src/brands/demo/` to the brand's folder. It is current with the brand API (`src/brand-api.js`) and fully
   commented; `src/brands/paper/` is the example of a light main surface and of logo files (`logos.js`).
2. **In the pack, fix the relative paths** of everything copied: `../../brand-api.js` becomes
   `../../src/brand-api.js`, and the template's open fonts `../../../assets/fonts/…` become `../../assets/fonts/…`.
   Every path is written out in full in a `new URL('…', import.meta.url)`, never built from a variable.
3. **`index.js`:** `name`, `label`, `fontFaces`, `fontsToLoad`, and `captionFont` (TTF files, with `dir` relative to
   the project's root: `brands/<name>/assets/fonts/<Family>` for the pack's own fonts). The brand's own fonts and
   images go in its own `assets/` (`assets/fonts/<Family>/`, with the licence file beside them).
4. **`logos.js`**, like paper's: `brand` (on dark surfaces), `onLight`, and each file's pixel `size` and `crop` box.
5. **`theme.js`:** `palette` with the brand's own colour names; `tokens` from it, keeping every key (the brand API
   lists them); `surfaces` for the brand's other background colours, each overriding whatever no longer reads on
   it (a light surface needs `light: true` and its own `ink`, `accent`, `alert`, `highlight` and `series`); and
   `backgrounds` mapping each role to a surface in the `dark` and `mixed` modes, choosing by STYLE.md's meaning of
   each role. Replace all of the demo's surfaces, or they keep its blue, plum and paper.
6. **`devices.js`:** restyle what the guidelines describe (corners, outlines, accent edges, glows, how people are
   drawn); leave the rest as the demo draws it. Anything that fills the frame reads `W` and `H`.
7. **Register** it: import it in `brands/index.js` (pack) or `src/brands/index.js` (project) and add it to `brands`.
   Don't change `brand` in `project.config.js` unless asked.

## 4. Write down its rules
- **Pack:** add the brand's section to the pack's `STYLE.md` (its colours and their uses, which surface each role
  becomes, type, logo use, anything the guidelines forbid) and its row in the README's brands table.
- **Project only:** the same, briefly, as the comment at the top of its `theme.js`.

## 5. Check it
1. `npm run contrast -- --brand <name>`. It must pass: change the tokens, or a surface's overrides, until it does.
   Never lower a rule.
2. `npm run status`.
3. `npm run frames -- --scene all --brand <name> --bg single,dark,mixed`, and with `--format portrait` too if
   `formats` in `project.config.js` lists it. Look at every contact sheet in `out/frames/`: text that is hard to
   read, a missing logo or font (look at the stills after logo cues), and a heading or card that no longer fits.
   Fix and take them again.

## 6. Report and stop
Reply with:
- where the brand is, and its palette, surfaces and which surface each role becomes;
- the contrast result, and any colour you had to change from the guidelines to pass, with why;
- the fonts and their licences, and anything still to clear (a font or logo the user must supply);
- the contact sheets to look at, in `out/frames/`;
- how to switch to it: the preview's Brand menu, or ask to make it the project's default.

For a pack brand, also say how it is saved: the pack is its own repository, so the change is committed and pushed in
`brands/` first, then `brands` is committed in the project ("Changing a brand from inside a project" in
docs/guide/brands.md). Offer to do it; never commit in `brands/` or record a pack commit unless the user asks.

**Then end your turn** for review. Changes asked for afterwards are made with this skill again, checked the same way.
