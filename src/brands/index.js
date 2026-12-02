// Brand registry. Nothing here touches the DOM at import time, so the Node tools can import it.

import nihr from './nihr/index.js';
import hsma from './hsma/index.js';
import exeter from './exeter/index.js';

export const brands = { nihr, hsma, exeter };

/** Background modes (project.config.js `background`, ?bg=, --bg): one colour, vary among dark, vary dark and light. */
export const BG_MODES = ['single', 'dark', 'mixed'];
/** What a scene can ask for (`background:` in the scene module). Each brand maps these to its surfaces. */
export const BG_ROLES = ['main', 'section', 'emphasis', 'calm'];

/** Every font the animation may use, as document.fonts.load() strings, so renders never start early. */
export const allFontsToLoad = [...new Set(Object.values(brands).flatMap((b) => b.fontsToLoad))];
