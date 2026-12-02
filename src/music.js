// Background music: one bed under the whole animation, looped if it is shorter than the runtime.
// It ducks under the narration automatically (worked out from the clip times), so re-recording
// a clip moves the ducking with it. See "Background music" in README.md.
//
// To add music: put the file in assets/music/, set `file` below, and record the licence and
// credit in assets/music/README.md.

export const music = {
  file: null, // e.g. 'assets/music/bed.mp3'. null = no music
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
  // carries on from there. Choose points where the track repeats itself, and re-choose them if you
  // change `file`. null = repeat the whole file, e.g. loop: { start: 26.5, end: 110.5, crossfade: 4 }.
  loop: null,
  credit: '', // attribution text, if the licence needs one; printed by status and render
};
