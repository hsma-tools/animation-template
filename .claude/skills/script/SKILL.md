---
name: script
description: Stage 1 of a new animation. Write or take in the narration script, split it into recordable clips with [[cue]] markers, and stop for human review. Use when asked to write, draft or start the script, turn notes, a document or the user's own text into a script, or start a new animation from this template. Not for changing a script that already has recorded takes (use change-wording).
argument-hint: "[topic, or paste the script]"
---

# Script (stage 1 of 3)

Workflow: **script → [review] → storyboard → [review] → build-scenes → [review] → record.**
This skill does stage 1 only, then stops.

## 0. Guard: never replace recorded work
List `audio/takes/`. If any clip folder holds a take, the script is already being recorded: **do not
use this skill**. Use the change-wording skill, which keeps existing takes valid. Say so and stop.

## 1. Read the inputs
- `BACKGROUND.md` (audience, purpose, sources) and any source material it names, usually in `reference/`. If it is
  still the blank form (lines in brackets) and the user hasn't given the background in the conversation, ask for
  it, and offer to fill in `BACKGROUND.md` from their answer.
- `project.config.js`: `targetRuntime` (seconds) and `wpm`. Word budget ≈ `targetRuntime × wpm / 60`.
- The current `src/script/narration.js` (the format) and `TRANSCRIPT.md` (the layout).

## 2. Two modes: ask which if it isn't clear
- **Human-written.** The user gives the text. Split it into scenes and clips **without changing a
  word**. Put any suggested edits in a separate list in your reply, for the user to accept or not.
- **AI-drafted.** First give a short content overview (the 3–7 points the animation must land, in
  order, and who it's for). Then draft the script. Plain, spoken English; short sentences; one idea per
  sentence; no words that are hard to say aloud. Follow STYLE.md for names and terms.

## 3. Write the script
`src/script/narration.js`:
- Scenes `s01`, `s02`… each with a short `title`. A scene is one picture or idea, usually 1–3 clips.
- Clips `s01-c1`, `s01-c2`… **One clip is one recorded take**: 1–3 sentences, roughly 5–15 seconds.
  Break at natural pauses, so a re-take of one clip never needs its neighbours re-recorded.
- `[[cueName]]` before the word where a visual should appear. Short camelCase names, **unique
  across the whole script**. Mark the moments the pictures will need (a new item, a number, a
  logo); the storyboard can add more later without any cost.
- `*word*` for an emphasis hint in the teleprompter, if useful.
- Keep the file's header comment.

`TRANSCRIPT.md`: the same spoken text (no cue markers, no asterisks), clip by clip under
`## Scene N: Title` headings, exactly as the current file lays it out. Leave the "On screen:" notes
for the storyboard stage. Add a **Fact-check** list at the end: every claim, number, name and date
in the script, with its source if known.

## 4. Keep the project running
If the scenes in `src/scenes/` are still the template's demo (or their ids no longer match the script),
make `src/scenes/index.js` register a placeholder for every new scene id:

```js
import { placeholder } from '../lib/placeholder.js';
export const sceneModules = { s01: placeholder({}), s02: placeholder({}) /* … */ };
```

Leave the old scene files on disk; the storyboard stage replaces them.

When you replace the demo's script, clear `aiCredit` in `project.config.js` (it describes the demo) and set
`aiUse` to `{ script: '<mode>' }`: `drafted` for AI-drafted, and for human-written `none`, or `assisted` if you
suggested edits the user took. The ai-credit skill writes the full line later.

## 5. Check and stop
Run `npm run status`. It must pass (it fails on duplicate cues). Then reply with:
- the scene list (id, title, number of clips) and the estimated runtime against `targetRuntime`
  (over or under by how much);
- in human-written mode, your suggested edits, kept separate;
- the fact-check list items that still need a source;
- what to review: read `TRANSCRIPT.md`, or `npm run dev` to hear the pacing at estimated timing;
- the next step: once they're happy with the script, start a new conversation (`/clear`) and type `/storyboard`. Each stage reads what it needs from the files, so
nothing is lost, and a fresh conversation is quicker and uses less of their plan. Anything they want kept for
the whole video (tone, things to avoid) belongs in `BACKGROUND.md`: offer to add it there.

**Then end your turn.** Don't start the storyboard until the user approves the script in a later
message. Their edits are welcome at this stage: nothing is recorded yet, so any change is free.
