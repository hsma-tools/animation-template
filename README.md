# Animation template

A template for explainer animations whose timing is set by the recorded voice-over. Write a script, record it in your own voice, and the animation follows. Re-record a line and everything after it moves to fit. Nothing is timed by hand in seconds. The same scenes work in any brand: two open demo styles are built in, and organisations' own brands come from a separate, private brand pack. Each animation can come out as a widescreen 16:9 video, a vertical 9:16 one for TikTok, Reels and Shorts, or both, from the same recordings.

![The preview playing the demo animation, switching live between the Slate and Paper brands and between background modes, with the narration's words highlighted below as they are spoken](https://github.com/user-attachments/assets/83605e88-8044-4679-8471-dec5a7ca2169)

*The preview, where you work on an animation (not the finished video): as it plays, the brand and the background colours are switched live, every scene redraws in the new look, and the script's words light up as they are spoken.*

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/hsma-tools/animation-template?quickstart=1)

The button opens the template in your browser, with nothing to install. **You need a GitHub account** (a free one is enough), and it uses your Codespaces allowance. To keep a project, use **Use this template** and **make the repository private**: your voice recordings are saved in it.

## Documentation

The full documentation is at **https://hsma-tools.github.io/animation-template/**. Start with the guide that fits you:

| If you... | Start with |
|---|---|
| don't write code, and want to make a video by asking Claude for what you want | [Make a video with Claude](https://hsma-tools.github.io/animation-template/start/with-claude), in your browser or on your own computer |
| can program, but are new to Node | [Make a video with Claude](https://hsma-tools.github.io/animation-template/start/with-claude) first (usually the quickest way to work), then [Set up on your computer and write a scene](https://hsma-tools.github.io/animation-template/start/on-your-computer) |
| design how things look and move | [Make it look like yours](https://hsma-tools.github.io/animation-template/start/design) |

The same pages are in [docs/](docs/) as plain Markdown, so a copy of the template carries them too.

## How it works, in short

The method follows Hadley Wickham's staged workflow, with a human review at each stage and a human voice ([more](https://hsma-tools.github.io/animation-template/explain/method)):

1. **Script**, split into clips, one recorded take each, with `[[cue]]` markers where visuals fire.
2. **Storyboard**: what appears at each cue, played as an animatic at estimated timing.
3. **Scenes**, built from the storyboard and checked in every brand.
4. **Recording**, in the browser at `/record.html`. Each take is timed word by word, and every cue moves to the word it marks.
5. **Render** to an MP4 with subtitles.

With Claude Code, each stage is a skill (`/script`, `/storyboard`, `/build-scenes`) that stops for your review. Before sharing, `/ai-credit` writes the line at the end of every video that says how AI was used in making it.

## Commands

On your own computer you need Node.js 22.12 or later, Python 3 and Chrome or Edge ([details](https://hsma-tools.github.io/animation-template/start/on-your-computer)). A Codespace has them all.

```
npm install             # once
npm run setup:align     # once: word timing (a local Whisper)
npm run dev             # the preview at http://localhost:5173, and /record.html
```

| Command | What it does |
|---|---|
| `npm run status` | Clips still to record or re-record, and the runtime against the target |
| `npm run frames -- --scene 7` | Stills of one scene after each cue, in every brand, as contact sheets in `out/frames/` |
| `npm run render` | The video and its subtitles, in `out/`. `-- --scene 7` renders one scene |
| `npm run site` | A web page for the rendered video, in `site/` |

Every option is in the [commands reference](https://hsma-tools.github.io/animation-template/reference/commands).

## Vertical version: two layouts

An animation can also come out as a vertical 9:16 video from the same recordings (`formats: ['landscape', 'portrait']` in `project.config.js`, or ask Claude to "make a vertical version"). The vertical picture comes in two layouts, set by `portraitLayout`:

| | `'social'` (the default) | `'centred'` |
|---|---|---|
| For | TikTok, Instagram Reels, YouTube Shorts | A website, LinkedIn, a phone's own player, a screen at an event |
| The picture | Sits high, 1040 px tall from 250 px down, clear of the app's tabs at the top and buttons down the right | Uses the whole height, 1360 px tall from 190 px down, with even margins |
| The captions | In a band at 1300 px, above where the app writes the account name and description | Near the bottom, at 1570 px |
| The bottom of the frame | About 450 px left empty, for the app to cover | Used: nothing is left empty |
| Watched in the wrong place | Off the apps, the empty strip at the bottom looks unfinished | On the apps, their description covers the captions |

The scenes don't change: one portrait layout per scene (`buildPortrait`) is placed from the content area it is given, so it fills either. To ship both, list them, `portraitLayout: ['social', 'centred']`, and render each: `npm run render -- --format portrait`, then the same with `--layout centred`. In the preview, **F** swaps between 16:9 and both vertical layouts, and **S** shows the safe area. More in [Vertical version](https://hsma-tools.github.io/animation-template/guide/vertical).

## About `docs/` and `.github/workflows/docs.yml`

These publish the template's own documentation site. The workflow only runs in `hsma-tools/animation-template`: in a repository made from the template it shows as skipped, and it never touches your own GitHub Pages. A project doesn't need them, so you may delete `docs/`, `.github/workflows/docs.yml` and the `docs`, `docs:build` and `docs:shots` scripts in `package.json`. See [.github/workflows/README.md](.github/workflows/README.md).

## Licence

The code and documentation are under the [MIT licence](LICENSE). Some files in the repository have their own terms, which the MIT licence doesn't change:

- **Fonts** in `assets/fonts/` (Inclusive Sans, Lexend, Outfit, Bebas Neue, VT323) are under the SIL Open Font License; each folder holds its `OFL.txt`.
- **Material Symbols** icons (`src/brands/icons/material.js`) are Google's, under the Apache License 2.0.
- **A brand pack** in `brands/`, if a project has one, is not part of this repository and keeps its own terms.
- **Music**: the sample track, `assets/music/shane-ivers-spark-of-inspiration.mp3` ("Spark Of Inspiration" by Shane Ivers, https://www.silvermansound.com), is under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and needs its credit wherever it is used. No other music is in the repository; each track keeps its own licence (see [Music](https://hsma-tools.github.io/animation-template/guide/music)).
