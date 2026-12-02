// Every brand's fonts, registered with the browser from the brands' `fontFaces` lists, so a brand (including one
// in the brand pack) carries its own fonts and nothing has to list them centrally. Called by src/engine/player.js,
// so the preview, the record page and the renderer have all of them and a brand switch needs no reload.
//
// Each entry: { family, url: new URL('…full path…', import.meta.url).href, weight?, style? }. Write the path out
// in full (never built from a variable), or Vite can't resolve it. Faces shared by several brands (the same
// family, file, weight and style) are added once. Like @font-face with font-display: block, a face loads when
// text first uses it or when document.fonts.load() asks for it (the preview and renderer wait on allFontsToLoad).

export function registerFonts(brandList) {
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') return;
  const seen = new Set();
  for (const b of brandList) {
    for (const f of b.fontFaces ?? []) {
      const weight = f.weight ?? 'normal';
      const style = f.style ?? 'normal';
      const key = `${f.family}|${f.url}|${weight}|${style}`;
      if (seen.has(key)) continue;
      seen.add(key);
      document.fonts.add(new FontFace(f.family, `url("${f.url}")`, { weight, style, display: 'block' }));
    }
  }
}
