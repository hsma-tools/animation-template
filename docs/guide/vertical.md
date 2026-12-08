# Vertical version

An animation can also come out as a vertical 9:16 video (1080×1920) for TikTok, Instagram Reels, YouTube Shorts and the like, from the same recordings. The format changes only the picture, never the timing, so both versions share their audio, cues and subtitles.

It is **off unless you ask for it**. A project that only needs 16:9 does no extra work.

::: tip Ask Claude · /add-format
Say "make a vertical version", and whether it's for the apps, for elsewhere, or both. The `/add-format` skill turns the format on, plans each scene's vertical layout for you to approve, then writes them one by one and proves the 16:9 version hasn't changed. For a new animation, `/storyboard` asks whether you need one. The rest of this page is the detail.
:::

## What it costs

Three cards side by side don't fit in a tall, narrow frame, so each scene gets a second layout: a `buildPortrait(ctx)` function next to `build(ctx)`. Every later change to a scene's look is then made in both, and checking takes twice as many stills. Decide early if you can. Adding it later is safe, though: no recording is affected.

## Turning it on

In [project.config.js](../reference/config), add `'portrait'` to `formats`:

```js
formats: ['landscape', 'portrait'],
```

Then:

- `npm run status` lists the scenes with no portrait layout yet. In the vertical video those are **letterboxed**: their 16:9 picture, scaled down into the middle. That's fine as a stop-gap, but too small to read on a phone, so give each scene a portrait layout in turn.
- The preview gets a **Format** dropdown (or **F**) and a **Burn CC** switch (captions drawn into the picture, as rendered). **F** swaps in place, keeping the playhead, brand and background. The dropdown also appears, without opting in, whenever a scene in the script has a portrait layout of its own (the demo scenes do). **S**, or the **Safe area** box, shows the safe area (below).
- `npm run frames` takes stills in both formats. The portrait contact sheets are `out/frames/<scene>/<brand>-<bg>-portrait.png`, with the safe area drawn over each still (with two layouts listed, the second's end `-portrait-<layout>.png`).
- `npm run render -- --format portrait` renders the vertical video, adding `-portrait` to the file name.

## Where it will be watched

On TikTok, Reels and Shorts, the app lays its own tabs over the top of the picture, the account name, description and sound over the bottom 450 px or so, and its buttons down the right.

So the vertical picture comes in two layouts, set by `portraitLayout` in [project.config.js](../reference/config):

| | `'social'` (the default) | `'centred'` |
|---|---|---|
| For | TikTok, Instagram Reels, YouTube Shorts | A website, LinkedIn, a phone's own player, a screen at an event |
| The picture (`ctx.frame.content`) | Sits high: 1040 px tall from 250 px down, clear of the app's tabs at the top and buttons down the right | Uses the whole height: 1360 px tall from 190 px down, with even margins |
| The captions | In a band at 1300 px, above where the app writes the account name and description | Near the bottom, at 1570 px |
| The bottom of the frame | About 450 px left empty, for the app to cover | Used: nothing is left empty |
| Each scene | Tighter: less room, so fewer things on screen at once | More room to spread out, or for larger text |
| Watched in the wrong place | Off the apps, the empty strip at the bottom looks unfinished | On the apps, their description covers the captions, and their tabs the top of the picture |
| In the preview with **S** | The safe area, with the parts the app covers shaded | The safe area only |

Neither layout suits both places, so each video uses one. **To ship both**, list them: `portraitLayout: ['social', 'centred']` (the first is the default). The same scenes serve both, `npm run frames` and `npm run status` cover both, and each video is its own render: `npm run render -- --format portrait` for the first and `npm run render -- --format portrait --layout centred` for the second (its file name gets `-centred`).

::: tip Ask Claude
"Ship the vertical video in both layouts", or "use the centred layout". Claude changes `portraitLayout`, checks every scene in each layout, and renders each video when you ask.
:::

To compare them, the **Format** dropdown (and **F**) offers 9:16 in both layouts whatever the setting. `?layout=centred` in the preview's address, or `--layout centred` for `npm run render` and `npm run frames`, tries a layout the project doesn't list. The exact areas are in [Formats and safe areas](../reference/formats).

![The preview in 9:16, with the safe area shown: the title and logo inside the pink box, a caption in the band below, and the parts the app covers shaded](/shots/preview-vertical.png)

**S** in the preview shows:
- the **pink** box, clear of the apps' buttons and labels;
- the **blue** box, where a scene's pictures and text go (above the captions);
- in the social layout, shading over what the app covers.

## See it on a phone

The **Phone preview** menu (or **P**) shows the picture on a phone's screen, with its status bar, camera cut-out and home bar over it. It changes only the preview: renders are the same.

| Phone | Screen (points) | What it shows |
|---|---|---|
| Small Android | 360 × 800 | A tall, narrow screen: the most cropped from the sides |
| iPhone SE | 375 × 667 | A small screen of almost exactly 9:16: the whole picture, at its smallest |
| iPhone 15/16 | 393 × 852 | The usual iPhone |
| iPhone Pro Max | 430 × 932 | A large iPhone |
| Pixel 8 | 412 × 915 | A usual Android |

Most phones are taller than 9:16, so the menu beside it chooses what an app does about that:
- **Fit (bars)**, the default, shows the whole picture, with bars above and below.
- **Fill screen (crop edges)** covers the screen, and loses the sides: about 9% from each on an iPhone 15. Most short-video apps do this.

The phone is drawn at about its real size, so you can judge whether text is readable. Browsers don't know how big your monitor is, so check it once: choose your own phone (or the nearest), hold it up to the screen and drag **Match size** until the two match. The line under the phone says whether you have done this for the screen you're on. The setting is remembered for each screen, and double-clicking the slider resets it. If the phone is too big for the window, it is shown smaller and the line under it says so; **Match size** then has no visible effect until you make the window taller, or go full screen with F11.

**S** also works here: the shading of what the app covers is cropped along with the picture, and the strips the phone itself covers are marked.

A 16:9 video can be checked too. It is shown on an upright phone as it would be in a feed, at the full width; tick **Sideways** for full-screen playback.

## Captions

Vertical video is mostly watched with the sound off, so in portrait the captions are drawn into the picture, in short chunks, in a band above the apps' buttons. `--captions off` turns that off, and `--captions on` draws them into a 16:9 render too. The file name says so (`-nocaptions`, `-captions`). A brand can restyle them (its `subtitle` device).

## Writing a portrait layout

::: tip Ask Claude · /add-format
You rarely need to write one by hand. `/add-format` writes a portrait layout for every scene from its 16:9 one, and for one scene you can ask "give scene 4 a portrait layout". After that, when you ask for a change to a scene, `/build-scenes` changes both layouts and `/check-scene` checks both. The notes below help you review its work, or write a layout yourself.
:::

See [s08-list.js](https://github.com/hsma-tools/animation-template/blob/main/src/scenes/s08-list.js) for a simple one, and [s02-example.js](https://github.com/hsma-tools/animation-template/blob/main/src/scenes/s02-example.js) for one that shares its animated parts with the 16:9 layout.

- Keep the content (strings, lists) and any drawing both layouts share at the top of the scene file, as plain data or functions. Only the placement differs.
- Place everything from `ctx.frame.content` (`{ x, y, w, h, cx, cy }`), never from fixed numbers, so the layout fills either portrait layout.
- `stack(box, heights)` from `src/lib/stack.js` places blocks one below another and shares out the spare height.
- Text at 44 px or more, headings 80 px or more, wrapped to about 14 to 18 characters. One idea at a time. More in [STYLE.md](https://github.com/hsma-tools/animation-template/blob/main/STYLE.md).
- Use the same cues as the 16:9 layout.

## Without opting in

`?format=portrait` in the preview's address, or `npm run render -- --format portrait`, works in any project. A scene with no portrait layout of its own is letterboxed. The demo scenes have one; your new scenes won't until you write it. Handy for a one-off clip, but not readable enough to publish widely.

## Vertical first

`formats: ['portrait', 'landscape']` makes the vertical version the default, and each scene's `build(ctx)` is then the 16:9 layout. A scene without one is **pillarboxed** in 16:9 (its vertical picture, scaled into the middle). `/add-format` adds 16:9 layouts to a vertical animation too.

The [web page](./sharing#a-web-page-for-the-video) always shows the 16:9 video: render it with `npm run render -- --format landscape` before `npm run site`. A project with only `formats: ['portrait']` needs two renders for the page: `npm run render` and `npm run render -- --captions off`.
