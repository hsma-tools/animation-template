# Brands and the brand pack

A **brand** is a set of colours, fonts, a logo, and a way of drawing cards, headings, people and backdrops. Every scene works in every brand, because scenes only ask for things by name.

::: tip Ask Claude
"Use the paper brand." "Make a brand from our logo, colours and fonts" (see [Make a brand](../start/design#make-a-brand) for what to give it). "Add the brand pack" (you need access to it). After any change, `/check-scene` checks the scenes in every installed brand.
:::

## Choosing one

Set `brand` in [project.config.js](../reference/config). In the preview, the **Theme** dropdown (or **B**) switches live, and `?brand=<name>` in the address picks one on load. **★ Save as default** beside it writes the one showing into `project.config.js`, so every fresh preview and every render uses it. `npm run render -- --brand <name>` renders another, adding `-<name>` to the file name.

Two brands are built in. They belong to no organisation, so the template runs as it is:

- **`demo`** (Demo: Slate): dark slate, amber accent, Lexend, rounded and flat. No logo file, so it shows a dashed logo placeholder.
- **`paper`** (Demo: Paper): warm paper with charcoal text and a terracotta accent, Outfit with uppercase Bebas Neue headings, square corners, a faint dot grid, and its own wordmark in dark and light versions.

If `project.config.js` names a brand that isn't installed, the preview and the render fall back to `demo` and say so.

**Logos:** `logo(parent, 'brand')` draws the active brand's own logo, or the dashed placeholder where it has none.

**Icons:** `icon(parent, 'school')` draws a Material Symbol in any brand. A brand may bring its own set, used as `icon(parent, '<set>:<name>')`.

To make your own, see [Make a brand](../start/design#make-a-brand). The full list of tokens and devices is in the [brand API](../reference/brand-api).

## The brand pack

An organisation's brand (its logos, brand fonts, toolkit images and the values from its guidelines) usually can't be published. So brands other than the two demos live in a separate, private repository, the **brand pack**, added to a project as a git submodule: a repository kept inside another, here in the project's `brands/` folder.

### Installing it

You need read access to the pack on GitHub, and its address, from whoever manages it. Then, on your own computer, the easiest way is to ask Claude, giving the pack's address:

> Add the brand pack at `https://github.com/<organisation>/<pack>`.

::: warning Not in a Codespace
A Codespace can only read the repository it was made from, so it can't fetch a private brand pack. Use a brand pack on [your own computer](../start/on-your-computer#install). In a Codespace, use the demo brands, or [make a brand](../start/design#make-a-brand) inside the project itself.
:::

To do it yourself, use **one** of these, depending on where you're starting from. Type it in a terminal in the project's folder, except the last, which makes the folder.

**The project doesn't point at your pack yet.** A project made from this template points at `hsma-tools/animation-brands`, the pack the template is developed with; most organisations will have their own. `git config -f .gitmodules submodule.brands.url` shows which. Point `brands` at yours, and fetch its latest version:

```sh
git submodule set-url brands <brand-pack-url>
git submodule update --init --remote brands
```

Then commit the two changes, `.gitmodules` and `brands`, so the project records the pack. (In a project with no `brands` entry in `.gitmodules` at all, use `git submodule add <brand-pack-url> brands` instead.) The pack's repository can have any name, but keep `brands` at the end of these commands: it's the folder the template looks in. Without it, git names the folder after the repository, and the template doesn't find the pack.

**The project already points at your pack, but `brands/` is empty.** That's how a copy made with a plain `git clone` starts, or a new project when your pack is the one it already points at. Fetch the pack:

```sh
git submodule update --init brands
```

**You're copying a project that uses your pack to a new computer.** Clone the project and its pack together:

```sh
git clone --recurse-submodules <project-url>
```

Then stop `npm run dev` (**Ctrl+C**) and start it again. The pack's brands appear in the preview's **Brand** menu. To make one the project's default, set `brand` in [project.config.js](../reference/config), or ask Claude to use it.

### How it works

- **Finding it:** the template finds `brands/index.js` by itself and adds its brands to the two demos. `npm install`, `dev`, `status`, `render`, `frames` and `site` all check; `npm run brands` checks again by hand.
- **Without access:** `brands/` stays empty and everything works in the demo brands.
- **Versions:** each project records the exact pack version it uses, so an old project keeps rendering the same after the pack changes. See [Keeping the pack up to date](#keeping-the-pack-up-to-date).
- **Its own rules:** the pack's README explains its brands, and its `STYLE.md` and `CLAUDE.md` add their rules.

### Keeping the pack up to date

`brands/` is a git repository of its own, inside the project's. The project doesn't hold the pack's files: it records one commit of the pack, the version it uses. Git compares that record with the commit checked out in `brands/`. When they differ, `git status` shows `modified: brands (new commits)`, and VS Code's Source Control panel lists `brands` as a change, even though no file was edited.

To see which it is, any of these:

- `git submodule status`: a `+` before the commit means `brands/` is on a different commit than the project records.
- `git diff brands`: the two commits. `-` is the recorded one, `+` the one checked out.
- `git -C brands status`: edits inside the pack itself, if any.

**Taking up a newer pack.** The pack has moved on, and you want this project to use it:

```sh
git -C brands pull
npm run frames -- --scene all   # check every scene in the new pack's brands
git add brands
git commit -m "Brand pack: take up <what changed>"
```

Commit only the `brands` entry, once the scenes look right. An older project can stay on its old pack for as long as you like.

**After pulling a project.** If someone else moved the project to a newer pack, `git pull` updates the record but not `brands/` itself, so `brands` shows as changed the other way round, behind what's recorded. Bring it level with:

```sh
git submodule update brands
```

Don't commit `brands` in that state: that would move the project back to the older pack.

**Changing a brand from inside a project.** If you fix or add something in `brands/`, it belongs to the pack, not the project. Save it in the pack first, then record it in the project:

```sh
git -C brands add -A
git -C brands commit -m "NIHR: <what changed>"
git -C brands push              # first: the pack's own repository
git add brands
git commit -m "Brand pack: record <what changed>"
git push                        # then the project
```

Push the pack before the project. If the project records a pack commit that is only on your computer, everyone else's clones and Codespaces fail to fetch it (`… did not contain <commit>. Direct fetching of that commit failed`, or in older git `not our ref` or `reference is not a tree`). You need write access to the pack. Without it, ask whoever manages the pack to make the change. Claude doesn't commit inside `brands/` or record a new pack commit unless you ask it to.

## Making a pack

A pack is worth making when your organisation's brands are to be shared between projects, or can't be published. For a brand used in one project only, [make it in the project](../start/design#make-a-brand) instead. Do this on your own computer: a Codespace can't fetch a private pack.

1. **Make the pack's repository.** On GitHub, open the [brand pack template](https://github.com/hsma-tools/animation-brand-pack), click **Use this template → Create a new repository**, choose the owner (your organisation, if colleagues will use it), give it a name, and choose **Private**. It starts with no brands.
2. **Point a project at it.** In a project on your own computer, ask Claude "Use the brand pack at `https://github.com/<organisation>/<pack>`", or follow [Installing it](#installing-it) ("The project doesn't point at your pack yet").
3. **Make the brands.** Type `/make-brand` and give Claude your logo, colours, fonts and guidelines. It puts the brand in `brands/`, writes its rules into the pack's `STYLE.md`, checks the contrast, and shows you stills in every background mode. See [Make a brand](../start/design#make-a-brand).
4. **Save it.** The pack is its own repository: commit and push it first, then record it in the project. See [Changing a brand from inside a project](#keeping-the-pack-up-to-date), or ask Claude to save both.
5. **Share it.** On GitHub, in the pack's **Settings → Collaborators and teams**, give colleagues **Read** access. Then they can add it to their projects.

What a pack holds, for checking its work:

- an `index.js` that exports `brands` (name → brand) and `requiresBrandApi` (the [brand API](../reference/brand-api) version it was written for);
- one folder per brand, shaped like `src/brands/demo/`, with its own fonts and images in its `assets/`;
- a `README.md`, a `STYLE.md` with each brand's rules, and a `CLAUDE.md` with the rules for Claude.

Brand code imports from the template only through `src/brand-api.js`. Don't give the pack a `package.json`.
