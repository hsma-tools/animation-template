---
name: ai-credit
description: Write the "AI use" line every video ends with, saying honestly where AI was used in making it (script, visuals and animation, voice, artwork) and what a person did. Builds it from the git history where there is one (AI co-author trailers on the commits that changed the script, scenes and artwork), and otherwise from the user's answers about how much a person did at each step. Saves it as aiCredit in project.config.js, where the end credits show it beside the music credit. Use when asked to credit, disclose, declare or label the AI use, add or update an AI disclaimer or statement, say how AI was used, or before rendering a video to share; and when status or the preview warns "no AI-use credit set".
argument-hint: "[anything the user has said about how AI was used]"
---

# Credit the AI use

Every video ends with its credits (`endCredits` in `src/lib/credits.js`): first `aiCredit` from `project.config.js`,
then the music's credit. This skill writes `aiCredit`. It must be **true and specific**: say which steps AI was used
for, name the tool, and say what a person did. Never claim more human work than the evidence and the user support.

## 1. Read what's there
`project.config.js`: `aiCredit` (the line shown) and `aiUse` (the answers it was built from, if the skill ran before).
Treat earlier answers as the starting point, and ask only about what may have changed since: a new script, new
scenes, re-recorded takes, new artwork. If the script skill recorded `aiUse.script` from its mode (human-written or
AI-drafted), that counts as evidence too, as does anything said in this conversation.

## 2. Gather the evidence from git
Skip this step if `git rev-parse` fails (no repository) or there are no commits: go to step 3 and ask with no
suggestions.

**First, leave out the template's own history.** The template comes with a demo video, and its commits are not this
video's work.
- If `git remote get-url origin` is the template itself (`…/animation-template`), this **is** the demo. Everything
  counts, and the template clause (step 3) applies.
- Otherwise, find the first commit in which `src/script/narration.js` no longer holds the demo script (the demo's last
  clip says "then replace these scenes"):
  ```
  git log --reverse --format=%h -- src/script/narration.js
  git show <hash>:src/script/narration.js   # for each, until the demo line is gone
  ```
  That commit is where this video's own work begins: use `<hash>^..HEAD` below (all of history if it is the root
  commit). If the demo line is never gone, the video hasn't started yet: say so and stop. If the history is unclear
  (no such commit, or several videos made in one repository), list the candidates and ask the user where to start.

**Then count, per step**, all commits and those with an AI marker in their message (a `Co-Authored-By` trailer
naming Claude, Copilot, Gemini, ChatGPT, Cursor or another AI tool, or "Generated with …"):
```
git log --format=%h <range> -- <paths> | wc -l
git log -i -E --grep='co-authored-by:.*(claude|anthropic|copilot|gemini|gpt|openai|cursor|codeium)|generated with' --format=%h <range> -- <paths> | wc -l
```
| Step | Paths |
|---|---|
| script | `TRANSCRIPT.md` `src/script/narration.js` |
| visuals and animation | `src/scenes` |
| artwork | `assets/images` (and any other picture folder the scenes load from; not fonts or music) |

If there are no pictures at all, artwork is "none made with AI" without asking.

Also note the tool names the trailers give (Claude Opus, Copilot and so on), for naming the tool in the credit.

**Two things git doesn't hold**, so look on disk:
- Voice: takes in `audio/takes/` were recorded by a person on the record page, unless the user says they used a
  synthetic voice. No takes yet: the video is silent so far, and the credit says nothing about a voice.
- Timing: files in `audio/timings/` mean the word timings, and so the captions and cue times, came from Whisper
  speech recognition (`npm run align`). It writes no content.

What the evidence can't tell you: an AI marker shows AI took part in a commit, not how much. A commit with no marker is
not proof that no AI was used (another tool, or a chat in a browser). Say so when you present it.

## 3. Ask about each step
Use AskUserQuestion: one question for each of script, visuals and animation, voice, and artwork. Put the level the
evidence suggests first, marked "(Suggested)", with the evidence in its description, for example "9 of 11 commits
that changed the script are co-authored by Claude". With no evidence, mark nothing as suggested.

Script, and visuals and animation:
- **No AI**: a person wrote and made it.
- **AI-assisted**: a person wrote it; AI suggested edits or checked it.
- **AI-drafted**: AI drafted it; a person directed, edited and checked it.
- **AI-generated**: AI made it; a person only checked it.

Voice: **recorded by a person** / **recorded by a person, cleaned up with AI** / **AI-generated voice** /
**no voice yet**. (The template's own voice polish is ordinary audio filtering, not AI.)

Artwork (pictures, illustrations, photos): **none made with AI** / **edited with AI** / **made with AI**.

Then a second AskUserQuestion:
- **Human voice:** when the voice was recorded by a person, say so ("Voice recorded by a person")? Yes / no. Suggest
  yes: viewers can't tell a recorded voice from a synthetic one, so it is worth saying. Ask even when no other step
  used AI. If the voice is AI-generated or AI-enhanced, the credit always says so, and this question isn't asked.
- **Template clause:** add "Made with an animation template built with AI help"? Yes / no. Suggest yes for the demo,
  and leave it unmarked otherwise.
- **Captions:** mention that the caption and cue timing came from speech recognition (Whisper)? Only when
  `audio/timings/` has files.
- **Who:** how to name the person in the credit: "a person" (the default), "the author", or a name or organisation the
  user types. Never put a name in from git or anywhere else without the user choosing it.

## 4. Write the line
- Start with "AI use:". Group the steps that share a level into one clause. Name the tool ("Claude (Anthropic)").
  Say what the person did ("edited and checked by a person").
- Plain British English. No hedging, no marketing, no "proudly". Keep it to 160 characters or fewer, so it fits on two
  lines in 16:9 and four in 9:16; 220 at most.
- With no AI at any step: "AI use: none." Add the template clause only if the user asked for it.
- Add "Voice recorded by a person." (or the chosen name) only if the user chose to mention the human voice.

Examples:
- "AI use: script, storyboard and animation code drafted with Claude (Anthropic), then edited and checked by a person.
  Voice recorded by a person."
- "AI use: script written by a person. Visuals and animation code drafted with Claude (Anthropic) and checked by a
  person."
- "AI use: none. Voice recorded by a person."
- "AI use: none. Made with an animation template built with AI help."

Offer two or three wordings with AskUserQuestion (a shorter and a fuller one), and let the user choose or edit.

## 5. Save
In `project.config.js`, set `aiCredit` to the chosen line and `aiUse` to the answers:
```js
aiUse: { script: 'drafted', visuals: 'drafted', voice: 'person', sayVoice: true, artwork: 'none', template: false, captions: true, who: 'a person' },
```
Values: script and visuals are `none` | `assisted` | `drafted` | `generated`; voice is `person` | `enhanced` |
`synthetic` | `silent`; sayVoice is whether to mention a human voice; artwork is `none` | `edited` | `generated`. Edit nothing else.

## 6. Check and report
- `npm run status` shows the new "AI credit" line.
- `npm run frames -- --scene <the last scene's number>`. On each contact sheet, look at the stills after the closing
  scene's last cue, in every brand and format. Check that the credits are readable, don't overlap the logo, the
  brand's bottom band or the captions, and that no warning says the closing scene doesn't draw them. If they don't
  fit, change the closing scene's layout (the build-scenes skill), never the wording alone.

Report:
- the line;
- the evidence it rests on;
- that the line is also on the page `npm run site` makes;
- that it should go in the video's description or post, beside the music credit, wherever the video is shared.
