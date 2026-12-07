# project.config.js

The one file to edit when you start a new animation. It is plain JavaScript with no imports, because the browser, the tools and Vite all read it.

::: tip Ask Claude
"Set the target to two minutes", "call the video *Waiting well*", "make the paper brand the default". Claude edits this file for you.
:::

```js
export const project = {
  slug: 'animation',
  title: 'Animation title',
  brand: 'demo',
  background: 'single',
  formats: ['landscape'],
  motion: 'steady',
  targetRuntime: 90,
  wpm: 140,
  aiCredit: 'AI use: script, visuals and animation code drafted with Claude (Anthropic), then directed, edited and checked by a person.',
  aiUse: { script: 'drafted', visuals: 'drafted', voice: 'silent', sayVoice: false, artwork: 'none', template: false, captions: false, who: 'a person' },
  site: {
    heading: 'Animation title',
    description: 'A short animated explainer.',
    footer: '',
  },
};
```

| Key | What it does |
|---|---|
| `slug` | The short name for output files: `out/<slug>.mp4`, `site/<slug>.mp4` |
| `title` | Shown in the browser tab, the preview, the record page and the web page. The demo's title scene shows it too |
| `brand` | The default [brand](../guide/brands): `'demo'`, `'paper'`, a brand you've made, or one from the brand pack |
| `background` | The [background mode](../guide/backgrounds): `'single'`, `'dark'` or `'mixed'` |
| `formats` | The versions the project ships, the first being the default: `['landscape']`, `['landscape', 'portrait']`, `['portrait', 'landscape']` or `['portrait']`. See [Vertical version](../guide/vertical) |
| `portraitLayout` | Optional. `'social'` (default) or `'centred'`: [where the vertical version will be watched](../guide/vertical#where-it-will-be-watched). A list, `['social', 'centred']`, ships a vertical video of each; the first is the default |
| `motion` | The [motion feel](./helpers#motion-feel): `'steady'` (default), `'calm'`, `'snappy'` or `'playful'`. How fast things arrive, their easing and how far they travel; never the timing. Chosen with the opening at the storyboard stage |
| `targetRuntime` | Seconds. `npm run status` compares the running time with it |
| `wpm` | Words per minute, used to estimate the length of clips not yet recorded |
| `aiCredit` | The first line of the [end credits](../guide/sharing#credits): how AI was used in making the video. Ask Claude to "credit the AI use" to write it, or edit it here. The template's describes the demo: replace it for your own video. Empty, the preview, `npm run status` and `npm run render` warn |
| `aiUse` | The answers `aiCredit` was built from (for each step: how much AI was used), so Claude can start from them next time. Nothing else reads it |
| `site.heading`, `site.description`, `site.footer` | The wording of the page made by [`npm run site`](../guide/sharing#a-web-page-for-the-video). The heading may contain HTML |

Other settings live in their own files:
- the music, in `src/music.js` ([Music](../guide/music));
- the voice polish, in `src/voice.js` ([Voice polish](../guide/voice)).
