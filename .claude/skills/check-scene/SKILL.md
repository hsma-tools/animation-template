---
name: check-scene
description: Check one or more scenes in every installed brand (the two built-in demos and any in the brand pack) and background mode, by taking stills after each cue and looking at them, and by checking the scene file against the brand and timing rules. Use after building or changing a scene, before saying a scene is finished, or when asked to check, test, screenshot or review how a scene looks.
argument-hint: "[scene numbers]"
---

# Check a scene

## 1. Take the stills
```
npm run frames -- --scene N
```
(`--scene 2,3` or `all`; `--brand` and `--bg` narrow it.) By default it takes every installed brand, in the
project's background mode and in `mixed`, so a scene that may land on a light surface is checked too.
For each scene it writes one contact sheet per brand and mode, `out/frames/<scene>/<brand>-<bg>.png`
(one still after each cue settles, plus one near the end), and the full-size stills in folders beside
them. Note any "Warning:" lines (unknown cues).

## 2. Look at every contact sheet
Read each sheet image; open a full-size still when a detail matters. Check:
- **Images:** logos, icons and pictures show after their cues (a missing one is an empty gap or a
  broken-image box). Earlier stills can look fine with images missing, so check the later ones.
- **Layout:** nothing off the edge of the frame, clipped or overlapping; text fits its card; each
  element arrives at the cue the storyboard says.
- **Contrast:** text and icons stay readable on every surface, light ones in `mixed` especially.
  Dark text on a dark surface, or white on cream, means a fixed colour was used instead of a token.
- **Brand look:** each brand gets its own treatment (glows only where the brand has them, its own
  heading case and people). See STYLE.md, and `brands/STYLE.md` when the brand pack is installed.

## 3. Check the scene file
Search `src/scenes/<file>` for things the CLAUDE.md rules forbid:
- colour literals (`#` followed by hex digits, `rgb(`, named colours) and font names. Every colour
  and font comes from `theme`;
- `theme.palette.` (fixed colours that break in `mixed` mode);
- `new URL(` whose path is not a plain quoted string (a template string or a variable gives a broken
  image in the browser while `npm run status` still passes);
- `Math.random`, `tl.call`, `setTimeout`, `setInterval`, `requestAnimationFrame`, and `tl.fromTo`
  without `immediateRender: false` (a seek must always give the same frame);
- `theme` read, or a helper called, outside `build()` (module level goes stale on a brand switch);
- hard-coded seconds as tween positions instead of `cue('name', offset)`.

## 4. Report
Say what was checked (scenes × brands × modes) and either "no issues" or each issue with the
still it shows in and the fix. When this runs inside build-scenes, fix the issues and check again
before reporting.
