# Animation template

A template for explainer animations whose timing is set by the recorded voice-over. Re-record a line and everything after it moves to fit. Nothing is timed by hand in seconds. Each animation can be drawn in any of several brand styles, and the same scenes work in all of them. The template has two open demo styles built in; organisations' own brands come from a separate, private [brand pack](#brand-pack).

![The preview playing the demo animation, switching live between the Slate and Paper brands and between background modes, with the narration's words highlighted below as they are spoken](https://github.com/user-attachments/assets/83605e88-8044-4679-8471-dec5a7ca2169)

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/hsma-tools/animation-template?quickstart=1)

**Try it with nothing installed:** the button opens the template in your browser. See [Try it in your browser](#try-it-in-your-browser).

**Where to start:**

| If you... | Read |
|---|---|
| don't write code, and want to make a video by asking for what you want | [Words used here](#words-used-here), then [Your first animation, with Claude](#your-first-animation-with-claude) and [Recording](#recording). That is enough to make a video |
| can program, but are new to Node | [Words used here](#words-used-here), [Start a new animation](#start-a-new-animation), [Setup](#setup-once), [Day to day](#day-to-day), [How it works](#how-it-works), [Making the visuals wait](#making-the-visuals-wait), [Recording](#recording), [Troubleshooting](#troubleshooting) |
| want to design how it looks and moves | [Canvas and limits](#canvas-and-limits), [Making the visuals wait](#making-the-visuals-wait), [Brand styles](#brand-styles), [Vertical version](#vertical-version-optional) |

## Where the method comes from

The approach comes from Hadley Wickham, in the section ["How can you avoid slop?"](https://substack.hadley.nz/i/221787545/how-can-you-avoid-slop) of his article ["What is slop?"](https://substack.hadley.nz/p/what-is-slop) (*AI for data science*, October 2026). Instead of giving the AI one broad prompt to produce the whole video, he works in stages, with a human review at each:

1. The AI reads the source material and prepares a content overview, then stops for human review.
2. Next, it plans the storyboard and presents that for human review.
3. The human chooses the visual style, rather than accepting the default AI look.
4. The human records their own voice instead of using text-to-speech. Doing so forces engagement with the material, and a browser-based recording studio, built with Claude, makes re-recording quick.

This template adapts that workflow, keeping the human review points and the human voice:

1. **Script.** The transcript is either written entirely by a human, or drafted with AI help. Either way the AI stops here for human review and approval.
2. **Storyboard.** The AI plans what appears on screen at each cue and sets up placeholder scenes, so the preview plays an animatic at estimated timing. It stops again for review, before any scene is built.
3. **Animation.** The AI builds the scenes from the approved storyboard and checks each one in every brand. There is still no audio, so the preview runs on estimated timing.
4. **Review and tweak.** The work pauses so the human can adjust the visuals and the style.
5. **Recording.** The human records the narration themselves, in `/record.html`. The recorded voice-over sets the timing. Hearing the words aloud often prompts further changes to the script, and changes continue while recording. A clip whose words change shows as stale and needs re-recording, while moving a cue doesn't. Recordings made in other software also work: drop the file into `audio/takes/<clip-id>/`.

## Words used here

| Word | Meaning |
|---|---|
| **Scene** | One section of the video, with its own picture |
| **Clip** | A line or few lines of the script, recorded in one go. Each scene has one or more |
| **Take** | One recording of a clip. You can make several and choose between them |
| **Cue** | A marker in the script, like `[[logo]]`, saying "show this when I reach this word" |
| **Hold** | A pause added so a picture has time to be seen |
| **Stale** | A take whose clip has had its words changed since, so it needs recording again |
| **Word timing** (alignment) | Working out when each word is said in a take, so cues land on it |
| **Preview** | The page that plays the animation as it stands |
| **Animatic** | A rough preview with notes in place of the finished pictures |
| **Render** | Making the video file |
| **Brand** | A set of colours, fonts, logos and shapes. The same animation can wear any of them |
| **Slug** | The short name used for output files |
| **Repository** (repo) | The project's folder, with its history, as stored on GitHub |
| **Codespace** | A computer in GitHub's cloud that runs the project in your browser |
| **Terminal** | The panel where you type commands, such as `npm run dev` |
| **Commit** and **push** | Save a version of the project, and copy it to GitHub |
| **`.mp4`** and **`.srt`** | The video file, and the subtitle file that goes with it |

## Try it in your browser

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/hsma-tools/animation-template?quickstart=1)

A GitHub Codespace runs the whole template in the cloud, so there's nothing to install. All you need is a GitHub account.

- The first start can take several minutes while Chromium, the npm packages and the word-timing tool install. Wait until the list of files on the left has filled in before doing anything. After that the preview opens in a new browser tab (if your browser blocks it, open the **Ports** tab at the bottom of the window and click the globe beside port 5173). The record page is at `/record.html` on the same address. Allow the microphone when the browser asks.
- Commands such as `npm run status` are typed in the **terminal**, the panel at the bottom of the window (**Terminal → New Terminal** opens another). If the preview has stopped, `npm run dev` starts it again, and **Ctrl+C** stops it.
- Claude Code is installed. Run `claude` in the terminal, or use the Claude panel, and sign in with your own account. Then try `/script`.
- Only the two demo brands are available. If you can read the brand pack, `git submodule update --init brands` adds it.
- The sample music track plays under the preview. Its credit is in [assets/music/README.md](assets/music/README.md).
- `npm run frames` runs at a normal speed. `npm run render` is slow on the default 2-core machine.
- A Codespace uses your personal free monthly allowance of Codespaces hours, so stop it when you're not using it (it also stops by itself after a while) and delete it when you're done.
- Your work exists only inside the Codespace until you push it. To keep a project, start from **Use this template → Open in a codespace**, which lets you publish it to a repository of your own later. Or create your repository first and open a Codespace on it. **Either way, make the repository private**: your voice recordings are saved in it.

## Your first animation, with Claude

You don't need to write any code: you describe what you want, Claude edits the files, and you review the result. You need a GitHub account, and a Claude account that includes Claude Code (a paid plan, or paid API credit).

**Before you start: where your words and voice go.** In a Codespace, your recordings are made, stored and timed on GitHub's computers, and what you give Claude is sent to Claude. Kept takes become part of the project's history when you save it, where they stay even if deleted later. Check that this fits your organisation's rules, and get the agreement of anyone whose voice you record.

1. **Open your own copy.** Choose **Use this template → Open in a codespace** at the top of the repository page, then start Claude (the Claude panel, or `claude` in the terminal).
2. **Give it the background.** Paste your notes to Claude, or replace the text of [BACKGROUND.md](BACKGROUND.md) with them. Say who the video is for, what to call it (the title shown on screen) and how long it should be.
3. **Script.** Type `/script`. Read the draft in [TRANSCRIPT.md](TRANSCRIPT.md), check the facts, and ask for changes until you're happy.
4. **Storyboard.** Type `/storyboard`. The preview then plays a rough version, with notes where the pictures will go.
5. **Pictures.** Type `/build-scenes`. Watch the preview and ask for changes in plain words ("make the crowd appear later", "hold that number longer").
6. **Your look.** The demo brand has no logo. Give Claude your logo, colours and fonts and ask it to [make a brand](#make-a-brand-of-your-own), or use your organisation's [brand pack](#brand-pack) if you have access. Check that you may use the fonts this way.
7. **Your voice.** [Record](#recording) each clip. The animation re-times itself around what you say.
8. **Render.** Ask Claude to render the video. You get an `.mp4` and an `.srt` in the `out/` folder. Rendering is slow in a small Codespace. The subtitles are not part of the 16:9 picture: for social media, ask for a version with the captions drawn in, or a [vertical version](#vertical-version-optional).
9. **Download it.** In the list of files on the left, open `out/`, right-click the video and choose **Download**; do the same for the `.srt`. The `out/` folder is **not** saved with your project, so do this before you delete the Codespace.
10. **Credit the music.** The sample track must be credited wherever the video appears, so paste this into the post or description:

    > "Spark Of Inspiration" by Shane Ivers (https://www.silvermansound.com), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Edited and mixed under the narration.

    Then upload the video wherever you usually would. [Publishing it as a web page](#publishing-to-github-pages) is optional and more technical.
11. **Save your work**, at the end of each session and especially after recording. Ask Claude to commit it and publish it to a **private** repository, or use the **Source Control** panel on the left, and check that the repository says **Private**. Until you do, it exists only in the Codespace, and GitHub deletes Codespaces that are left unused (after 30 days, unless your settings say otherwise).

Claude stops after steps 3, 4 and 5 and waits for you.

## Start a new animation

1. On GitHub, use this repository as a template (**Use this template → Create a new repository**), choose **Private** (your raw voice recordings in `audio/` are committed to it), then clone it.
2. `npm install`, and `npm run setup:align` once for word timing.
3. Edit [project.config.js](project.config.js): the title, file name (`slug`), default brand, target runtime, and `formats` if you want a [vertical version](#vertical-version-optional).
4. Replace the demo script in [src/script/narration.js](src/script/narration.js) and the demo scenes in [src/scenes/](src/scenes/) (register each in `src/scenes/index.js`). Keep [TRANSCRIPT.md](TRANSCRIPT.md) in step with the wording.
5. Put the project's background in [BACKGROUND.md](BACKGROUND.md).
6. If you have access to a brand pack, add it at `brands/` (see [Brand pack](#brand-pack)), and set `brand` in `project.config.js` to one of its brands.

With Claude, you can ask for steps 3 to 5 instead of editing the files yourself.

`npm run dev` shows the demo straight away, with estimated timing and no recordings. The demo has eight scenes, including people, a queue, a call, a quote and a list.

## Setup (once)

A Codespace (see [Try it in your browser](#try-it-in-your-browser)) runs all of this for you. On your own computer you need:

| Needed | For | Notes |
|---|---|---|
| [git](https://git-scm.com/) | Getting and saving the project | |
| [Node.js](https://nodejs.org/) 22.12 or later | Everything (`npm` comes with it) | The Codespace uses Node 22 |
| [Python 3](https://www.python.org/) with `venv` | Word timing | Setup runs `python` on Windows and `python3` elsewhere. On Windows, tick "Add python.exe to PATH" when installing |
| Chrome or Edge (or Chromium on Linux) | `npm run render` and `npm run frames` | Found in its usual place. Otherwise pass `--browser <path>` or set `ANIM_BROWSER` |

You don't need to install ffmpeg: `npm install` brings its own copy.

If Node is new to you: **npm** is its package manager, roughly `pip` or Maven. [package.json](package.json) lists the project's libraries and its commands (`npm run <name>`), and `npm install` downloads the libraries into `node_modules/`. **Vite** is the local web server behind `npm run dev`; it reloads the page when you save a file.

```
git clone <your-project-url>
cd <your-project-folder>
npm install             # download the libraries
npm run setup:align     # local Whisper for word timing (Python venv in .venv/)
npm run dev             # then open the address it prints
```

The Whisper model (about 150 MB) downloads the first time a take is timed.

## Day to day

Run these in the project folder. The lone `--` in `npm run render -- --scene 7` matters: it hands what follows to the tool, and without it npm keeps the options for itself. `npm run dev` keeps running until you press **Ctrl+C**, so use a second terminal for other commands.

| Command | What it does |
|---|---|
| `npm run dev` | Preview at http://localhost:5173, and record mode at `/record.html` |
| `npm run status` | Clips still to record or re-record, misreads, and the runtime |
| `npm run align` | Re-run word timing by hand. While `npm run dev` is running it happens by itself, after a take is saved or the script changes |
| `npm run render` | `out/<slug>.mp4` and `out/<slug>.srt`. Add `-- --scene 7` to render one scene, `-- --brand <name>` for another style (the file gets `-<name>` in its name), `-- --format portrait` for the [vertical version](#vertical-version-optional), `-- --from 20 --to 30` for a few seconds of it (times in seconds; `--out <file>` names the output), or `-- --audio-only` for just the sound (a `.wav`, which takes only seconds to make) |
| `npm run frames -- --scene 7` | Stills of one scene, a little over a second after each cue and one near its end (so they don't show the motion), in every installed brand and in the project's and `mixed` background modes, with a labelled contact sheet for each in `out/frames/s07/`. Much quicker than a render for checking a scene (`--brand`, `--bg`, `--format` and `--scene all` narrow or widen it). With a vertical version, it covers both formats |
| `npm run site` | Package the last full render as a web page in `site/`, ready for GitHub Pages (`-- --brand <name>` packages that brand's render). See [Publishing to GitHub Pages](#publishing-to-github-pages) |
| `npm run site:preview` | Serve `site/` at http://localhost:4174 to check it |
| `npm run brands` | Look for the brand pack in `brands/` again. `npm install`, `dev`, `status`, `render`, `frames` and `site` do this by themselves, so it's rarely needed |
| `npm run icon -- add school` | Add a Google Material icon (also `list`, `search <text>`) |

## Working with Claude

The workflow above is built into Claude Code skills in [.claude/skills/](.claude/skills/), so it comes with every project made from this template. Claude uses them when a request fits (for example "draft the script from BACKGROUND.md" or "reword the second line of scene 2"), or you can type the name, such as `/storyboard`.

| Skill | What it does | Stops for review? |
|---|---|---|
| `/script` | Writes or takes in the script, split into clips with cue markers, and a fact-check list. It won't run once takes exist | Yes |
| `/storyboard` | Notes what appears at each cue in TRANSCRIPT.md, picks each scene's background role, and makes placeholder scenes for the animatic | Yes |
| `/build-scenes` | Builds the scenes from the storyboard, or changes them later, checking each one | Yes |
| `/change-wording` | Changes the words while keeping as many takes valid as possible, then lists the clips to re-record and the runtime change | No |
| `/check-scene` | Takes stills with `npm run frames`, looks at every brand and mode, and checks the scene file against the rules | No |
| `/add-format` | Gives an existing animation its [vertical version](#vertical-version-optional) (or a vertical one its 16:9 version): plans each scene's new layout, then builds them without changing the existing version | Yes, after the plan and after the build |

At each stop, Claude finishes its turn and waits for you to approve or change the result before going on to the next stage. The rules themselves stay in [CLAUDE.md](CLAUDE.md); the skills say when to apply which.

## Recording

Open `/record.html` (the **● Record** button on the preview) while `npm run dev` is running, click **Enable microphone**, and pick a clip. Read it from the teleprompter.

| Key | What it does |
|---|---|
| **R** | Start or stop recording |
| **Space** | Listen to the take |
| **P** | Play the animation around this clip |
| **K** | Keep the take |
| **Backspace** | Throw the take away and start again straight from the countdown |
| **Esc** | Discard the take |
| **E** | [Edit the clip's wording](#changing-the-wording) |
| **↑ / ↓** | Previous or next clip |
| **N** | Next clip that needs recording |

Tick **Only clips needing recording** to see what is left. A kept take is saved to `audio/takes/<clip>/` at once, timed word by word, and the preview updates by itself. Older takes are kept, and you can switch back to one on the record page. Only a take you haven't kept is lost if you leave the page; the page warns you first.

You can also record in other software: drop a file into `audio/takes/<clip-id>/`, then reload the page and run `npm run align` (files added by hand aren't noticed by themselves). WAV is best: `npm run status` can only estimate the length of other formats.

## Changing the wording

1. Edit [src/script/narration.js](src/script/narration.js). This is the copy the tools read: the clips, `[[cue]]` markers and timing all come from it. [TRANSCRIPT.md](TRANSCRIPT.md) is the version for people to read, with the on-screen notes and the fact-check list. Make the same wording change there too, so the two stay in step.
2. Any clip whose words changed shows **⚠ stale** in the preview, the record page and `npm run status`. Moving a `[[cue]]` or changing punctuation does not.
3. [Record](#recording) those clips again.

**Small fixes while recording.** If a line is awkward to say, press **E** (or **✎ Edit wording** on the teleprompter) on `/record.html`, change the words and press **Ctrl+Enter**. The clip is rewritten in both `narration.js` and `TRANSCRIPT.md`, and the page reloads on the same clip. You can move `[[cue]]` markers in the box, but not add, remove or rename them, because scenes use them by name; ask Claude for those changes. If you said a line differently and liked it, keep the take, fix the script to match, then press **Says the current words** on that take so it isn't marked stale. The Alignment panel shows any word the script and the take still disagree on.

## How it works

1. [src/script/narration.js](src/script/narration.js) holds the script, as scenes made of clips, with `[[cue]]` markers in the text.
2. Each take is timed word by word on the computer running the project (in a Codespace, GitHub's) (faster-whisper, in `tools/align.py`), into `audio/timings/`.
3. [src/engine/layout.js](src/engine/layout.js) turns the script, take lengths and word times into a start time for every clip and cue. A clip with no take gets an estimate from `wpm`; a take with no word timing places its cues in proportion to the text.
4. [src/engine/stage.js](src/engine/stage.js) calls each scene's `build()`, which draws SVG and adds tweens to one paused [GSAP](https://gsap.com/) timeline.
5. The preview plays that timeline against the audio. A render instead jumps to each frame's time in a headless browser, takes a screenshot, and has ffmpeg join the frames and mix the sound.

So the picture must be a pure function of time, which is where most of the rules for scenes come from.

## Making the visuals wait

Each scene in [src/scenes/](src/scenes/) animates at `cue('name')`. The cue names come from the `[[name]]` markers in the script.

When a visual needs more time than the narration gives it, add a hold, for example `holds: { why: 2.0 }`. That keeps at least 2 seconds after the `why` cue before the next clip starts. The narration waits; the visual is never cut short. Scenes also take `lead`, `tail` and `minDuration`.

[s01-title.js](src/scenes/s01-title.js) is the pattern the other scenes follow. The helpers are in [src/lib/](src/lib/): [devices.js](src/lib/devices.js) (brand-aware cards, rules, headings, terminals and people, each drawn in the brand's own way), [shapes.js](src/lib/shapes.js) (generic drawings), [icons.js](src/lib/icons.js), [logos.js](src/lib/logos.js), [anim.js](src/lib/anim.js) (short animation idioms) and [placeholder.js](src/lib/placeholder.js) for sketching a new scene at its cues.

### Writing a scene

A new scene takes three steps. Here is a scene `s09` with one clip and two cues.

**1. Add it to the script**, in the `scenes` array in [src/script/narration.js](src/script/narration.js). Scenes play in array order. Cue names must be new: reusing one is an error.

```js
{
  id: 's09',
  title: 'The idea',
  clips: [{ id: 's09-c1', text: '[[idea]]Here is the idea, [[proof]]and here is why it works.' }],
},
```

**2. Write the module**, `src/scenes/s09-idea.js`:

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

**3. Register it** in [src/scenes/index.js](src/scenes/index.js), under the same id:

```js
import s09 from './s09-idea.js';
export const sceneModules = { /* the others, */ s09 };
```

`fadeIn(tl, target, time)` and `fadeOut` take the timeline, what to move and when. `fadeIn` sets the target's `x` and `y`, which replaces a `translate` on that same element: that is why the position goes on an outer group.

To sketch a scene before building it, make the whole module a placeholder, with one note per cue:

```js
import { placeholder } from '../lib/placeholder.js';
export default placeholder({ notes: { idea: 'The heading appears', proof: 'The reason pops in' } });
```

[s01-title.js](src/scenes/s01-title.js) and the other demo scenes show more.

### Rules for scenes

| Rule | Why, and what to do instead |
|---|---|
| Time everything from `cue('name', offset)`, never fixed seconds | A new take moves every time. For another timing point, add a `[[marker]]` |
| Only tweens that can be jumped to: `tl.to`, `tl.set`, and `tl.fromTo` with `immediateRender: false`. No `tl.call` or timers | A render jumps to each frame, so nothing may depend on having played up to it |
| No `Math.random()` | Frames must repeat exactly. Use `seeded()` from `shapes.js` |
| Colours and fonts only from `theme`, read inside `build()` | The scene has to work in every brand, and the brand can change while the preview is open |
| Write image paths out in full: `new URL('../../assets/x.png', import.meta.url).href` | Vite can't resolve a path built from a variable, and the picture silently breaks |

### What there is to draw with

| From | Helpers |
|---|---|
| [devices.js](src/lib/devices.js), drawn the brand's way | `card`, `rule`, `title`, `label`, `node`, `backdrop`, `terminal`, `nameCard`, `gradientDevice`, `person`, `bust`, `walk`, `glows` |
| [anim.js](src/lib/anim.js), motion | `fadeIn`, `popIn`, `flipIn`, `drawIn`, `arrowIn`, `fadeOut`, `steps`, `repeatsFor` |
| [shapes.js](src/lib/shapes.js), generic drawings | including `arrow`, `tick`, `strike`, `pill`, `panel`, `bubble`, `crowd`, `waveform`, `videoFrame`, `laptop`, `chartCard`, `slider`, `tank`, `drawable`, `seeded` |
| [svg.js](src/engine/svg.js), raw SVG | `el`, `group`, `text`, `wrapLines` |
| [stack.js](src/lib/stack.js), vertical layout | `stack`: blocks one below another, sharing out the spare height (for portrait builds) |

A project with a [vertical version](#vertical-version-optional) also gives each scene a `buildPortrait(ctx)`.

Beyond these, a scene can draw any SVG with `el()` and use any GSAP tween that follows the rules above.

## Canvas and limits

| | |
|---|---|
| Frame | SVG, 1920×1080 (16:9). [Vertical](#vertical-version-optional), 1080×1920, is optional |
| Motion | GSAP, on one seekable timeline |
| Video | MP4 (H.264, AAC), 30 fps unless you pass `--fps`, plus `.srt` captions |
| Other outputs | PNG stills (`npm run frames`), sound only as WAV |
| Your own artwork | Placed whole, or with parts that move: see [Your own artwork](#your-own-artwork) |
| Your own look | [Fonts, colours, shapes and backdrops](#make-a-brand-of-your-own) belong to a brand |
| Scene changes | Scenes fade into each other (`fadeIn` and `fadeOut` on a scene module set the seconds). A brand can draw its own transition on the background behind them; wipes or pushes of the scenes' content aren't built in |

**Not built in:** square, 4K or other frame sizes; transparent video; GIF export; video clips, Lottie files, canvas or WebGL inside a scene. Adding any of these means changing the engine or the render tool, and anything animated must still draw the same frame for the same time.

### Your own artwork

**Placed whole** (SVG or PNG):

```js
el('image', { href: new URL('../../assets/images/map.svg', import.meta.url).href, x: 460, y: 240, width: 1000, height: 600 }, root);
```

Animation built into an SVG file (CSS or SMIL) shouldn't be relied on: it doesn't follow the timeline.

**With parts that move**, put the SVG's contents (what is inside its `<svg>` tag) in a `.js` file and draw them into a group. Don't import the `.svg` file itself, with `?raw` or otherwise: the command-line tools load scenes with plain Node, which can't.

```js
// src/scenes/art/wheel.js
export default `<circle id="hub" r="40"/><path id="spoke" d="M0 0V-120" stroke="currentColor" stroke-width="12"/>`;

// in the scene module
import wheel from './art/wheel.js';
// ...in build(ctx):
const art = group(group(root, { transform: 'translate(960, 920)' }), { color: theme.ink, fill: theme.accent });
art.innerHTML = wheel;
tl.to(art.querySelector('#spoke'), { rotation: 360, svgOrigin: '0 0', duration: 2 }, cue('idea'));
```

Colours fixed inside the artwork stay the same in every brand. IDs must be unique across all scenes.

The `gsap` package includes extra plugins (for shape morphing, text splitting and so on). The template doesn't use or test any; one would have to import cleanly in Node and stay seekable.

## Preview shortcuts

| Key | What it does |
|---|---|
| **Space** | Play or pause |
| **← / →** | Back or forward 2 seconds (10 with **Shift**) |
| **[ / ]** (or Page Up / Page Down) | Previous or next scene |
| **Home** | Back to the start |
| **L** | Loop the current scene |
| **C** | Captions under the preview (no effect while **Burn CC** is on) |
| **B** / **G** | Next brand / next background mode |
| **F** / **S** | Swap format / show the safe area (see [Vertical version](#vertical-version-optional)) |
| **M** / **V** | Music / voice polish on or off |

Keys are ignored while a dropdown or checkbox has focus: click the picture first. Click or drag the bar to seek. Saving a scene or the script reloads the preview and keeps your place.

## Vertical version (optional)

An animation can also come out as a vertical 9:16 video (1080×1920) for TikTok, Instagram Reels, YouTube Shorts and the like, from the same recordings. The format changes only the picture, never the timing, so both versions share their audio, their cues and their `.srt`.

If you work with Claude, ask it to "make a vertical version"; the rest of this section is the detail. It is **off unless you ask for it**. A project that only needs the 16:9 video changes nothing and does no extra work.

**What it costs.** A vertical frame needs its own layout: three cards side by side don't fit in a tall, narrow frame. So each scene gets a second build function, `buildPortrait(ctx)`, next to `build(ctx)`. Every later change to a scene's look is then made in both builds, and `npm run frames` takes twice as many stills. Decide early if you can (the `/storyboard` step asks), but adding it later is safe: no recording is affected.

**Turning it on.** Add `'portrait'` to `formats` in [project.config.js](project.config.js): `formats: ['landscape', 'portrait']`. For an animation whose scenes are already built, ask Claude to "make a vertical version" (the `/add-format` skill): it turns the format on, plans each scene's vertical layout for you to approve, then writes them one by one and proves the 16:9 version hasn't changed. Then:

- `npm run status` lists the scenes that have no portrait build yet. In the vertical video those are **letterboxed**: their 16:9 picture, scaled down into the middle of the frame. That is fine as a stop-gap, but too small to read on a phone, so give each scene a portrait build in turn.
- The preview gets a **Format** dropdown (or **F**) and a **Burn CC** switch (captions drawn into the picture, as rendered). **S** shows the safe area: the pink box is clear of the apps' own buttons and labels, the blue box is where a scene's pictures and text go (above the captions), and in the `social` layout the parts the app covers are shaded.
- `npm run frames` takes stills in both formats. The portrait contact sheets are `out/frames/<scene>/<brand>-<bg>-portrait.png`, with the safe area drawn over each still.
- `npm run render -- --format portrait` renders the vertical video, adding `-portrait` to the file name.

**Where it will be watched.** On TikTok, Reels and Shorts the app lays its tabs over the top of the picture, the account name, description and sound over the bottom ~450 px, and its buttons down the right. So by default (`portraitLayout: 'social'`) the vertical picture sits high, with an empty strip at the bottom that the app fills. Watched anywhere else (a website, LinkedIn, a phone's own video player, a screen at an event) that strip just looks empty, so for those set `portraitLayout: 'centred'` in [project.config.js](project.config.js): the picture and captions use the whole height, with even margins, and each scene spreads out into the taller content area (1360 px instead of 1040). But in the centred layout the app's description would cover the captions, so each video uses one layout. To ship both, list them: `portraitLayout: ['social', 'centred']` (the first is the default). The same scenes serve both, `npm run frames` and `npm run status` cover both, and each video is its own render: `npm run render -- --format portrait` for the first and `--layout centred` for the second (its file name gets `-centred`). To compare them, the **Format** dropdown (and **F**) offers 9:16 in both layouts whatever the setting; `?layout=centred` in the preview, and `--layout centred` for `npm run render` and `npm run frames`, try a layout the project doesn't list.

**Captions.** Vertical video is mostly watched with the sound off, so in portrait the captions are drawn into the picture, in short chunks, in a band above the apps' buttons. `--captions off` (or `on`, for a 16:9 render with captions in the picture) changes that, and the file name says so (`-nocaptions`, `-captions`).

**Swapping between them in the preview.** The **Format** dropdown (or **F**) appears whenever there is something to swap between: when `formats` lists both, or when any scene in the script has a portrait build of its own (the demo scenes do), even if the project hasn't opted in. F flips between 16:9 and 9:16 in place, keeping the playhead, brand and background.

**A quick look without opting in.** `?format=portrait` in the preview's address, or `npm run render -- --format portrait`, works in any project. A scene with no portrait build of its own is letterboxed (the demo scenes have one, your new scenes won't until you write it). Letterboxed scenes are handy for one-off social clips, but not readable enough to publish widely.

**Writing a portrait build.** See [s08-list.js](src/scenes/s08-list.js) for a simple one, and [s02-example.js](src/scenes/s02-example.js) for one that shares its animated parts with the landscape build. In short:

- Keep the content (strings, step lists) and any drawing both builds share at the top of the scene file, as plain data or functions. Only the placement differs between the builds.
- Place everything from `ctx.frame.content` (`{ x, y, w, h, cx, cy }`: 900 wide, 1040 tall from y 250, or 1360 tall from y 190 in the centred layout), not from fixed numbers. `stack(box, heights)` from [src/lib/stack.js](src/lib/stack.js) places blocks one below another and shares out the spare height, so a build fills either layout.
- Use the same cues as the landscape build. Timing, holds and the audio are shared.
- `npm run site` packages the 16:9 video.

**Vertical first.** The same works the other way round. `formats: ['portrait', 'landscape']` makes the vertical version the default, and each scene's `build(ctx)` is then the 16:9 version. A scene without one is **pillarboxed** in 16:9 (its vertical picture, scaled into the middle). `/add-format` adds the 16:9 layouts to a vertical animation too. For the web page, render the 16:9 version with `npm run render -- --format landscape` before `npm run site`. A project that ships only portrait needs two renders for the page: `npm run render` and `npm run render -- --captions off`.

## Brand styles

A project picks its brand in [project.config.js](project.config.js) (`brand`). In the preview, the **Brand** dropdown (or **B**) switches the style live, and `?brand=<name>` in the address picks it on load. `npm run render -- --brand <name>` renders another one. The rules every brand follows are in [STYLE.md](STYLE.md).

- The template has two brands built in, which belong to no organisation, so the template runs as it is:
  - `demo` (Demo: Slate): dark slate, amber accent, Lexend, rounded and flat. No logo file, so it shows the logo placeholder.
  - `paper` (Demo: Paper): light-led, warm paper with charcoal text and a terracotta accent, Outfit with uppercase Bebas Neue headings, square corners, a faint dot-grid backdrop, and its own SVG wordmark in a dark and a light version.
- Other brands come from the [brand pack](#brand-pack). If `project.config.js` names a brand that isn't installed, the preview and the render fall back to `demo` and say so.
- Each brand is a folder: `theme.js` (colours, fonts and other tokens), `devices.js` (how cards, rules, headings, people and terminals are drawn) and `index.js` (its name, font files, logos and any icon set). [src/brands/demo/](src/brands/demo/) is a complete, commented example; [src/brands/paper/](src/brands/paper/) shows a light main surface and a logo file.
- Scenes use only token names (`theme.bg`, `theme.accent`, `theme.series[2]`...) and the helpers in [src/lib/devices.js](src/lib/devices.js), never hex values. That is what lets one scene work in every brand. The rules are in [CLAUDE.md](CLAUDE.md).
- Logos: `logo(parent, 'brand')` draws the active brand's own logo, or a dashed placeholder where it has none (`demo` has none; `paper` has one). Icons: `icon(parent, 'school')` draws a Google Material Symbol in any brand (add more with `npm run icon -- add <name>`); a brand may also bring its own icon set, used as `icon(parent, '<set>:<name>')`.

### Make a brand of your own

For one project, a brand can sit beside the demos. Claude can do this from a description of the look, or by hand:

1. Copy [src/brands/demo/](src/brands/demo/) to `src/brands/<name>/`.
2. In its `index.js`, set `name` and `label`. Add your font files to `fontFaces` and `fontsToLoad`, and any logo to `logos` ([paper](src/brands/paper/) shows how). `captionFont` is used by `npm run site`: give it TTF files, with their licence.
3. In `theme.js`, change `palette`, `tokens`, and also `surfaces` and `backgrounds`, which otherwise keep the demo's blue, plum and paper colours. Keep every token name, and check the contrast rules in [STYLE.md](STYLE.md).
4. In `devices.js`, change how cards, headings, people, backdrops and the rest are drawn. It may also define its own scene `transition` and caption `subtitle`: their arguments are described at the top of [src/lib/devices.js](src/lib/devices.js). Brand code imports from the engine only through [src/brand-api.js](src/brand-api.js). Anything that fills the frame should read its size from `W` and `H`, so it fits the vertical version too.
5. Import it in [src/brands/index.js](src/brands/index.js), add it to `brands`, and set `brand` in `project.config.js`.
6. Check it in every background mode with `npm run frames -- --scene all --brand <name> --bg single,dark,mixed`.

Text widths are estimated (about 0.54 × the font size per character), and scenes may be drawn before fonts have loaded. So check very wide or narrow typefaces in the stills, and don't size things by measuring text.

To share brands between projects, put them in a [brand pack](#brand-pack).

### Brand pack

An organisation's brand (its logos, brand fonts, toolkit images and the values from its guidelines) usually can't be published. So brands other than the two demos live in a separate, private repository, the **brand pack**, added to a project as a git submodule at `brands/`:

```
git submodule add <brand-pack-url> brands      # add it to a project
git clone --recurse-submodules <project-url>    # clone a project together with its pack
git submodule update --init brands             # fetch the pack in a clone made without it
```

- The template finds `brands/index.js` by itself ([tools/brand-pack.mjs](tools/brand-pack.mjs), which `npm install`, `dev`, `status`, `render`, `frames` and `site` run), and adds its brands to the two demos. Without access to the pack, `brands/` stays empty and everything works in the demo brands.
- Each project records the exact pack commit it uses, so an old project keeps rendering the same after the pack changes. To take up a newer pack: `git -C brands pull`, check the scenes, and commit the changed `brands` entry.
- The pack's own README explains its brands, and its `STYLE.md` and `CLAUDE.md` add their rules.
- To make a pack of your own: a folder with an `index.js` that exports `brands` (name → brand) and `requiresBrandApi`, and one folder per brand shaped like [src/brands/demo/](src/brands/demo/). Brand code imports from the template only through [src/brand-api.js](src/brand-api.js). Don't give the pack a `package.json`.

### Background colour

By default the whole animation sits on the brand's main colour. Two other modes let the background change between scenes, with a diagonal sweep where it does:

| Mode | What happens |
|---|---|
| `single` | One colour throughout (the default). |
| `dark` | Scenes vary among the brand's dark colours. Text stays light. |
| `mixed` | Dark and light colours. On a light background, text, accents, logos and brand icons switch to their dark versions. |

- Set the mode in [project.config.js](project.config.js) (`background`). In the preview, the **Background** dropdown (or **G**) switches it live, and `?bg=mixed` in the address picks it on load. `npm run render -- --bg mixed` renders in another mode, adding `-bg-mixed` to the file name.
- The background is **not** rotated automatically. Each scene asks for a role that suits its content, in its scene file: `background: 'main' | 'section' | 'emphasis' | 'calm'`. Each brand's `theme.js` says what each role becomes in each mode (`surfaces` and `backgrounds`), and [STYLE.md](STYLE.md) lists them.
- Where the colour changes, the outgoing scene fades out a little early, the new colour sweeps in, and the next scene fades in after it. Where it doesn't change, scenes crossfade as before.
- `npm run site` packages the render made in the project's own mode.

## Background music

One music track can play under the whole animation. It loops if it is shorter than the runtime, and it fades in at the start and out at the end. It drops automatically while narration plays and rises in the pauses and gaps between scenes. The ducking is worked out from the clip times, so it follows re-recordings and the preview and the render match. It only ducks under clips that have a recording. To hear the final mix before everything is recorded, tick "Duck unrecorded" in the preview (or pass `--duck-estimated` to the render), and the music will also duck under unrecorded clips at their estimated timing.

1. Put the file in `assets/music/` (mp3, wav, ogg and so on). It is not committed: see [Music files and Pixabay](#music-files-and-pixabay).
2. Record the licence in [assets/music/README.md](assets/music/README.md). If the licence needs a credit, put it in `credit` too: `npm run status` and `npm run render` print it, `npm run site` adds it to the page, and the closing scene shows it on screen (scenes read it as `ctx.music.credit`; see [src/scenes/s03-close.js](src/scenes/s03-close.js)).
3. To make it the default, set `file` in [src/music.js](src/music.js), e.g. `'assets/music/bed.mp3'`. The volume levels, fade times and ducking speed are set in the same file.

The template comes with one sample track, the default: "Spark Of Inspiration" by Shane Ivers, under CC BY 4.0. Unlike most stock music it may be redistributed, so it is in git, and the template (and a Codespace) has music out of the box. **It needs a credit wherever the video is published.** The demo's closing scene shows it in the video, and `npm run site` adds it to the page. If you replace the closing scene, keep the credit in it; a video posted elsewhere should also carry it in its description (it is in [assets/music/README.md](assets/music/README.md)). For a project of your own, you may prefer a track that needs no credit. [assets/music/README.md](assets/music/README.md) also records two Pixabay tracks with their download links: "Calm Background" and "Upbeat - Upbeat Music".

**Choosing a track.** Every audio file in `assets/music/` can be picked:

- In the preview, the music menu next to **♪ Music** lists them, plus "No music". The choice goes into the address as `?music=<file name>` (or `?music=none`), so a reload keeps it. A file added to the folder appears after a reload.
- In the tools: `npm run render -- --music nastelbom-upbeat-upbeat-music-606726.mp3`, or `--music none`. `npm run frames` takes `--music` too. Give `npm run site` the same `--music`, so the page shows the right credit. The render's file name doesn't change.

In the preview, the **♪ Music** checkbox (or **M**) mutes the music. Music is never written to `audio/`.

Most stock music may not be passed on as a file, so check a track's licence before using or committing it. See [Music in detail](#music-in-detail) for where to find tracks, loop points and per-track settings.

## Publishing to GitHub Pages

Nothing is online yet. This is the technical route; to share the video itself, just upload the `.mp4`. `npm run site` builds a self-contained page in `site/`, and you choose when and where to put it online.

### Build and check

```
npm run render          # the full video: out/<slug>.mp4 + out/<slug>.srt
npm run site            # package it into site/ (about a minute; it does not re-render)
npm run site:preview    # check it at http://localhost:4174
```

`site/` holds:

| File | What it is |
|---|---|
| `index.html` | The page: the video, download links and a transcript, made from [tools/site-template.html](tools/site-template.html) |
| `<slug>.mp4` | The video. The page plays it with `<slug>.vtt` as captions, on by default, and viewers can turn them off |
| `<slug>-captioned.mp4` | The same video with the captions burned in, for places with no caption support (social media, slides) |
| `<slug>.srt`, `<slug>.vtt` | The captions as files. Browsers need `.vtt`; most other tools take `.srt` |
| `poster.jpg`, `fonts/`, `.nojekyll` | The still shown before playing (the closing frame; `-- --poster 12` uses the frame at 12 s instead), the brand's body font with its licence, and a marker that stops GitHub reprocessing the files |

- The page wording (title, description and an optional footer) is `title` and `site` in [project.config.js](project.config.js). The burned-in caption style is `BURN_STYLE` in [tools/site.mjs](tools/site.mjs). The page and the captions use the chosen brand's colours and body font.
- The transcript comes from [src/script/narration.js](src/script/narration.js), and the music credit from [src/music.js](src/music.js).
- `site/` is rebuilt from scratch each time and isn't under version control. Don't edit files in it; edit the template or `tools/site.mjs`.
- `npm run site` warns if the script or the takes changed after the last render, and flags any file over GitHub's limits.
- Don't open `site/index.html` straight from disk: browsers won't load the captions from a `file://` page. Use `npm run site:preview`.

### Put it online (recommended: a separate public repo)

Your project repo should be private, because it holds the raw takes in `audio/`, so the simplest route is a small public repo that holds only the page.

1. On GitHub, create a new **public**, empty repo, for example `my-video`.
2. Copy the contents of `site/` into it and push. Do this from your own computer: a Codespace may not be allowed to push to a second repository. (In PowerShell, replace the `cp` line with `Copy-Item site\* ..\my-video -Recurse -Force`.)

   ```
   git clone https://github.com/<you>/my-video.git ../my-video
   cp -r site/. ../my-video/
   cd ../my-video
   git add -A
   git commit -m "Publish video"
   git push
   ```

3. In that repo, go to **Settings → Pages → Build and deployment**. Choose **Deploy from a branch**, then branch `main`, folder `/ (root)`, and save.
4. After a minute or two the page is live at `https://<you>.github.io/my-video/`.

To update it, run `npm run render` and `npm run site`, then copy, commit and push again as in step 2. A file deleted from `site/` isn't removed from the clone by `cp`. Delete it there by hand, or empty the clone apart from `.git` before copying.

### Alternative: Pages from this repo

You can publish `site/` from a `gh-pages` branch of this repo instead. Be aware that:

- GitHub Pages on a **private** repo needs a paid plan (GitHub Pro or above).
- Making this repo public to get free Pages would also publish `audio/` (every raw take), the source and the reference material.

### Things to know

- A Pages site is **public to anyone with the link**, even when it comes from a private repo. That includes your voice recording.
- GitHub limits files to 100 MB (it warns above 50 MB) and sites to 1 GB. The two videos are typically 10 to 30 MB each.
- Each update adds both videos to that repo's history again. That's fine for occasional updates. If you update often, delete and recreate the repo now and then.

## Troubleshooting

| Problem | What to do |
|---|---|
| `npm install` or `npm run dev` complains about the Node version | Install a version listed in [Setup](#setup-once) |
| `npm run setup:align` can't run Python, or Windows opens the Microsoft Store | Install Python from python.org with "Add python.exe to PATH", then open a new terminal |
| `npm run setup:align` fails part-way | Delete the `.venv/` folder and run it again. On Debian or Ubuntu, install `python3-venv` first |
| PowerShell says running scripts is disabled | Type `npm.cmd` in place of `npm`, or use another terminal |
| The preview says "alignment not set up" | Run `npm run setup:align`. Until then cues are placed by estimate |
| "No Chrome/Edge found" | Pass `-- --browser "<path to the browser>"`, or set `ANIM_BROWSER` to that path (PowerShell: `$env:ANIM_BROWSER = 'C:\path\chrome.exe'`; macOS and Linux: `export ANIM_BROWSER=/path/chrome`) |
| An option seems to be ignored | Check for the `--` before it: `npm run frames -- --scene 7` |
| The preview isn't at port 5173 | Something else is using it. Use the address `npm run dev` prints |
| The Codespace preview didn't open | Open the **Ports** tab and click the globe beside port 5173. If that fails, run `npm run dev` |
| The record page hears nothing | Allow the microphone in a normal browser tab, and pick the right one in the list |
| A picture shows as broken | Its path was probably built from a variable: see [Rules for scenes](#rules-for-scenes) |
| "Scene sNN error" in the picture | The scene's `build()` threw: read the message. `npm run status` doesn't run `build()`, so check with the preview or `npm run frames` |
| A new scene is blank | Check that it is registered in `src/scenes/index.js` under the id used in `narration.js` |
| A file dropped into `audio/takes/` isn't picked up | Reload the page and run `npm run align` |
| A warning about an unknown cue on the preview's bottom line | The scene's `cue('…')` doesn't match any `[[marker]]` in the script |

## Music in detail

Settings that belong to one track, such as its loop points, level or credit, go in `tracks` in [src/music.js](src/music.js), keyed by file name. Anything not set there comes from `music`.

So that a repeat doesn't play the track's own ending, a track's `loop` sets where it jumps back: it plays up to `end`, crossfading over the last `crossfade` seconds into the audio that follows `start`. Pick points where the music repeats itself (`null` repeats the whole file).

### Music files and Pixabay

[Pixabay Music](https://pixabay.com/music/) is a good source: tracks are free to use, including commercially, and no credit is required (see the [Pixabay Content License summary](https://pixabay.com/service/license-summary/)). The licence does forbid distributing a track "on a standalone basis", that is, "in substantially the same form" as it is on Pixabay. Mixed into the finished video is fine. A raw MP3 in a public repository, or one that may become public, is not.

That is why everything in `assets/music/` except its README and the CC BY sample track is gitignored. Each project downloads its tracks itself and records them in [assets/music/README.md](assets/music/README.md). Treat tracks from other sites the same way: check their terms before committing a file.

Where to find royalty-free music (always check the licence page of the specific track, since terms vary and change):

- **Pixabay Music**: Pixabay Content License. No credit is needed, but the file can't be redistributed on its own (see [above](#music-files-and-pixabay)).
- **YouTube Audio Library**: some tracks need a credit, shown on each track. Check that the terms cover use outside YouTube.
- **Uppbeat**: the free tier needs a credit line and limits downloads each month.
- **Kevin MacLeod (incompetech.com)**: CC BY 4.0, so a credit line is needed.
- **Free Music Archive**: licences vary by track. Prefer CC0 or CC BY, and avoid "ND" (no derivatives), because looping and ducking may count as adapting the track.

Tips:

- A calm, steady track with no vocals sits best under speech.
- A track at least as long as the runtime, or a WAV, avoids a small gap where an mp3 loops in the render.

## Voice polish

The takes get a light clean-up before they play: a high-pass filter, a warm EQ (a little more body around 150 Hz, a little less boxiness around 350 Hz and slightly softer highs), level matching to -18 LUFS per take, a reducer that turns the room hiss down in pauses, and a peak limiter. The render adds a final limiter on the whole mix.

It is kept light on purpose. Stronger settings (bigger treble boosts and compression) were tried and sounded hissy and flat: they lift the room hiss and breaths along with the voice. The takes are already even in level, so they don't need compressing. A de-esser and compression are still available in the settings, switched off.

- The settings are in [src/voice.js](src/voice.js). Save the file and the preview reloads with the new sound. `enabled: false` turns it all off.
- In the preview, the **🎙 Voice FX** checkbox (or **V**) switches between the polished and raw takes, for comparison. The record page always plays raw takes, so a new take sounds like its neighbours.
- To compare whole sections quickly, run `npm run render -- --scene 5 --audio-only` and again with `--raw-voice --out out/demo-s05-raw.wav`. Each prints its loudness.
- The processed copies are made by ffmpeg into `.cache/voice/`, which is not under version control and can be deleted at any time. Nothing is ever written to `audio/`.
- Every filter keeps the take exactly the same length, so word timings and the layout don't change. Don't add a filter that delays the sound; ffmpeg's `afftdn` denoiser, for example, adds 25 ms. Reverb is left out on purpose: added room sound usually makes an untreated room sound worse.

## Licence

The code and documentation are under the [MIT licence](LICENSE). Some files in the repository have their own terms, which the MIT licence doesn't change:

- **Fonts** in `assets/fonts/` (Inclusive Sans, Lexend, Outfit, Bebas Neue, VT323) are under the SIL Open Font License; each folder holds its `OFL.txt`.
- **Material Symbols** icons (`src/brands/icons/material.js`) are Google's, under the Apache License 2.0.
- **A brand pack** in `brands/`, if a project has one, is not part of this repository and keeps its own terms.
- **Music**: the sample track, `assets/music/shane-ivers-spark-of-inspiration.mp3` ("Spark Of Inspiration" by Shane Ivers, https://www.silvermansound.com), is under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and needs its credit wherever it is used. No other music is in the repository; each track keeps its own licence (see [Background music](#background-music)).

## Files

- `project.config.js`: the one file to edit when starting a new animation
- `package.json` and `vite.config.js`: the libraries and commands, and the local server's settings
- `index.html` and `record.html`: the preview and record pages
- `TRANSCRIPT.md`: the readable script, with on-screen notes, production notes and the fact-check list. Its spoken text mirrors `narration.js`.
- `src/script/`: the narration, plus parsing and hashing
- `src/engine/`: layout (audio → times), stage (a single seekable GSAP timeline), player, captions
- `src/scenes/`: one file per scene
- `src/lib/`: shared drawing helpers (devices, shapes, icons, logos, animation idioms)
- `src/brands/`: the brand registry, the built-in `demo` and `paper` brands, font loading and the Material icons. `src/theme.js` is the live theme scenes read, and `src/brand-api.js` is what brands may use from the engine
- `brands/`: the brand pack, if the project has one (a git submodule; see [Brand pack](#brand-pack))
- `src/formats.js`: the frame sizes and safe areas of the two formats
- `src/preview/` and `src/record/`: the two pages
- `.claude/skills/`: the Claude Code workflow skills (see [Working with Claude](#working-with-claude))
- `tools/`: the dev-server API plugin, align (Node + Python), status, render, frames, and site (with `site-template.html`, the published page)
- `audio/`: `manifest.json`, `takes/` and `timings/`. This is source material, so keep it under version control.
- `src/music.js` and `assets/music/`: the background music setting, the track, and its licence record
- `src/voice.js` and `tools/voice-fx.mjs`: the voice polish settings, and the ffmpeg chain that makes the copies in `.cache/voice/`
