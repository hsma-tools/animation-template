# Voice polish

::: tip Ask Claude
"The voice sounds too bright", "there's hiss between sentences", or "turn voice polish off". Claude changes `src/voice.js`. You judge the result by ear: **V** in the preview switches between the polished and the raw takes.
:::

The takes get a light clean-up before they play:
- a high-pass filter;
- a warm EQ (a little more body around 150 Hz, a little less boxiness around 350 Hz, slightly softer highs);
- level matching to -18 LUFS per take;
- a reducer that turns room hiss down in pauses;
- a peak limiter.

The render adds a final limiter on the whole mix.

It's kept light on purpose. Stronger settings (bigger treble boosts and compression) were tried and sounded hissy and flat: they lift room hiss and breaths along with the voice. The takes are already even in level, so they don't need compressing. A de-esser and compression are available in the settings, switched off.

- **Settings:** in [src/voice.js](https://github.com/hsma-tools/animation-template/blob/main/src/voice.js). Save the file and the preview reloads with the new sound. `enabled: false` turns it all off.
- **Compare:** the preview's **🎙 Voice FX** checkbox (or **V**) switches between the polished and raw takes. The record page always plays raw takes, so a new take sounds like its neighbours.
- **Compare a whole section:** run `npm run render -- --scene 5 --audio-only`, then again with `--raw-voice`. The second gets `-rawvoice` in its name, so both files are kept. Each prints its loudness.
- **Where the copies go:** ffmpeg makes the processed copies in `.cache/voice/`, which isn't in git and can be deleted at any time. Nothing is ever written to `audio/`.
- **Timing is unaffected:** every filter keeps the take exactly the same length, so word timings don't change. Don't add a filter that delays the sound (ffmpeg's `afftdn` denoiser adds 25 ms). Reverb is left out on purpose: added room sound usually makes an untreated room sound worse.
