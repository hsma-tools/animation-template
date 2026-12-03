# Set up and write a scene

::: tip Read Make a video with Claude first
Most of the time, the quickest way to make a video, even for a programmer, is to describe what you want to Claude and review what it does. Its skills already know the scene rules, check every brand and keep your recordings valid. So start with [Make a video with Claude](./with-claude) for the workflow, then come back here.

This page is the extra context: running the template on your own computer, how the timing works underneath, and writing a scene by hand. That helps you review Claude's changes, make small fixes yourself, or work without Claude.
:::

This guide is for you if you can program but haven't used Node. You'll install the template on your own computer, see how the timing works, and write a scene by hand. Expect about an hour.

If you'd rather not install anything, the same project runs in a GitHub Codespace: see [Make a video with Claude](./with-claude#_1-open-your-own-copy), then come back to [the tutorial](#write-your-first-scene).

## What you need

| Needed | For | Notes |
|---|---|---|
| [git](https://git-scm.com/) | Getting and saving the project | |
| [Node.js](https://nodejs.org/) **22.12 or later** | Everything (`npm` comes with it) | `node --version` to check |
| [Python 3](https://www.python.org/) with `venv` | Word timing (faster-whisper) | Only needed once you record |
| Chrome or Edge (Chromium on Linux) | Rendering videos and stills | Found in its usual place, or pass `--browser <path>` |

You don't need ffmpeg: `npm install` brings its own copy.

::: details Installing them
- **Windows:**
  - Install Node's LTS installer from nodejs.org.
  - Install Python from python.org, ticking **Add python.exe to PATH**. The Microsoft Store's `python` stub doesn't work.
  - Install Git for Windows.
  - If PowerShell says running scripts is disabled, type `npm.cmd` in place of `npm`, or use Git Bash.
- **macOS:** `brew install node python git`, plus Chrome or Edge.
- **Debian or Ubuntu:** Node 22 from [NodeSource](https://github.com/nodesource/distributions) or `nvm`, then `sudo apt install python3-venv git chromium`. On Ubuntu, Chromium comes as a snap, which may not work for rendering: if it doesn't, install Google Chrome.
:::

## Node, for people who know other languages

| Node | Roughly like | Here |
|---|---|---|
| **npm** | pip, Maven | Installs libraries and runs the project's commands |
| `package.json` | `pyproject.toml`, `pom.xml` | Lists the libraries, and the commands under `scripts` |
| `node_modules/` | a virtualenv's `site-packages` | Where `npm install` puts the libraries. Never edit or commit it |
| `npm run <name>` | `make <name>` | Runs one of the `scripts`: `npm run dev`, `npm run render`… |
| **Vite** | a development web server | `npm run dev`. It serves the pages and reloads them when you save a file |
| ES modules | Python imports | `import { x } from './file.js'`. Paths are relative and include `.js` |

**The lone `--`.** Options for the tool go after `--`, as in `npm run render -- --scene 7`. Without it, npm keeps the options for itself and they're silently ignored.

**Long-running commands.** `npm run dev` keeps running until you press **Ctrl+C**, so use a second terminal for other commands.

## Install

Make your own copy first. On GitHub, open the [template](https://github.com/hsma-tools/animation-template), choose **Use this template → Create a new repository**, and choose **Private**: your voice recordings will be committed to it.

```sh
git clone https://github.com/<you>/<your-project>.git
cd <your-project>
npm install             # the libraries, into node_modules/
npm run setup:align     # Python venv in .venv/ with faster-whisper, for word timing
npm run dev
```

Open the address `npm run dev` prints (normally http://localhost:5173). You should see the demo animation play, with the script below it and the words highlighted as they're spoken.

The Whisper model, about 150 MB, downloads the first time a take is timed.

## How it fits together

1. [src/script/narration.js](https://github.com/hsma-tools/animation-template/blob/main/src/script/narration.js) holds the script: scenes, each made of clips, with `[[cue]]` markers in the text.
2. A recording of a clip (a **take**) is saved in `audio/takes/`. Whisper finds when each word is said, into `audio/timings/`.
3. The layout turns the script, the takes' lengths and the word times into a start time for every clip and cue. Unrecorded clips are estimated from a speaking rate.
4. Each scene module in `src/scenes/` draws SVG and adds tweens to one paused [GSAP](https://gsap.com/docs/v3/) timeline, at its cues' times.
5. The preview plays that timeline in step with the audio. A render jumps the timeline to each frame's time in a headless browser, screenshots it, and has ffmpeg join the frames and mix the sound.

So the picture must be a pure function of time. [How timing works](../explain/how-it-works) goes further.

## Write your first scene

You'll add a scene with two cues: a heading, then a reason that pops in.

::: tip Ask Claude · /build-scenes
With Claude, `/build-scenes` does all five steps, and `/change-wording` the script part. Doing it once by hand shows you what it does, so you can review its changes.
:::

### 1. Add it to the script

In `src/script/narration.js`, add an entry to the `scenes` array, say at the top so it plays first. Scenes play in array order; the ids are names, not positions.

```js
{
  id: 's09',
  title: 'The idea',
  clips: [{ id: 's09-c1', text: '[[idea]]Here is the idea, [[proof]]and here is why it works.' }],
},
```

A `[[cue]]` fires on the word after it. Cue names must be unique across the whole script; reusing one is an error.

### 2. Write the module

Create `src/scenes/s09-idea.js`:

```js
import gsap from 'gsap';
import { group, text, centre } from '../engine/svg.js';
import { theme } from '../theme.js';
import { title, backdrop } from '../lib/devices.js';
import { fadeIn } from '../lib/anim.js';

export default {
  background: 'main',                 // the scene's background role
  tail: 0.6,                          // seconds after its last clip

  build(ctx) {
    const { root, tl, cue } = ctx;    // where to draw, the timeline, cue times
    backdrop(root, ctx);

    // The outer group sets the position; the animation moves what is inside it.
    const pos = group(root, { transform: 'translate(960, 420)' });
    const heading = title(pos, 'The idea', { size: 100 });
    fadeIn(tl, heading.g, cue('idea'), { y: 24 });   // when [[idea]] is reached

    const low = group(root, { transform: 'translate(960, 720)' });
    const why = group(low);
    text(why, 'Why it works', { size: 56, fill: theme.accent });

    // A tween of your own: set the starting state, then add it to the timeline.
    gsap.set(why, { scale: 0.6, opacity: 0, ...centre });
    tl.to(why, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.7)' }, cue('proof'));
  },
};
```

Things to notice:

- **Coordinates** are in a 1920×1080 frame, with (0, 0) top left.
- **`cue('idea')`** is the time, in seconds, when the word after `[[idea]]` is spoken. It changes every time you re-record, so you never write a time yourself.
- **Colours** come from `theme`, so the scene works in every brand.
- **Two groups.** `fadeIn` animates the element's `x` and `y`, which replaces a `translate` on that same element. So the position goes on an outer group and the animation on an inner one.
- **`tl.to(target, vars, time)`** is a GSAP tween placed at an absolute time on the timeline.

### 3. Register it

In [src/scenes/index.js](https://github.com/hsma-tools/animation-template/blob/main/src/scenes/index.js), import it and add it under the same id:

```js
import s09 from './s09-idea.js';
export const sceneModules = { /* the others, */ s09 };
```

A scene that isn't registered is blank. Also add the new line to `TRANSCRIPT.md`, the readable copy of the script.

### 4. Check it

::: tip Ask Claude · /check-scene
"Check scene s09": `/check-scene` runs these, looks at the stills and checks the file against the rules.
:::

```sh
npm run status                              # the script parses, cues are unique, and the runtime
npm run frames -- --scene 9 --brand demo    # stills after each cue, in out/frames/s09/
npm run render -- --scene 9                 # the scene as a video, in out/
```

`status` doesn't run `build()`, so a mistake in the scene only shows in the preview or in `frames`, as "Scene s09 error" in the picture. Open the contact sheet in `out/frames/s09/` and look at it.

`frames` without `--brand` takes stills in every installed brand and two background modes. Do that before you call a scene finished.

### 5. Record it and watch it move

Open `/record.html` from the preview (**● Record**), enable the microphone, select `s09-c1`, press **R**, read the line, press **R** again, then **K** to keep it. Within a few seconds the take is timed word by word, and the preview re-times: the heading now appears exactly as you say "Here", and the reason as you say "and".

Record it again, faster or slower, and watch both cues follow.

## Where next

- [Scenes reference](../reference/scenes): every option and `ctx` field, and the rules for scenes, with reasons.
- [Drawing helpers](../reference/helpers): cards, people, arrows, icons and motion.
- [Making the visuals wait](../guide/timing): when a picture needs longer than the words.
- [Commands](../reference/commands): every option of `render`, `frames` and the rest.
- [Credits](../guide/sharing#credits): set `aiCredit` in `project.config.js` to say how AI was used in making your video. It ends the video, with the music credit.
- [Troubleshooting](../reference/troubleshooting).
- Working with Claude: the [skills](../guide/skills) automate all of this, under the same rules.
