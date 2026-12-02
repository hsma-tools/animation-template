# How timing works

The picture is a pure function of time, and time comes from your voice.

## From script to seconds

1. **The script.** `src/script/narration.js` holds scenes, each made of clips, with `[[cue]]` markers in the text. A cue fires on the word after it.
2. **Recordings.** Each clip has a recorded take in `audio/takes/<clip>/`. `audio/manifest.json` says which take is used, and whether the clip's words have changed since it was recorded (a *stale* take).
3. **Word timing.** [faster-whisper](https://github.com/SYSTRAN/faster-whisper) runs on the computer hosting the project and finds when each word starts in the take. The times go in `audio/timings/`. This runs by itself while `npm run dev` is running.
4. **Layout** (`src/engine/layout.js`) turns all that into absolute times. Clips play one after another:
   - a clip starts at the later of the previous clip's end plus a short gap (0.4 s), and any [hold](../guide/timing#holds) from the previous clip's cues;
   - each scene adds a lead before its first clip and a tail after its last.

   Each cue gets the time of its word. A clip with no take is estimated at the project's words per minute, its cues placed in proportion to the text. A take with no word timing places its cues the same way.

Re-record a clip and only its length and word times change. Layout runs again, and everything after it moves.

## From seconds to pictures

5. **The stage** (`src/engine/stage.js`) builds the whole animation once, as SVG, with **one paused GSAP timeline**.
   - It calls each scene's `build(ctx)`, which draws everything up front and adds tweens at `cue('name')` times.
   - Scenes fade in and out at their boundaries, over a background layer that changes colour by each scene's role.
   - Captions can be drawn on top.
6. **The preview** plays the audio and moves the timeline to the audio's current time, every frame. Brand, background and format switches rebuild the stage in place.
7. **The render** (`tools/render.mjs`) opens the same page in a headless browser. For each frame it jumps the timeline to that frame's time and takes a screenshot. ffmpeg joins the frames, and mixes the takes, voice polish and music at the same layout times.

Because the render jumps rather than plays, the preview and the render match exactly, as long as every scene is seekable: the same time always gives the same picture. That is where most of the [rules for scenes](./rules) come from.

## The audio

- **Voice polish:** each take is cleaned up by ffmpeg into `.cache/voice/`, keeping its exact length so the word times stay valid. See [Voice polish](../guide/voice).
- **Music:** a music bed loops under the whole animation. It dips while you speak, worked out from the same clip times, so the preview and the render agree. See [Music](../guide/music).
- **Your recordings are never changed.** Nothing writes to `audio/` except recording and timing.
