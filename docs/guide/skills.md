# Working with Claude

The workflow is built into Claude Code **skills** in [.claude/skills/](https://github.com/hsma-tools/animation-template/tree/main/.claude/skills), so every project made from the template has them. Claude uses one when your request fits ("draft the script from BACKGROUND.md", "reword the second line of scene 2"), or you can type its name, such as `/storyboard`.

| Skill | What it does | Stops for your review? |
|---|---|---|
| `/script` | Writes the script or takes in yours, split into clips with cue markers, and a fact-check list. It won't run once takes exist | Yes |
| `/storyboard` | Notes what appears at each cue in `TRANSCRIPT.md`, picks each scene's background role, and makes placeholder scenes for a rough preview. Proposes two or three [openings](../start/design#openings-and-motion-feel) and a motion feel for you to choose from, and builds the opening. Asks whether you need a vertical version | Yes |
| `/build-scenes` | Builds the scenes from the storyboard, or changes them later, checking each one | Yes |
| `/change-wording` | Changes the words while keeping as many recordings valid as possible, then lists the clips to re-record and the change in running time | No |
| `/make-brand` | Makes a brand from your colours, fonts, logo and guidelines, in your [brand pack](./brands#the-brand-pack) or in the project. Checks the font licences and the contrast, and takes stills in every background mode | Yes |
| `/check-scene` | Takes stills of a scene in every brand and background, looks at them, and checks the scene file against the rules | No |
| `/ai-credit` | Writes the "AI use" line at the end of the video, from the project's history and your answers about how much a person did at each step (script, pictures, voice, artwork) | No, but it asks you the questions and lets you choose the wording |
| `/add-format` | Gives an existing animation its [vertical version](./vertical), or a vertical one its 16:9 version, without changing the existing one | Yes, after the plan and after the build |

At each stop, Claude finishes and waits for you to approve or change the result before the next stage. Typing the next stage's command is the approval, so you can start it in a new chat (`/clear`): each stage reads what it needs from the project's files, and a fresh chat is quicker and uses less of your plan. Put anything Claude should remember for the whole video in `BACKGROUND.md`. The rules Claude follows are in [CLAUDE.md](https://github.com/hsma-tools/animation-template/blob/main/CLAUDE.md); the skills say when to apply which.

## What Claude won't do unless you ask

- Delete, move or edit anything in `audio/`: your recordings.
- Render the whole video (it renders single scenes to check them).
- Commit or publish your work.

## Asking well

- **Say what you see and what you want**, not how to do it: "the list is hard to read on the paper background", "the number should land as I say *four*".
- **Name the scene or clip** if you can: "scene 3", "the line about waiting lists".
- **Ask to see it:** "show me stills of scene 2 in every brand".
- **Ask what's left:** "which clips still need recording, and how long is it now?"
