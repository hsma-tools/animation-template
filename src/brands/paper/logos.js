// "Paper" demo logo: a made-up SVG wordmark, in a dark version (for paper and other light surfaces) and a light one
// (for the dark surfaces). Drawn by logo() in src/lib/logos.js. crop = the visible content box in image pixels,
// with a little room for the wordmark's text, which the browser sets in its own Arial.

export const logos = {
  brand: 'paperLight', // on a dark surface
  onLight: 'paperDark', // on a light surface (theme.light), which paper's main surface is
  files: {
    paperDark: { url: new URL('./assets/logo-dark.svg', import.meta.url).href, size: [560, 160], crop: [8, 4, 512, 156] },
    paperLight: { url: new URL('./assets/logo-light.svg', import.meta.url).href, size: [560, 160], crop: [8, 4, 512, 156] },
  },
};
