// Voice polish: a light EQ, level matching and a peak limiter, applied to every take before it
// plays. The processed copies are made by ffmpeg into .cache/voice/ (never into audio/), and both
// the preview and the render use them, so what you hear in the preview is what gets rendered.
// Every filter here is zero-latency, so a processed take is exactly as long as the original
// and word timings stay valid. See "Voice polish" in README.md.
//
// Edit a value and the preview reloads with the new sound. Press V in the preview to compare
// with the raw takes.
//
// Kept deliberately light. Stronger settings were tried and sounded hissy and flat: compression
// and big treble boosts lift the room hiss and breaths along with the voice, and the takes are
// already even in level, so they don't need compressing.

export const voice = {
  enabled: true, // false = everything uses the raw takes
  highpass: 80, // Hz, removes rumble and some proximity-effect boom. 0 = off
  warmth: { f: 150, gain: 3 }, // dB low shelf for body and warmth. 0 = off. Too much sounds boomy
  mud: { f: 350, gain: -2, q: 1.4 }, // dB cut for boxiness (small room + close mic), above the warmth
  presence: { f: 3500, gain: 0, q: 1.0 }, // dB boost for clarity. 0 = off. More adds hiss
  air: { f: 8000, gain: -2 }, // dB high shelf: negative softens the top (warmer, less hiss)
  deess: 0, // 0–1 de-esser strength. 0 = off. Only needed if "s" sounds get harsh
  compress: { threshold: -24, ratio: 1, attack: 5, release: 120 }, // dB, :1, ms, ms. ratio 1 = off
  clipLoudness: -18, // LUFS: each processed take is matched to this loudness
  quiet: { threshold: -45, range: -12 }, // dBFS, dB: room hiss in pauses (about -55 dBFS) is turned
  //                                        down by up to `range`. range 0 = off. Lower the threshold
  //                                        if quiet word endings or breaths get cut off
  peak: -1.0, // dBFS ceiling on each processed take
  master: { limit: -1.0 }, // dBFS ceiling on the final mix (render only)
};
