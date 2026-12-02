// Brand registry. Nothing here touches the DOM at import time, so the Node tools can import it.

import nihr from './nihr/index.js';
import hsma from './hsma/index.js';

export const brands = { nihr, hsma };

/** Every font the animation may use, as document.fonts.load() strings, so renders never start early. */
export const allFontsToLoad = [...new Set(Object.values(brands).flatMap((b) => b.fontsToLoad))];
