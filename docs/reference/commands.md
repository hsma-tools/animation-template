# Commands

Run these in a terminal, in the project folder. Options go after a lone `--`: `npm run render -- --scene 7`. Without it, npm keeps the options for itself and they're ignored.

::: tip Ask Claude
Claude can run any of these: "render scene 3 in the paper brand", "how long is it now?", "take stills of scene 2".
:::

| Command | What it does |
|---|---|
| `npm run dev` | The preview at http://localhost:5173 and the record page at `/record.html`. Keeps running until **Ctrl+C**. Times new takes by itself |
| `npm run status` | Each clip (recorded, stale or missing), words Whisper heard differently, the running time against the target, and the music credit. Fails on duplicate cues |
| `npm run frames -- --scene N` | Stills of a scene after each cue, with a contact sheet, in every installed brand |
| `npm run render` | The video, `out/<slug>.mp4`, and its subtitles, `out/<slug>.srt`. The preview's **⏺ Render** button runs this for you |
| `npm run site` | Packages the last full render as a web page in `site/` |
| `npm run site:preview` | Serves `site/` at http://localhost:4174 |
| `npm run align` | Times takes word by word, by hand |
| `npm run setup:align` | One-off: the Python environment for word timing, in `.venv/` |
| `npm run icon -- add <name>` | Adds Material Symbols icons |
| `npm run brands` | Looks for the brand pack in `brands/` again |
| `npm run contrast` | Checks each brand's text and accent colours against the contrast rules, on every surface it uses |
| `npm run docs`, `docs:build`, `docs:shots` | This documentation site. A project can [delete them](https://github.com/hsma-tools/animation-template/blob/main/.github/workflows/README.md) |

## render

```sh
npm run render                       # the whole animation
npm run render -- --scene 7          # one scene: out/<slug>-s07.mp4
npm run render -- --from 60 --to 90  # a range, in seconds
```

| Option | What it does | File name gets |
|---|---|---|
| `--scene <n or id>` | One scene | `-s07` |
| `--from <s>`, `--to <s>` | A range, in seconds | `-60-90s` |
| `--brand <name>` | Another brand | `-<name>` |
| `--bg single\|dark\|mixed` | Another [background mode](../guide/backgrounds) | `-bg-<mode>` |
| `--format landscape\|portrait` | The [vertical version](../guide/vertical), or the other format | `-portrait` / `-landscape` |
| `--layout social\|centred` | A portrait layout other than the first in `portraitLayout` (one layout per render) | `-<layout>` |
| `--captions on\|off` | Captions drawn into the picture, or not (default: on in portrait, off in 16:9). The `.srt` is written either way | `-captions` / `-nocaptions` |
| `--motion steady\|calm\|snappy\|playful` | Another [motion feel](./helpers#motion-feel) | `-motion-<name>` |
| `--opener <style>` | Try another [opening](./helpers#openings) in place of the one each `opener()` call asks for | `-opener-<style>` |
| `--music <file>\|none` | Another track from `assets/music/`, or none | `-music-<name>` / `-nomusic` |
| `--music-level <dB>`, `--music-under <dB>` | The music's level in pauses and under the voice, in place of the track's `level` and `underVoice` in `src/music.js` | `-mix<level><under>`, such as `-mix-12-22` |
| `--duck-estimated` | Duck the music under unrecorded clips too | `-duckest` |
| `--audio-only` | The sound alone, as `.wav` (takes seconds) | `.wav` |
| `--raw-voice` | The takes without [voice polish](../guide/voice) | `-rawvoice` |
| `--fps <n>` | Frames per second (default 30) | `-<n>fps` |
| `--resolution 720\|1080\|1440\|2160` | The frame's shorter side, in pixels (default 1080: 1920×1080, or 1080×1920 vertical). Text and shapes stay sharp at any size; photos and PNG logos are only as sharp as their own pixels. 4K takes several times as long | `-<n>p` |
| `--out <path>` | Name the output file yourself | the name you gave |
| `--browser <path>` | The Chrome or Edge to use (or set `ANIM_BROWSER`) | |

A suffix is only added when the setting differs from the project's own, in `project.config.js` and `src/music.js`. So an ordinary render of the whole video stays `out/<slug>.mp4`, while any two renders made with different settings get different names and can't overwrite each other. Rendering twice with the *same* settings replaces that one file.

### From the preview

The preview's **⏺ Render** button (or **R**) runs this same command with whatever the toolbar is set to — brand, background mode, format, **Burn CC**, the music track and its levels, **Voice FX**, **Duck unrecorded**, and the frame rate and resolution in the **Output** box — so you never have to translate the settings into options by hand. The [phone view](../guide/vertical#see-it-on-a-phone), like the safe-area guides, is not part of a render. The menu beside it chooses how much to render:

| Choice | What it renders |
|---|---|
| Whole video | Everything. Thousands of frames, so it takes many minutes. The button asks first, with an estimate of how long (from the last render on this computer), and suggests waiting until you're happy with the preview |
| This scene | The scene in the scene menu. About a minute |
| Audio only (whole) / (scene) | The sound as `.wav`, in seconds |

While it runs, the line under the toolbar shows the percentage, the frame and how long is left, and the button becomes **■ Stop**. When it finishes, it links the file it wrote. The render happens in a separate browser, so you can keep playing the preview — but don't edit a scene file until it finishes, or the frames will change halfway through.

## frames

::: tip Ask Claude · /check-scene
`/check-scene` runs this, looks at every contact sheet, and checks the scene file against the rules.
:::

```sh
npm run frames -- --scene 2                  # every brand, the project's mode and mixed
npm run frames -- --scene 2,3 --brand demo
npm run frames -- --scene all --bg dark
npm run frames -- --scene 1 --opener words   # try another opening
```

One still a little over a second after each cue fires, once its entrance has settled, and one near the end of the scene. It shows where things land, not the motion: render a scene for that.

| Option | Default |
|---|---|
| `--scene <n>[,<n>]\|all` | Required |
| `--brand <name>[,<name>]\|all` | Every installed brand |
| `--bg single,dark,mixed` | The project's mode, plus `mixed` |
| `--format landscape,portrait` | The formats in `project.config.js` |
| `--layout social,centred` | Every layout in the project's `portraitLayout` (sheets for any but the first end `-<layout>`) |
| `--music <file>\|none` | The default track (only the closing scene's credit depends on it) |
| `--motion steady\|calm\|snappy\|playful` | The project's `motion`; another adds `-motion-<name>` to the names |
| `--opener <style>` | Each scene's own opening; another (`centred`, `split`, `words`, `wipe`, `hook`, `frame`, `cold`) adds `-opener-<style>` |
| `--browser <path>` | |

Writes:
- `out/frames/<scene>/<brand>-<bg>[-portrait]/<nn>-<cue>.png`, the full-size stills;
- `out/frames/<scene>/<brand>-<bg>[-portrait].png`, a labelled contact sheet of them.

Portrait sheets draw the safe area over each still. The stills themselves are clean.

Don't edit scene files while it runs: the page reloads and the run fails.

## site

| Option | What it does |
|---|---|
| `--brand <name>` | Package that brand's render |
| `--music <file>\|none` | The track the render used, for its credit |
| `--poster <s>` | The frame used as the poster image (default: the closing frame) |

See [Sharing the video](../guide/sharing#a-web-page-for-the-video).

## align

| Command | What it does |
|---|---|
| `npm run align` | Times every take whose audio or wording changed |
| `npm run align -- s01-c2` | Just these clips |
| `npm run align -- --model small.en` | A more accurate, slower model (default `base.en`) |
| `npm run align -- --force` | Redoes every clip. Rarely needed |

While `npm run dev` is running, timing happens by itself after a take is saved or the script changes.

## contrast

| Command | What it does |
|---|---|
| `npm run contrast` | Every installed brand |
| `npm run contrast -- --brand demo` | One brand, or several: `--brand demo,paper` |

For the main surface and each surface the brand's background modes use, it checks `ink` and `inkSoft` on `bg` and `bgSoft` (4.5:1), `inkFaint` on `bg` (3:1), and `accent`, `alert`, `highlight` and each `series` colour on `bg` (3:1), as [STYLE.md](https://github.com/hsma-tools/animation-template/blob/main/STYLE.md) asks. A colour that isn't a plain `#hex` or `rgb()` value is listed as not checked. It exits with an error if any pair fails.

## icon

| Command | What it does |
|---|---|
| `npm run icon -- add school groups bar_chart` | Copies [Material Symbols](https://fonts.google.com/icons) into the project |
| `npm run icon -- list` | The icons already available |
| `npm run icon -- search chart` | Finds names in the full set |
