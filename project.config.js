// The one file to edit when you start a new animation from this template.
// Plain ES module with no imports, so the browser, the Node tools and Vite can all read it.

export const project = {
  slug: 'animation', // output file names: out/<slug>.mp4, site/<slug>.mp4 ...
  title: 'Animation title', // browser tab, preview page, record page, published page
  brand: 'demo', // 'demo' (built in), or a brand from the brand pack in brands/. The preview also lets you switch live; render takes --brand
  background: 'single', // 'single' (one colour) | 'dark' (scenes vary among dark colours) | 'mixed' (dark and light).
  //   Scenes pick a role by content (`background: 'section'` ...); the preview switches live (G); render takes --bg
  formats: ['landscape'], // the versions this project ships: 'landscape' (16:9, 1920×1080). Add 'portrait' for a vertical
  //   (9:16, 1080×1920) social-media version: each scene then gets a second layout, buildPortrait. Same recordings,
  //   same timing. With portrait, portraitLayout: 'centred' centres the vertical picture for video watched with nothing
  //   laid over it; the default, 'social', leaves room for the text and buttons of TikTok, Reels and Shorts;
  //   ['social', 'centred'] ships both.
  //   See docs/guide/vertical.md (https://hsma-tools.github.io/animation-template/guide/vertical)
  motion: 'steady', // how the video moves: 'steady' | 'calm' | 'snappy' | 'playful' (src/lib/feel.js). Chosen with the
  //   opening at the storyboard stage; the preview's Motion menu (?motion=) and render's --motion try the others
  targetRuntime: 90, // seconds. npm run status compares the runtime with this
  wpm: 140, // speaking rate used to estimate clips that are not recorded yet

  // How AI was used in making this video: the first line of the end credits, before the music credit. Ask Claude to
  // "credit the AI use" (the ai-credit skill) to write it from the git history and your answers, or edit it here.
  // This one describes the template's demo: replace it for your own video. Empty: the preview, status and render warn.
  aiCredit: 'AI use: script, visuals and animation code drafted with Claude (Anthropic), then directed, edited and checked by a person.',
  // The answers aiCredit was built from, so the skill can start from them next time. Nothing else reads it.
  aiUse: { script: 'drafted', visuals: 'drafted', voice: 'silent', sayVoice: false, artwork: 'none', template: false, captions: false, who: 'a person' },

  // Wording of the page made by `npm run site`
  site: {
    heading: 'Animation title',
    description: 'A short animated explainer.',
    footer: '',
  },
};
