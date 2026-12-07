// Demo brand tokens: a neutral look that belongs to no organisation, so the open template runs without the brand
// pack. Every brand has these same keys; scenes only ever use the token names, never these values.
// Text colours pass WCAG AA on every surface they are used on.

export const palette = {
  slate: '#1f2933',
  amber: '#f6b73c',
  sky: '#7dd3fc',
  mint: '#a7f3d0',
  pink: '#f9a8d4',
  coral: '#ff7a6b',
  white: '#ffffff',
  paper: '#f4f1ea',
  deepBlue: '#16324f',
  plum: '#3b2342',
};

export const tokens = {
  // surfaces and text
  bg: palette.slate,
  bgSoft: '#2b3743', // cards and panels
  bgDeep: '#151c24', // wells, screens
  ink: palette.white,
  inkSoft: '#cbd5e1',
  inkFaint: '#7b8794', // outlines, secondary labels
  // accents
  accent: palette.amber,
  accentSoft: '#f9d48a',
  alert: palette.coral,
  highlight: palette.sky,
  series: [palette.sky, palette.amber, palette.mint, palette.pink], // categorical colours, in order
  note: '#fef3c7', // a paper note
  noteInk: '#b6a46a',
  // devices
  glow: { on: false, colour: palette.amber, blur: 12 },
  radius: 14,
  // type (Google Fonts, SIL OFL, in assets/fonts)
  font: "'Lexend', Arial, sans-serif",
  fontHeading: "'Lexend', Arial, sans-serif",
  fontLabel: "'Lexend', Arial, sans-serif",
  fontDisplay: "'Bebas Neue', 'Lexend', Arial, sans-serif",
  fontDisplayGrooved: "'Bebas Neue', 'Lexend', Arial, sans-serif",
  headingCase: 'none', // 'none' (sentence case) | 'upper'
  headingTracking: 0,
  light: false, // true on a light surface (dark text): logos and icons switch to their dark versions
  palette,
};

// Background surfaces: each overrides the colour tokens above; 'main' is the tokens themselves. The project's
// background mode turns a scene's role ('main' | 'section' | 'emphasis' | 'calm') into one of them.
export const surfaces = {
  deepBlue: { bg: palette.deepBlue, bgSoft: '#21405f', bgDeep: '#0e2236', inkFaint: '#7f97ad' },
  plum: { bg: palette.plum, bgSoft: '#4a3051', bgDeep: '#28172d', inkFaint: '#9c86a2' },
  paper: {
    light: true,
    bg: palette.paper,
    bgSoft: palette.white,
    bgDeep: '#e7e2d8',
    ink: palette.slate,
    inkSoft: '#3e4c59',
    inkFaint: '#6f7b88', // 3:1 or more: outlines and incidental labels
    accent: '#a15c07', // amber, darkened to read on paper
    accentSoft: '#d69e2e',
    alert: '#c0392b', // coral, darkened to read on paper
    highlight: '#0369a1', // sky, darkened to read on paper
    series: ['#1d4ed8', '#0f766e', '#9d174d', '#6d28d9'],
    note: palette.white,
  },
};

export const backgrounds = {
  dark: { main: 'main', section: 'deepBlue', emphasis: 'plum', calm: 'main' },
  mixed: { main: 'main', section: 'deepBlue', emphasis: 'plum', calm: 'paper' },
};
