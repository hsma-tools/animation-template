# Files and folders

| Path | What it holds |
|---|---|
| `project.config.js` | The [project's settings](./config): the one file to edit when you start |
| `BACKGROUND.md` | What the video is about, for Claude to write from |
| `TRANSCRIPT.md` | The readable script, with on-screen notes and the fact-check list. Its words mirror `narration.js` |
| `src/script/narration.js` | **The script** the tools read: scenes, clips and cues |
| `src/scenes/` | One file per scene, registered in `index.js` |
| `src/lib/` | [Drawing helpers](./helpers): devices, shapes, icons, logos, motion and motion feel, openings, stacking, placeholders |
| `src/engine/` | Layout (script and audio → times), the stage (one timeline), the player, captions, music |
| `src/brands/` | The built-in `demo` and `paper` brands, the brand registry, fonts and Material icons |
| `src/theme.js`, `src/brand-api.js` | The live theme scenes read, and what brands may use from the engine |
| `src/formats.js` | The [frame sizes and safe areas](./formats) |
| `src/music.js`, `src/voice.js` | [Music](../guide/music) and [voice polish](../guide/voice) settings |
| `src/preview/`, `src/record/`, `index.html`, `record.html` | The preview and record pages |
| `audio/` | **Your recordings**: `takes/`, `manifest.json` (which take is used) and `timings/`. Keep it in git, and never edit it by hand |
| `assets/fonts/`, `assets/music/` | Font files with their licences, and music with its licence record |
| `brands/` | The [brand pack](../guide/brands#the-brand-pack), if the project has one (a git submodule) |
| `tools/` | The commands: render, frames, status, align (with its Python), site, icons, contrast, and the dev server's add-on |
| `package.json`, `vite.config.js` | The libraries and commands, and the local server's settings |
| `CLAUDE.md`, `STYLE.md`, `.claude/skills/` | The rules Claude follows, the brand and layout rules, and the [workflow skills](../guide/skills) |
| `docs/`, `.github/workflows/` | This documentation site and the workflow that publishes it. Skipped in your copy; [safe to delete](https://github.com/hsma-tools/animation-template/blob/main/.github/workflows/README.md) |

Made by the tools, not in git:

| Path | What it holds |
|---|---|
| `node_modules/`, `.venv/` | Libraries: Node's and Python's |
| `out/` | Renders and stills |
| `site/` | The web page made by `npm run site` |
| `.cache/` | Voice-polished copies of the takes |
| `reference/` | Your source material, kept private |
