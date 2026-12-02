# Making the visuals wait

Each scene animates at `cue('name')`, the moment the word after `[[name]]` is spoken. Sometimes a picture needs longer on screen than the words give it. Then **the narration waits**: the visual is never cut short, and the audio is never edited.

::: tip Ask Claude · /build-scenes
You don't need to set these numbers yourself. Say what you want: "hold the chart for two more seconds", "let the title sit a moment before scene 3 starts", "make the crowd appear on the word *queue*". `/build-scenes` adds the hold, margin or new cue, and never edits a recording. This page explains what it changes.
:::

## Holds

In the scene module:

```js
holds: { why: 2.0 },
```

keeps at least 2 seconds after the `why` cue before the next clip starts. A hold can also follow a whole clip: `holds: { 's04-c1': 1.5 }`.

## The scene's own margins

| Option | Default | What it does |
|---|---|---|
| `lead` | 0.5 s | From the start of the scene to its first clip |
| `tail` | 1.0 s | From the end of its last clip to the end of the scene |
| `minDuration` | none | The scene lasts at least this long |
| `fadeIn`, `fadeOut` | 0.5 s | How long the scene takes to fade in and out |

Clips within a scene are 0.4 s apart unless a hold makes it longer.

## A new timing point

To start something at a moment that has no cue, add a marker to the script, such as `[[chart]]`. Adding or moving a marker never makes a recording stale. For a small nudge, use an offset: `cue('chart', 0.3)` is 0.3 s after it.

Never write a time in seconds yourself: the next recording would move everything else.
