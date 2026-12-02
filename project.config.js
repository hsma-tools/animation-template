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
  targetRuntime: 90, // seconds. npm run status compares the runtime with this
  wpm: 140, // speaking rate used to estimate clips that are not recorded yet

  // Wording of the page made by `npm run site`
  site: {
    heading: 'Animation title',
    description: 'A short animated explainer.',
    footer: '',
  },
};
