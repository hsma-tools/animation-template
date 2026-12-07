# Sharing the video

::: tip Ask Claude
"Render the video", "render a vertical version with captions", "make the web page for it". Claude runs the commands on this page and tells you where the files are. In a Codespace, [download them](../start/with-claude#_9-get-the-video-files) yourself.
:::

## The simple way: upload the video

`npm run render` (or asking Claude to render) makes:
- `out/<slug>.mp4`, the video;
- `out/<slug>.srt`, its subtitles.

Upload the MP4 wherever you usually would, and the `.srt` too where the site accepts subtitles (YouTube, LinkedIn, most video platforms).

- **Without the terminal:** the preview's **⏺ Render** button does the same thing with whatever the toolbar is set to, shows how far along it is, and links the file when it's done. See [From the preview](../reference/commands#from-the-preview).
- **Captions in the picture:** where subtitles can't be uploaded, render with them drawn into the picture: `npm run render -- --captions on`. The file gets `-captions` in its name.
- **The file name:** every setting that differs from the project's own shows up in it, so renders of the same video in different brands, formats or tracks sit side by side in `out/` instead of overwriting each other. Rendering again with the same settings replaces that one file. [The full list](../reference/commands#render).
- **Social media:** see the [vertical version](./vertical).
- **Credits:** put the AI-use line, and the music credit if there is one, in the post or description too. See [Credits](#credits).

In a Codespace, download the files from `out/` first (right-click, **Download**): `out/` isn't saved with the project.

## Credits

Every video ends with its credits in small print, at the bottom of the closing scene:

1. **AI use:** how AI was used in making the video, and what a person did. For example: *"AI use: script and animation code drafted with Claude (Anthropic), then edited and checked by a person. Voice recorded by a person."* It's `aiCredit` in [project.config.js](../reference/config).
2. **Music:** the track's credit, when its licence needs one. See [Music](./music#the-sample-track-and-its-credit).

To write the AI-use line, ask Claude to **"credit the AI use"** (the `/ai-credit` skill). It reads the project's history, where every change Claude made is marked as co-authored by Claude, and asks you how much a person did at each step: the script, the pictures, the voice and any artwork. It offers you a few wordings to choose from. With no history, it just asks. The template's own line describes the demo, so replace it for your video. Until it's set, the preview, `npm run status` and `npm run render` warn.

The closing scene draws the credits with `endCredits` ([Drawing helpers](../reference/helpers#logos-icons-layout)). A closing scene that doesn't still gets them, drawn at the bottom of its picture, and a warning.

## A web page for the video

`npm run site` builds a self-contained page in `site/`: the video, captions viewers can switch on and off, download links and a transcript. You choose when and where to put it online. This route is more technical.

```sh
npm run render          # the full video: out/<slug>.mp4 + out/<slug>.srt
npm run site            # package it into site/ (about a minute; it doesn't render)
npm run site:preview    # check it at http://localhost:4174
```

| File in `site/` | What it is |
|---|---|
| `index.html` | The page, made from `tools/site-template.html` |
| `<slug>.mp4` | The video, played with `<slug>.vtt` as captions, on by default |
| `<slug>-captioned.mp4` | The same video with the captions in the picture, for places with no caption support |
| `<slug>.srt`, `<slug>.vtt` | The captions as files. Browsers need `.vtt`; most other tools take `.srt` |
| `poster.jpg`, `fonts/`, `.nojekyll` | The still shown before playing (the closing frame; `-- --poster 12` uses the frame at 12 s instead), the brand's body font with its licence, and a marker for GitHub Pages |

- **Wording:** the page title, description and optional footer are `title` and `site` in [project.config.js](../reference/config). It uses the chosen brand's colours and body font. The style of the burned-in captions is `BURN_STYLE` in [tools/site.mjs](https://github.com/hsma-tools/animation-template/blob/main/tools/site.mjs).
- **Content:** the transcript comes from `narration.js`, the AI-use line from `project.config.js` and the music credit from `src/music.js`. Both credits go in the footer.
- **Rebuilt each time:** `site/` is remade from scratch and isn't in git. Edit `tools/site-template.html` or `tools/site.mjs`, not files in it.
- **Checks:** `npm run site` warns if the script or the takes changed after the last render, and flags any file over GitHub's limits.
- **Opening it:** don't open `site/index.html` straight from disk, because browsers won't load the captions from a `file://` page. Use `npm run site:preview`.
- **Brand:** `-- --brand <name>` packages that brand's render.
- **Vertical first:** the page uses the 16:9 video; see [Vertical first](./vertical#vertical-first).

## Putting the page online with GitHub Pages

Your project's repository should be private, because it holds your raw recordings in `audio/`. So the simplest route is a second, small **public** repository that holds only the page.

Do this from your own computer: a Codespace may not be allowed to push to a second repository.

1. On GitHub, create a new **public**, empty repository, for example `my-video`.
2. Copy the contents of `site/` into it and push:

   ```sh
   git clone https://github.com/<you>/my-video.git ../my-video
   cp -r site/. ../my-video/        # PowerShell: Copy-Item site\* ..\my-video -Recurse -Force
   cd ../my-video
   git add -A
   git commit -m "Publish video"
   git push
   ```

3. In that repository, go to **Settings → Pages → Build and deployment**. Choose **Deploy from a branch**, then branch `main`, folder `/ (root)`, and save.
4. After a minute or two the page is live at `https://<you>.github.io/my-video/`.

To update it, render and run `npm run site` again, then copy, commit and push as in step 2. A file deleted from `site/` isn't removed from the copy by `cp`: delete it there by hand, or empty the copy apart from `.git` first.

**From the project's own repository instead:** you can publish `site/` from a `gh-pages` branch of it. But GitHub Pages on a private repository needs a paid GitHub plan, and making the repository public to get free Pages would publish every raw recording, the source and the reference material.

**Things to know:**
- A Pages site is **public to anyone with the link**, even when it comes from a private repository. That includes your voice.
- GitHub limits files to 100 MB (it warns above 50 MB) and sites to 1 GB. The two videos are typically 10 to 30 MB each.
- Each update adds both videos to the repository's history again. Fine for occasional updates; if you update often, delete and recreate the repository now and then.
