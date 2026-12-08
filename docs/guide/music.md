# Music

One music track can play under the whole animation.
- **Length:** it loops if it is shorter than the animation, and fades in at the start and out at the end.
- **Ducking:** it drops while you speak and rises in the pauses and gaps between scenes. The dips are worked out from the clip times, so they follow re-recordings, and the preview and the render match.
- **Unrecorded clips:** it only dips under clips that have a recording. To hear the final mix earlier, tick **Duck unrecorded** in the preview, or pass `--duck-estimated` to the render.

In the preview, **♪ Music** (or **M**) mutes it. The **Music level** and **Under voice** sliders beside it try other levels: the preview and **⏺ Render** use them, and double-clicking a slider goes back to the track's own. To keep new levels, set `level` and `underVoice` in `src/music.js`, or in the track's entry in `tracks`. Music is never written to `audio/`.

::: tip Ask Claude
"Use the calm track instead", "turn the music down", "set loop points so it doesn't replay its ending", "record this track's licence". Claude edits `src/music.js` and the licence record. Two things are yours: download the track and accept its licence yourself, and listen to the result, because Claude can't hear it.
:::

## The sample track and its credit

The template comes with one track, the default: "Spark Of Inspiration" by Shane Ivers, under CC BY 4.0. Unlike most stock music it may be shared as a file, so it's in the repository and plays out of the box.

**It needs a credit wherever the video is published:**

> "Spark Of Inspiration" by Shane Ivers (https://www.silvermansound.com), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Edited and mixed under the narration.

The video's [end credits](./sharing#credits) show it, and `npm run site` adds it to the page. If you replace the closing scene, have the new one call `endCredits` (Claude's skills do); if it doesn't, the credits are still drawn at the bottom of the last scene, with a warning. Wherever you post the video, put it in the description too. For a project of your own, you may prefer a track that needs no credit.

## Choosing a track

Every audio file in `assets/music/` can be picked:

- **In the preview:** the music menu next to **♪ Music** lists them, plus "No music". The choice goes into the address as `?music=<file name>` (or `?music=none`), so a reload keeps it. **★ Save as default** beside the menu makes it the project's default track, writing `file` in `src/music.js`. A file added to the folder appears after a reload.
- **In the tools:** `npm run render -- --music <file name>`, or `--music none`. `npm run frames` takes `--music` too. Give `npm run site` the same `--music`, so the page shows the right credit.

Anything but the default track puts `-music-<name>` (or `-nomusic`) in the render's file name, so you can try a few tracks under the same video and keep them all.

## Adding a track

1. Put the file in `assets/music/` (mp3, wav, ogg…).
2. Record its licence in [assets/music/README.md](https://github.com/hsma-tools/animation-template/blob/main/assets/music/README.md). If the licence needs a credit, set `credit` for the track in `src/music.js` too: `status` and `render` print it, the end credits show it, and `npm run site` adds it to the page.
3. To make it the default, set `file` in [src/music.js](https://github.com/hsma-tools/animation-template/blob/main/src/music.js), for example `'assets/music/bed.mp3'`. The levels, fade times and ducking speed are in the same file.

::: warning A track you add isn't saved with your project
The project's `.gitignore` leaves every file in `assets/music/` out of git, except its README and the sample track ([why](#licences)). So when you save (commit and push) your project, your music file stays behind:
- **In a Codespace,** the file exists only in that Codespace. Deleting the Codespace deletes it.
- **A fresh copy,** such as another Codespace, a teammate's clone or your own computer, has your settings in `src/music.js` but not the file. `npm run status` warns "Default music file missing", and `npm run render` makes the video **without music**, with only a warning.

Keep the track somewhere of your own, such as the folder you downloaded it to, and put it back in `assets/music/` in each new copy. The licence record in `assets/music/README.md` is saved, so note where it came from there. Don't force the file into git (`git add -f`): most licences forbid passing it on.
:::

Settings for one track (its loop points, level or credit) go in `tracks` in `src/music.js`, keyed by file name. Anything not set there comes from `music`.

**Loop points.** So that a repeat doesn't play the track's own ending, `loop: { start, end, crossfade }` sets where it jumps back: it plays up to `end`, crossfading over the last `crossfade` seconds into the audio after `start`. Pick points where the music repeats itself. `null` repeats the whole file.

## Licences

Most stock music may not be shared as a file, only in a finished video. That's why everything in `assets/music/` except its README and the sample track is left out of git: each project downloads its own tracks.

**Pixabay Music** is a good source: tracks are free to use, including commercially, and need no credit (see the [Pixabay Content License summary](https://pixabay.com/service/license-summary/)). The licence forbids passing the file on "on a standalone basis". Mixed into your video is fine; a raw MP3 in a repository that is or may become public is not.

Other sources (always check the licence page of the track, since terms vary and change):

- **YouTube Audio Library:** some tracks need a credit. Check that the terms cover use outside YouTube.
- **Uppbeat:** the free tier needs a credit line and limits downloads each month.
- **Kevin MacLeod** (incompetech.com): CC BY 4.0, so a credit line is needed.
- **Free Music Archive:** licences vary by track. Prefer CC0 or CC BY, and avoid "ND" (no derivatives), because looping and ducking may count as adapting the track.

**Tips:** a calm, steady track with no vocals sits best under speech. A track at least as long as the animation, or a WAV, avoids a small gap where an mp3 loops in the render.
