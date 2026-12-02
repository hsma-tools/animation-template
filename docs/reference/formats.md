# Formats and safe areas

From `src/formats.js`. Scenes get the active format as `ctx.frame`; brands as `frame()`. Areas are `{ x, y, w, h }` in the frame's own pixels, with `cx` and `cy`, their centre.

| | 16:9 (`landscape`) | 9:16 (`portrait`) |
|---|---|---|
| Frame | 1920×1080 | 1080×1920 |
| Layout function | `build(ctx)` | `buildPortrait(ctx)` |
| Without it | Pillarboxed (the vertical picture, scaled into the middle) | Letterboxed (the 16:9 picture, scaled into the middle) |
| Captions in the picture | Off by default | On by default |

## 16:9

| Area | x, y, w, h | Use |
|---|---|---|
| Safe and content | 96, 54, 1728, 972 | 5% in from each edge: keep text and key pictures inside |
| Caption band | 160, 900, 1600, 140 | Where captions go when drawn into the picture (`--captions on`) |

Some brands draw a band along the bottom, so keep the bottom 110 px clear of anything important.

## 9:16

Set by `portraitLayout` in `project.config.js` (one layout, or a list of both). See [Where it will be watched](../guide/vertical#where-it-will-be-watched).

| Area | `social` (default) | `centred` |
|---|---|---|
| Safe | 90, 250, 900, 1220 | 90, 190, 900, 1550 |
| Content (`ctx.frame.content`) | 90, 250, 900, 1040 | 90, 190, 900, 1360 |
| Caption band | 90, 1300, 900, 170 | 90, 1570, 900, 170 |

In the `social` layout, the apps cover:
- the top 250 px (their tabs);
- the bottom 450 px (the account name, description and sound);
- the right 90 px (their buttons).

Backdrops and decoration may run to the edges; nothing that matters should.

Captions in portrait are 54 px, up to 7 words and 26 characters a line.

**Portrait text:** 44 px or more, headings 80 px or more. Place everything from `ctx.frame.content`, never fixed numbers, so one `buildPortrait` fills either layout. `stack()` helps: see [helpers](./helpers#logos-icons-layout).
