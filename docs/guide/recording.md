# Recording

You record the narration yourself, one clip at a time, on the record page. The animation then re-times itself around what you said.

## The record page

Open `/record.html` (the **● Record** button on the preview) while the preview is running. Click **Enable microphone**, allow it when the browser asks, and pick a microphone. The level meter should reach the top of the green when you speak.

The list on the left shows each clip: **●** recorded, **⚠** stale (its words changed since), **○** not recorded. Tick **Only clips needing recording** to see what's left.

| Key | What it does |
|---|---|
| **R** | Start recording (after a countdown), or stop |
| **Space** | Listen to the take |
| **K** | Keep the take |
| **Backspace** | Throw the take away and start again straight from the countdown |
| **Esc** | Discard the take |
| **P** | Play the animation around this clip |
| **E** | Edit the clip's wording (see below) |
| **↑ / ↓** | Previous or next clip |
| **N** | Next clip that needs recording |

**Trim silence** and **Level-match** (on by default) tidy the take before it's saved.

A kept take is saved at once to `audio/takes/<clip>/`, then timed word by word in the background. The preview updates by itself, so it's safe to switch to it at any time. Only a take you haven't kept is lost if you leave the page, and the page warns you first.

Older takes are kept. Under **Takes for this clip**, click one to make it the one used.

## Getting a good sound

- A quiet, soft-furnished room. Curtains, sofas and bookshelves help; bare walls and kitchens echo.
- The microphone a hand's width from your mouth, a little to one side.
- Read each clip through once before recording. If a line is hard to say, change it (below).
- Leave a second of quiet at the start and end. **Trim silence** removes it.
- Keep the same distance and voice for every clip, since they play one after another.

The takes get a light [voice polish](./voice) as they play; the record page plays them raw.

## Fixing the words while you record

If a line is awkward to say, press **E** (or **✎ Edit wording**), change the words and press **Ctrl+Enter**. The clip is rewritten in both `narration.js` and `TRANSCRIPT.md`, and the page reloads on the same clip.

- You can move `[[cue]]` markers in the box, but not add, remove or rename them, because scenes use them by name. Ask Claude for those changes.
- Changing the words makes that clip's takes **stale**. Moving a cue or changing punctuation doesn't.

**You said it differently and liked it?** Keep the take, fix the script to match what you said, then press **Says the current words** on that take, so it isn't marked stale. The **Alignment** panel shows any word the script and the take still disagree on.

::: tip Ask Claude · /change-wording
For anything the box can't do (adding, removing or renaming a cue, splitting a clip, a bigger rewrite), ask Claude. `/change-wording` keeps as many takes valid as it can and lists what to record again.
:::

## Recording in other software

Put the file in `audio/takes/<clip-id>/` (for example `audio/takes/s02-c1/take1.wav`), then reload the page and run `npm run align`. Files added by hand aren't noticed by themselves.

Use WAV if you can: `npm run status` can only estimate the length of other formats.

## Checking

```sh
npm run status
```

lists every clip (recorded, stale or missing), any word Whisper heard differently from the script, and the running time against your target.
