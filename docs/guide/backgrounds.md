# Background colours

By default the whole animation sits on the brand's main colour. Two other modes let the background change between scenes, with a diagonal sweep where it changes.

| Mode | What happens |
|---|---|
| `single` | One colour throughout (the default) |
| `dark` | Scenes vary among the brand's dark colours. Text stays light |
| `mixed` | Dark and light colours. On a light background, text, accents, logos and brand icons switch to their dark versions |

Set the mode in [project.config.js](../reference/config) (`background`). In the preview, the **Background** dropdown (or **G**) switches it live, and `?bg=mixed` in the address picks it on load. **★ Save as default** in the same box writes it into `project.config.js`. `npm run render -- --bg mixed` renders in another mode, adding `-bg-mixed` to the file name.

::: tip Ask Claude · /storyboard, /build-scenes
"Use the mixed background mode", or "make the key number in scene 5 stand out". `/storyboard` picks each scene's role from its content, `/build-scenes` keeps to it, and `/check-scene` checks every scene in `mixed` mode too, where text may land on a light background.
:::

## Roles, not colours

The background is **not** rotated for variety. Each scene asks for a **role** that suits its content, in its scene file:

| Role | For |
|---|---|
| `main` | Most scenes |
| `section` | A change of topic |
| `emphasis` | A key number, quote or call to action |
| `calm` | A list, dense text, a summary |

```js
export default {
  background: 'emphasis',
  // …
};
```

Each brand decides what each role becomes in each mode (`surfaces` and `backgrounds` in its `theme.js`). [STYLE.md](https://github.com/hsma-tools/animation-template/blob/main/STYLE.md) lists them for the demo brands.

Because a scene may land on a light surface in `mixed` mode, use the `theme` colours (`theme.ink`, `theme.accent`…) for everything, never a fixed colour, and check scenes with `--bg mixed` too.

## Scene changes

Where the colour changes, the outgoing scene fades out a little early, the new colour sweeps in, and the next scene fades in after it. Where it doesn't, scenes crossfade. A brand may draw its own transition on the background instead (its `transition` device).

`npm run site` packages the render made in the project's own mode.
