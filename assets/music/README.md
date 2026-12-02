# Background music: licence record

The audio files in this folder are **not in git** (see `.gitignore`), apart from the sample track below. Stock-music licences, Pixabay's included, forbid passing a track on as it is, and this repository may be made public. Download the tracks yourself; the links are below. Tracks used by an earlier project can also be copied from that project's `assets/music/`.

Keep a note here of every track the animation uses, so the credit and licence can be checked later.
Save a copy or screenshot of the licence page as well, because licence terms on stock sites change.

## Spark Of Inspiration (the sample track, and the default; in git)

| | |
|---|---|
| File | `assets/music/shane-ivers-spark-of-inspiration.mp3` |
| Track title | Spark Of Inspiration (2:46) |
| Artist | Shane Ivers, https://www.silvermansound.com |
| Source URL | https://www.chosic.com/free-music/all/ (Chosic hosts it for the artist) |
| Licence | Creative Commons Attribution 4.0 International (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/ |
| Downloaded on | 2026-12-02 |
| Credit required? | yes |
| Credit line (exact wording) | Use: "\"Spark Of Inspiration\" by Shane Ivers (https://www.silvermansound.com), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Edited and mixed under the narration." As given by the artist, without the note about editing: "Music: Spark Of Inspiration by Shane Ivers - https://www.silvermansound.com. Licensed under Creative Commons Attribution 4.0 International License, https://creativecommons.org/licenses/by/4.0/". Chosic also asks for "Music promoted by https://www.chosic.com/free-music/all/", which is a courtesy, not a licence term. Set as `credit` in `src/music.js`. |
| Changes | Re-encoded from 320 kbps to 128 kbps for the repository. In a video it is also faded, ducked and possibly looped: CC BY 4.0 treats music synced to video as an adaptation, so the credit says it was edited. |
| Restrictions | none beyond the credit. The file may be redistributed (that is why it can be in git), commercially too, as long as the credit and the licence link go with it. |

The credit must go wherever a video using this track is published: the demo's closing scene shows it in the video (from `credit` in `src/music.js`), `npm run site` puts it on the page, and anywhere else (a YouTube description, slides) needs it added by hand. To use another track, see "Template for a new track" below; the sample can then be deleted from the project.

## Calm Background

| | |
|---|---|
| File | `assets/music/atlasaudio-calm-background-625753.mp3` |
| Track title | Calm Background (2:01) |
| Artist | AtlasAudio, https://pixabay.com/users/atlasaudio-54514918/ |
| Source URL | https://pixabay.com/music/upbeat-calm-background-625753/ |
| Licence | Pixabay Content License, https://pixabay.com/service/license-summary/ |
| Downloaded on | |
| Credit required? | no (appreciated, not required) |
| Credit line (exact wording) | none |
| Restrictions | no standalone redistribution: don't share or sell the file "in substantially the same form" as on Pixabay. Mixed into a video is fine. |

## Upbeat - Upbeat Music

| | |
|---|---|
| File | `assets/music/nastelbom-upbeat-upbeat-music-606726.mp3` |
| Track title | Upbeat - Upbeat Music (1:58) |
| Artist | NastelBom, https://pixabay.com/users/nastelbom-48128234/ |
| Source URL | https://pixabay.com/music/upbeat-upbeat-music-606726/ |
| Licence | Pixabay Content License, https://pixabay.com/service/license-summary/ |
| Downloaded on | |
| Credit required? | no (appreciated, not required) |
| Credit line (exact wording) | none |
| Restrictions | no standalone redistribution, as above |

## Template for a new track

| | |
|---|---|
| File | `assets/music/…` |
| Track title | |
| Artist | |
| Source URL | |
| Licence | e.g. Pixabay Content License, CC BY 4.0 |
| Downloaded on | |
| Credit required? | yes / no |
| Credit line (exact wording) | also set `credit` for the track in `src/music.js` |
| Restrictions | e.g. no standalone redistribution, non-commercial only |
