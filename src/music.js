// Background music: one bed under the whole animation, looped if it is shorter than the runtime.
// It ducks under the narration automatically (worked out from the clip times), so re-recording
// a clip moves the ducking with it. See "Background music" in README.md.
//
// Every audio file in assets/music/ can be picked in the preview (the music menu, or ?music=<file name>)
// and in the tools (--music <file name>, or --music none). `file` below is the default.
// Settings that differ per track (loop points, level, credit…) go in `tracks`, keyed by file name;
// anything not set there comes from `music`.
//
// The audio files are not committed (see .gitignore), apart from the CC BY sample track: record each
// one's licence and credit in assets/music/README.md.

export const music = {
  file: 'assets/music/shane-ivers-spark-of-inspiration.mp3', // the default track. null = no music
  level: -10, // dB, in pauses and scene gaps (was -14 before the voice polish raised the voice ~4 dB)
  underVoice: -20, // dB, while narration plays (was -24)
  attack: 0.4, // s, the dip finishes as a clip starts
  release: 1.0, // s, the rise after a clip ends
  mergeGap: 2.0, // s, gaps shorter than this stay ducked (avoids pumping between clips)
  fadeIn: 2, // s, at the start of the whole video
  fadeOut: 4, // s, at the end of the whole video
  startOffset: 0, // s into the music file to start from
  // Where to repeat, in s into the file, so the track's own ending is never heard. It plays up to
  // `end`, crossfading over the last `crossfade` seconds into the audio that follows `start`, and
  // carries on from there. Choose points where the track repeats itself; they belong to one track, so
  // set them in `tracks`. null = repeat the whole file.
  loop: null,
  credit: '', // attribution text, if the licence needs one; printed by status and render, shown on the closing scene (ctx.music.credit)
};

/** Per-track settings, keyed by file name in assets/music/. Any key of `music` can be overridden. */
export const tracks = {
  // The sample track, in git. CC BY 4.0: the credit must go with every video that uses it, and it must say
  // the track was changed (the licence counts music synced to video as an adaptation).
  'shane-ivers-spark-of-inspiration.mp3': {
    credit:
      '"Spark Of Inspiration" by Shane Ivers (https://www.silvermansound.com), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Edited and mixed under the narration.',
  },
  // "Calm Background" by AtlasAudio (Pixabay). Repeats exactly every 80 s at these points.
  'atlasaudio-calm-background-625753.mp3': { loop: { start: 26.5, end: 110.5, crossfade: 4 } },
  // "Upbeat - Upbeat Music" by NastelBom (Pixabay). Loop points not chosen yet: repeats the whole file.
  'nastelbom-upbeat-upbeat-music-606726.mp3': {},
};
