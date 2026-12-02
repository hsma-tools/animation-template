// "Paper" demo brand tokens: a light-led look (warm paper, charcoal text, terracotta accent) that belongs to no
// organisation. It is the light counterpart of the slate `demo` brand, so the open template shows a brand whose
// main surface is light. Every brand has these same keys; scenes only ever use the token names.
// Text colours pass WCAG AA on every surface they are used on; inkFaint (outlines, incidental labels) is 3:1+.

export const palette = {
  paper: '#f5f1e8',
  sand: '#ebe2cc',
  charcoal: '#222a33',
  terracotta: '#b93c0b',
  teal: '#0e7490',
  olive: '#4d7c0f',
  violet: '#6d28d9',
  white: '#ffffff',
  deepTeal: '#0f4c5c',
  rust: '#7a2e12',
};

export const tokens = {
  // surfaces and text
  bg: palette.paper,
  bgSoft: palette.white, // cards and panels
  bgDeep: '#e9e3d6', // wells, screens
  ink: palette.charcoal,
  inkSoft: '#4a5360',
  inkFaint: '#737b86', // outlines, incidental labels
  // accents
  accent: palette.terracotta,
  accentSoft: '#f0a27a', // decoration only on paper
  alert: '#b91c1c',
  highlight: palette.teal,
  series: [palette.teal, palette.terracotta, palette.olive, palette.violet], // categorical colours, in order
  note: '#fff7d6',
  noteInk: '#a8925a',
  // devices
  glow: { on: false, colour: palette.terracotta, blur: 10 },
  radius: 4,
  // type (Google Fonts, SIL OFL, in assets/fonts)
  font: "'Outfit', Arial, sans-serif",
  fontHeading: "'Bebas Neue', 'Outfit', Arial, sans-serif",
  fontLabel: "'Outfit', Arial, sans-serif",
  fontDisplay: "'Bebas Neue', 'Outfit', Arial, sans-serif",
  fontDisplayGrooved: "'Bebas Neue', 'Outfit', Arial, sans-serif",
  headingCase: 'upper',
  headingTracking: 3, // px at 40px
  light: true, // the main surface is light: logos and brand icons use their dark versions
  palette,
};

// A dark surface: light text, and the accent and series lifted so they still read.
const dark = (bg, bgSoft, bgDeep, inkSoft, inkFaint, accent, accentSoft, series) => ({
  light: false,
  bg, bgSoft, bgDeep,
  ink: palette.white,
  inkSoft,
  inkFaint,
  accent,
  accentSoft,
  alert: '#fca5a5',
  highlight: '#a5f3fc',
  series,
  note: '#fef3c7',
});

// Background surfaces: each overrides the colour tokens above; 'main' is the tokens themselves. The project's
// background mode turns a scene's role ('main' | 'section' | 'emphasis' | 'calm') into one of them.
export const surfaces = {
  ink: dark(palette.charcoal, '#2f3943', '#171d24', '#d3d8de', '#8a939d', '#fb923c', '#fdba74', ['#67e8f9', '#fb923c', '#bef264', '#c4b5fd']),
  deepTeal: dark(palette.deepTeal, '#1b5a6a', '#093642', '#d0e4e8', '#86aab3', '#fdba74', '#fed7aa', ['#a5f3fc', '#fdba74', '#d9f99d', '#ddd6fe']),
  rust: dark(palette.rust, '#8a3c1f', '#5c210c', '#f6dccf', '#d6a593', '#fde68a', '#fef3c7', ['#a5f3fc', '#fde68a', '#d9f99d', '#fbcfe8']),
  sand: {
    bg: palette.sand,
    bgSoft: '#faf6ee',
    bgDeep: '#ddd2bb',
    inkFaint: '#6b7380',
    accent: '#a63508', // terracotta, darkened for sand
  },
};

// Paper is light, so 'dark' mode moves every role onto a dark surface, and 'mixed' keeps paper as the main one.
export const backgrounds = {
  dark: { main: 'ink', section: 'deepTeal', emphasis: 'rust', calm: 'ink' },
  mixed: { main: 'main', section: 'deepTeal', emphasis: 'ink', calm: 'sand' },
};
