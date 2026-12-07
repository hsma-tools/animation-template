// The template's documentation site. Build: `npm run docs:build` (from the project root). Published by
// .github/workflows/docs.yml to https://hsma-tools.github.io/animation-template/.
import { defineConfig } from 'vitepress';
import { tabsMarkdownPlugin } from 'vitepress-plugin-tabs';

const REPO = 'https://github.com/hsma-tools/animation-template';
// The link back to the home page, with its icon (styled in theme/custom.css).
const HOME = '<span class="home-icon" aria-hidden="true"></span>Home';

export default defineConfig({
  title: 'Animation template',
  description: 'Explainer animations timed by your own recorded voice-over, in any brand.',
  lang: 'en-GB',
  base: '/animation-template/',
  cleanUrls: true,
  lastUpdated: true,
  // Links into the repository (scene files, tools) are written as full GitHub URLs; anything else must resolve.
  ignoreDeadLinks: 'localhostLinks', // the dev server's addresses, written as plain text
  // On Windows a path that starts `c:` (lower case) otherwise breaks the build (VitePress compares the two spellings).
  vite: { resolve: { preserveSymlinks: true } },
  // Tabbed sections (`:::tabs key:where` … `== Tab name`). Tabs with the same key switch together across the site,
  // and the choice is remembered; the first tab is the default.
  markdown: { config: (md) => md.use(tabsMarkdownPlugin) },
  themeConfig: {
    search: { provider: 'local' },
    editLink: { pattern: `${REPO}/edit/main/docs/:path`, text: 'Suggest a change to this page' },
    socialLinks: [{ icon: 'github', link: REPO }],
    outline: { level: [2, 3], label: 'On this page' },
    nav: [
      { text: HOME, link: '/' },
      { text: 'Get started', link: '/start/' },
      { text: 'Guides', link: '/guide/recording' },
      { text: 'Reference', link: '/reference/commands' },
      { text: 'How it works', link: '/explain/how-it-works' },
      { text: 'Credits', link: '/credits' },
    ],
    sidebar: [
      { text: HOME, link: '/' },
      {
        text: 'Get started',
        items: [
          { text: 'Choose your route', link: '/start/' },
          { text: 'Make a video with Claude', link: '/start/with-claude' },
          { text: 'Set up and write a scene', link: '/start/on-your-computer' },
          { text: 'Make it look like yours', link: '/start/design' },
        ],
      },
      {
        text: 'Guides',
        items: [
          { text: 'Working with Claude', link: '/guide/skills' },
          { text: 'Recording', link: '/guide/recording' },
          { text: 'Changing the wording', link: '/guide/wording' },
          { text: 'Making the visuals wait', link: '/guide/timing' },
          { text: 'Your own artwork', link: '/guide/artwork' },
          { text: 'Vertical version', link: '/guide/vertical' },
          { text: 'Background colours', link: '/guide/backgrounds' },
          { text: 'Brands and the brand pack', link: '/guide/brands' },
          { text: 'Music', link: '/guide/music' },
          { text: 'Voice polish', link: '/guide/voice' },
          { text: 'Sharing the video', link: '/guide/sharing' },
        ],
      },
      {
        text: 'Reference',
        items: [
          { text: 'Commands', link: '/reference/commands' },
          { text: 'project.config.js', link: '/reference/config' },
          { text: 'Scenes', link: '/reference/scenes' },
          { text: 'Drawing helpers', link: '/reference/helpers' },
          { text: 'Brand API', link: '/reference/brand-api' },
          { text: 'Formats and safe areas', link: '/reference/formats' },
          { text: 'Keyboard shortcuts', link: '/reference/shortcuts' },
          { text: 'Files and folders', link: '/reference/files' },
          { text: 'Words used here', link: '/reference/glossary' },
          { text: 'Troubleshooting', link: '/reference/troubleshooting' },
          { text: 'Licences', link: '/reference/licences' },
        ],
      },
      {
        text: 'How it works',
        items: [
          { text: 'Where the method comes from', link: '/explain/method' },
          { text: 'How timing works', link: '/explain/how-it-works' },
          { text: 'Why the rules', link: '/explain/rules' },
          { text: 'Credits', link: '/credits' },
        ],
      },
    ],
    footer: { message: 'Code and documentation under the MIT licence. Fonts, icons and music keep their own licences.' },
  },
});
