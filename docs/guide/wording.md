# Changing the wording

The guiding rule: **never destroy recorded work.** Change only the clips whose words must change, and prefer changes that don't make a take stale.

| Change | Makes the take stale? |
|---|---|
| Different spoken words | Yes: record that clip again |
| Moving a `[[cue]]` marker | No |
| Punctuation, or `*emphasis*` | No |
| Adding a new clip | Only the new clip needs recording |
| Removing a clip | No. Its recordings stay on disk |

::: tip Ask Claude · /change-wording
Ask for the change in plain words: "reword the line about waiting lists", "cut the second sentence of scene 3". The `/change-wording` skill changes both files, keeps as many takes valid as it can (moving a cue rather than rewording, where that does the job), then tells you exactly which clips need recording again and how the running time moved.
:::

**While recording:** press **E** on the record page. See [Recording](./recording#fixing-the-words-while-you-record).

**By hand:**

1. Edit [src/script/narration.js](https://github.com/hsma-tools/animation-template/blob/main/src/script/narration.js). This is the copy the tools read: the clips, `[[cue]]` markers and timing all come from it.
2. Make the same change in `TRANSCRIPT.md`, the readable copy with the on-screen notes and fact-check list.
3. Any clip whose words changed shows **⚠ stale** in the preview, the record page and `npm run status`. [Record](./recording) those clips again.

Rules for editing the script by hand:

- **Never rename a clip id.** Ids are folder names under `audio/takes/`. New text goes into an existing clip, or a new id such as `s02-c3`. Clips play in array order, so the number needn't be in sequence.
- **Cue names are unique** across the whole script. If you rename or remove one, update every `cue('…')` that uses it in `src/scenes/`, and any `holds` key.
- `[[cue]]` fires on the word after it. `*word*` shows in italics on the teleprompter, as a reading hint.
