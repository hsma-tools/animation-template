# Brands and the brand pack

A **brand** is a set of colours, fonts, a logo, and a way of drawing cards, headings, people and backdrops. Every scene works in every brand, because scenes only ask for things by name.

::: tip Ask Claude
"Use the paper brand." "Make a brand from our logo, colours and fonts" (see [Make a brand](../start/design#make-a-brand) for what to give it). "Add the brand pack" (you need access to it). After any change, `/check-scene` checks the scenes in every installed brand.
:::

## Choosing one

Set `brand` in [project.config.js](../reference/config). In the preview, the **Brand** dropdown (or **B**) switches live, and `?brand=<name>` in the address picks one on load. `npm run render -- --brand <name>` renders another, adding `-<name>` to the file name.

Two brands are built in. They belong to no organisation, so the template runs as it is:

- **`demo`** (Demo: Slate): dark slate, amber accent, Lexend, rounded and flat. No logo file, so it shows a dashed logo placeholder.
- **`paper`** (Demo: Paper): warm paper with charcoal text and a terracotta accent, Outfit with uppercase Bebas Neue headings, square corners, a faint dot grid, and its own wordmark in dark and light versions.

If `project.config.js` names a brand that isn't installed, the preview and the render fall back to `demo` and say so.

**Logos:** `logo(parent, 'brand')` draws the active brand's own logo, or the dashed placeholder where it has none.

**Icons:** `icon(parent, 'school')` draws a Material Symbol in any brand. A brand may bring its own set, used as `icon(parent, '<set>:<name>')`.

To make your own, see [Make a brand](../start/design#make-a-brand). The full list of tokens and devices is in the [brand API](../reference/brand-api).

## The brand pack

An organisation's brand (its logos, brand fonts, toolkit images and the values from its guidelines) usually can't be published. So brands other than the two demos live in a separate, private repository, the **brand pack**, added to a project as a git submodule at `brands/`:

```sh
git submodule add <brand-pack-url> brands      # add it to a project
git clone --recurse-submodules <project-url>    # clone a project together with its pack
git submodule update --init brands             # fetch the pack in a clone made without it
```

- **Finding it:** the template finds `brands/index.js` by itself and adds its brands to the two demos. `npm install`, `dev`, `status`, `render`, `frames` and `site` all check; `npm run brands` checks again by hand.
- **Without access:** `brands/` stays empty and everything works in the demo brands.
- **Versions:** each project records the exact pack version it uses, so an old project keeps rendering the same after the pack changes. To take up a newer pack, run `git -C brands pull`, check the scenes, and commit the changed `brands` entry.
- **In a Codespace:** `git submodule update --init brands` adds it, if your GitHub account can read the pack.
- **Its own rules:** the pack's README explains its brands, and its `STYLE.md` and `CLAUDE.md` add their rules.

## Making a pack

A folder with:

- an `index.js` that exports `brands` (name → brand) and `requiresBrandApi` (the [brand API](../reference/brand-api) version it was written for);
- one folder per brand, shaped like `src/brands/demo/`.

Brand code imports from the template only through `src/brand-api.js`. Don't give the pack a `package.json`.
