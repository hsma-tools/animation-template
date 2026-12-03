# Credits

## The method

The way of working comes from **Hadley Wickham**, in the section ["How can you avoid slop?"](https://substack.hadley.nz/i/221787545/how-can-you-avoid-slop) of his article ["What is slop?"](https://substack.hadley.nz/p/what-is-slop) (*AI for data science*, October 2026). In short, the AI works in stages, a person reviews each stage before the next, a person chooses the look, and a person records the voice. [How the template adapts it](./explain/method).

## In every video

- **AI use:** every video ends with a line saying how AI was used in making it, and what a person did. See [Credits](./guide/sharing#credits).
- **Music:** the sample track, "Spark Of Inspiration", is by Shane Ivers ([Silverman Sound](https://www.silvermansound.com)), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). A video that uses it [must credit it](./guide/music#the-sample-track-and-its-credit).
- **Fonts**, all under the SIL Open Font License:
  - [Inclusive Sans](https://github.com/LivKing/Inclusive-Sans), by the Inclusive Sans Project Authors;
  - [Lexend](https://github.com/googlefonts/lexend), by the Lexend Project Authors;
  - [Outfit](https://github.com/Outfitio/Outfit-Fonts), by the Outfit Project Authors;
  - Bebas Neue, by Dharma Type;
  - VT323, by the VT323 Project Authors.
- **Icons:** [Material Symbols](https://fonts.google.com/icons), by Google, under the Apache License 2.0.

## The tools it's built on

- [GSAP](https://gsap.com/), for the animation.
- [Vite](https://vite.dev/), the local web server behind the preview.
- [faster-whisper](https://github.com/SYSTRAN/faster-whisper), running OpenAI's Whisper model, to time each recorded word.
- [Puppeteer](https://pptr.dev/), to drive the browser that takes each frame, and [FFmpeg](https://ffmpeg.org/) (through [ffmpeg-static](https://github.com/eugeneware/ffmpeg-static)), to make the video and mix the sound.
- [Claude Code](https://www.anthropic.com/claude-code), for the workflow skills.
- This site is made with [VitePress](https://vitepress.dev/). Its button icons are Material Symbols, and the GitHub mark comes from [Simple Icons](https://simpleicons.org/).

Each keeps its own licence. The template's own terms are in [Licences](./reference/licences).
