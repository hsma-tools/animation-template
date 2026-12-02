// The "Paper" demo brand: built in and open, like `demo`, but light-led, with square corners, uppercase headings
// and a logo file of its own, so the template shows those paths working without the brand pack.
// See src/brands/demo/index.js for what each field means.

import { tokens, surfaces, backgrounds } from './theme.js';
import devices from './devices.js';
import { logos } from './logos.js';

export default {
  name: 'paper',
  label: 'Demo: Paper',
  tokens,
  surfaces,
  backgrounds,
  devices,
  logos,
  fontFaces: [
    { family: 'Outfit', url: new URL('../../../assets/fonts/Outfit/Outfit-VariableFont_wght.ttf', import.meta.url).href, weight: '100 900', style: 'normal' },
    { family: 'Bebas Neue', url: new URL('../../../assets/fonts/BebasNeue/BebasNeue-Regular.ttf', import.meta.url).href },
  ],
  fontsToLoad: ["300 40px 'Outfit'", "40px 'Outfit'", "500 40px 'Outfit'", "600 40px 'Outfit'", "700 40px 'Outfit'", "40px 'Bebas Neue'"],
  captionFont: {
    family: 'Outfit',
    dir: 'assets/fonts/Outfit',
    files: ['Outfit-VariableFont_wght.ttf', 'OFL.txt'],
    faces: [{ file: 'Outfit-VariableFont_wght.ttf', style: 'normal', weight: '100 900' }],
  },
};
