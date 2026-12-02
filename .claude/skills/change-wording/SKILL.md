---
name: change-wording
description: Change the spoken words of the narration without destroying recorded takes. Edits TRANSCRIPT.md and src/script/narration.js together, changes only the clips that must change, and reports exactly which clips need re-recording and how the runtime moved. Use for any request to reword, rephrase, cut, add or reorder narration, fix a line, rename or move a cue, or change the transcript or script once a script exists.
argument-hint: "[what to change]"
---

# Change the wording

The guiding rule: **never destroy recorded work.** Every edit should leave as many takes valid as possible.

## 1. Before editing
Run `npm run status` and note: the runtime, the target, and the clips listed under "To record".
That's the baseline for the report.

The user may also have fixed wording from the record page (**✎ Edit wording**), which rewrites one clip in
both files, and may have marked a take with **Says the current words**, which re-stamps it in the
manifest with `restampedFrom`. `git diff src/script/narration.js TRANSCRIPT.md` shows those edits.

## 2. Edit
Follow CLAUDE.md "When asked to change the transcript or wording" exactly. In short:
- Change **both** `TRANSCRIPT.md` and `src/script/narration.js`, and keep them in step.
- Change only the clips whose words must change. Can the goal be reached by moving a `[[cue]]`, or by
  changing punctuation or `*emphasis*`? Those don't make a take stale: prefer them, and say you did.
- **Never rename a clip id.** New text goes into an existing clip or a new id (`s02-c3`); array order
  is play order. A removed clip leaves `narration.js` only; its audio stays on disk.
- Cue names stay unique. A renamed or removed cue: update every `cue('…')` in `src/scenes/`, and the
  `holds` and placeholder `notes` keys.
- Never touch `audio/`.

## 3. Report
Run `npm run status` again (it must pass). Reply with:
- **Re-record:** each clip that is newly ⚠ stale or new, with its new words. Say explicitly if no
  take is affected.
- **Unchanged takes:** say that the other clips are still valid, and name any where you only moved a cue.
- **Runtime:** before → after, and against the target in `project.config.js` (over or under by how
  much; missing and stale clips are estimated at the project's wpm).
- Any scenes you updated for renamed or removed cues.

To record: `/record.html`, tick "Only clips needing recording".
