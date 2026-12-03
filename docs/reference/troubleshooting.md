# Troubleshooting

::: tip Ask Claude
Paste the error, or describe what you see, to Claude. It can read the terminal, run the checks and fix most of these for you.
:::

## Getting started

| Problem | What to do |
|---|---|
| The Codespace preview didn't open | Open the **Ports** tab and click the globe beside port 5173. If there's nothing there, run `npm run dev` |
| The preview stopped | In its terminal, **Ctrl+C**, then `npm run dev` |
| `npm install` or `npm run dev` complains about the Node version | Install Node 22.12 or later |
| PowerShell says running scripts is disabled | Type `npm.cmd` in place of `npm`, or use another terminal |
| The preview isn't at port 5173 | Something else is using it. Use the address `npm run dev` prints |
| An option seems to be ignored | Check for the `--` before it: `npm run frames -- --scene 7` |
| `git status` shows `modified: brands`, but you changed nothing | The brand pack is on a different commit than the project records. Not unsaved work. See [Keeping the pack up to date](../guide/brands#keeping-the-pack-up-to-date) to take up the newer pack, or to bring `brands/` back in line |
| Cloning or opening a Codespace fails on `brands` ("Direct fetching of that commit failed", `not our ref`, `reference is not a tree`) | The project records a pack commit that was never pushed. Whoever made it pushes the brand pack: see [Changing a brand from inside a project](../guide/brands#keeping-the-pack-up-to-date) |

## Word timing

| Problem | What to do |
|---|---|
| `npm run setup:align` can't run Python, or Windows opens the Microsoft Store | Install Python from python.org with **Add python.exe to PATH**, then open a new terminal |
| `npm run setup:align` fails part-way | Delete the `.venv/` folder and run it again. On Debian or Ubuntu, `sudo apt install python3-venv` first |
| The preview says "alignment not set up" | Run `npm run setup:align`. Until then, cues are placed by estimate |
| A cue lands on the wrong word | `npm run status` lists words Whisper heard differently. Try `npm run align -- <clip> --model small.en` |
| A file dropped into `audio/takes/` isn't picked up | Reload the page and run `npm run align` |

## Recording

| Problem | What to do |
|---|---|
| The record page hears nothing | Allow the microphone (the icon at the left of the address bar), and pick the right one in the list. In a Codespace, use the preview in a normal browser tab |
| A clip shows **⚠ stale** | Its words changed after you recorded it. Record it again, or press **Says the current words** on a take if what you said matches the new words |
| "Could not reach the dev server" | `npm run dev` isn't running: start it, and reload |

## Scenes

| Problem | What to do |
|---|---|
| "Scene sNN error" in the picture | The scene's `build()` threw: read the message. `npm run status` doesn't run `build()`, so check in the preview or with `npm run frames` |
| A new scene is blank | Register it in `src/scenes/index.js` under the id used in `narration.js` |
| A warning about an unknown cue on the preview's bottom line | A `cue('…')` in the scene doesn't match any `[[marker]]` in the script |
| "Cue … is used in both …" | Cue names must be unique across the whole script |
| A picture shows as broken | Its path was built from a variable. Write it out in full: see [Rules for scenes](./scenes#rules-for-scenes) |
| Something jumps back to the corner when it fades in | `fadeIn` replaced the element's `translate`. Position an outer group and animate an inner one |
| The preview and the render differ | Something isn't seekable: `Math.random()`, `tl.call`, timers or CSS animation. See [Rules for scenes](./scenes#rules-for-scenes) |
| A scene works in one brand but not another | Use `theme` colours and the devices, never fixed colours. Check with `npm run frames -- --scene N` |
| `npm run status` fails with an import error after adding artwork | Scenes must load in plain Node: put SVG contents in a `.js` file (see [Your own artwork](../guide/artwork#with-parts-that-move)) |

## Rendering and publishing

| Problem | What to do |
|---|---|
| "No Chrome/Edge found" | Pass `-- --browser "<path>"`, or set `ANIM_BROWSER` to that path (PowerShell: `$env:ANIM_BROWSER = 'C:\path\chrome.exe'`; macOS and Linux: `export ANIM_BROWSER=/path/chrome`) |
| `npm run frames` stopped part-way | A scene file was saved while it ran. Run it again |
| `npm run site` says a file is missing | Render the full video first, as it says. See [Vertical first](../guide/vertical#vertical-first) for vertical projects |
| Captions don't show on the web page opened from disk | Use `npm run site:preview`: browsers won't load captions from a `file://` page |
