// The demo brand: built in, and open, so the template runs without the brand pack (brands/). It is also a complete
// example of what a brand provides; a brand in the pack has the same shape. See src/brand-api.js.

import { tokens, surfaces, backgrounds } from './theme.js';
import devices from './devices.js';

export default {
  name: 'demo',
  label: 'Demo: Slate',
  tokens, // colours, fonts and other values scenes read through `theme`
  surfaces, // other background surfaces: token overrides
  backgrounds, // which surface each background role becomes, per background mode
  devices, // how cards, rules, headings, people ... are drawn
  // logo(parent, 'brand'): `brand` names one of `files` (null: a dashed placeholder); `onLight` is the dark
  // version for light surfaces. files: { name: { url, size: [w, h], crop: [x0, y0, x1, y1] } }
  logos: { brand: null, onLight: null, files: {} },
  // Optional: iconSet: { prefix, icons: { setName: { id: { url } } }, names: { friendly: id }, defaultSet, hint }
  // makes icon(parent, '<prefix>:<name>') work. Add replacesMaterial: true when `names` are Material Symbol names
  // and the brand's own icon should be drawn for them in this brand (icon(parent, 'groups')).
  fontFaces: [
    { family: 'Lexend', url: new URL('../../../assets/fonts/Lexend/lexend-v19-latin-300.woff2', import.meta.url).href, weight: '300' },
    { family: 'Lexend', url: new URL('../../../assets/fonts/Lexend/lexend-v19-latin-regular.woff2', import.meta.url).href, weight: '400' },
    { family: 'Lexend', url: new URL('../../../assets/fonts/Lexend/lexend-v19-latin-500.woff2', import.meta.url).href, weight: '500' },
    { family: 'Lexend', url: new URL('../../../assets/fonts/Lexend/lexend-v19-latin-600.woff2', import.meta.url).href, weight: '600' },
    { family: 'Lexend', url: new URL('../../../assets/fonts/Lexend/lexend-v19-latin-700.woff2', import.meta.url).href, weight: '700' },
    { family: 'Bebas Neue', url: new URL('../../../assets/fonts/BebasNeue/BebasNeue-Regular.ttf', import.meta.url).href },
  ],
  // What renders wait for before the first frame (document.fonts.load strings)
  fontsToLoad: ["300 40px 'Lexend'", "40px 'Lexend'", "500 40px 'Lexend'", "600 40px 'Lexend'", "700 40px 'Lexend'", "40px 'Bebas Neue'"],
  // Burned-in captions (npm run site) and the published page: the font, and the files to ship with it
  captionFont: {
    family: 'Lexend',
    dir: 'assets/fonts/Lexend',
    files: ['lexend-v19-latin-regular.ttf', 'lexend-v19-latin-700.ttf', 'OFL.txt'],
    faces: [
      { file: 'lexend-v19-latin-regular.ttf', style: 'normal', weight: '400' },
      { file: 'lexend-v19-latin-700.ttf', style: 'normal', weight: '700' },
    ],
  },
};
