# Your own artwork

::: tip Ask Claude · /build-scenes
Put the file in the project (drag it into the file list, under `assets/images/`), then say where and when it should appear: "put map.svg in scene 3, fading in when I say *region*", or "make the spokes of wheel.svg turn". `/build-scenes` places it, and `/check-scene` looks at the stills after it appears, in every brand. The rest of this page is how it's done.
:::

## Placed whole

An SVG or PNG file, drawn as one image:

```js
el('image', { href: new URL('../../assets/images/map.svg', import.meta.url).href, x: 460, y: 240, width: 1000, height: 600 }, root);
```

- Put the file in the project, for example `assets/images/`, and write the path relative to the scene file.
- **Write the path out in full.** A path built from a variable (`` `../${name}.svg` ``) can't be found when the page is built, and the picture silently breaks.
- The render waits for images to load, so they're always in the video.
- It can fade, move and scale like anything else, but its parts can't move separately.
- Animation inside the file (CSS or SMIL) doesn't follow the timeline. Don't rely on it.

## With parts that move

Put the SVG's contents (everything inside its `<svg>` tag) in a `.js` file, and draw them into a group:

```js
// src/scenes/art/wheel.js
export default `<circle id="hub" r="40"/><path id="spoke" d="M0 0V-120" stroke="currentColor" stroke-width="12"/>`;
```

```js
// in the scene module
import wheel from './art/wheel.js';

// ...in build(ctx):
const art = group(group(root, { transform: 'translate(960, 920)' }), { color: theme.ink, fill: theme.accent });
art.innerHTML = wheel;
tl.to(art.querySelector('#spoke'), { rotation: 360, svgOrigin: '0 0', duration: 2 }, cue('idea'));
```

- **Don't import the `.svg` file itself**, with `?raw` or otherwise. The command-line tools load scenes with plain Node, which can't.
- **Colours.** Colours fixed in the artwork stay the same in every brand. To follow the brand, remove them and use `currentColor` for strokes and inherited `fill`, then set `color` and `fill` on the group from `theme`, as above.
- **IDs** must be unique across all scenes, since every scene is drawn into one page. Prefix them, such as `wheel-spoke`.
- Tidy exports first: from Illustrator or Figma, export SVG with "presentation attributes" and outlined text, then remove the outer `<svg>` tag.

## Icons

`icon(parent, 'school')` draws any [Google Material Symbol](https://fonts.google.com/icons). Add more names with:

```sh
npm run icon -- search chart     # find names
npm run icon -- add bar_chart    # copy one into the project
```

A brand can bring its own icon set, used as `icon(parent, '<set>:<name>')`.

## GSAP plugins

The `gsap` package includes extra plugins, for shape morphing, text splitting and so on. The template doesn't use or test any. One would have to import cleanly in Node, because the tools load every scene, and stay seekable.
