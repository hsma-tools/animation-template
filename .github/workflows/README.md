# Workflows

## `docs.yml`: the template's documentation site

`docs.yml` builds the documentation in [`docs/`](../../docs/) and publishes it to GitHub Pages at
https://hsma-tools.github.io/animation-template/.

**In a project made from this template it does nothing.** Each job starts with
`if: github.repository == 'hsma-tools/animation-template'`, so in any other repository GitHub skips it. It
can't fail, it sends no emails, and it never touches a video page you publish with GitHub Pages yourself.

**You can delete it.** A project doesn't need its own copy of the documentation. To remove it, delete:

- `.github/workflows/docs.yml` (and this README, or the whole `.github/` folder if nothing else is in it);
- the `docs/` folder;
- the `docs`, `docs:build` and `docs:shots` scripts in `package.json`.

Nothing else depends on them. Claude reads `CLAUDE.md` and the skills in `.claude/skills/`, not `docs/`.

## For the template's maintainers

- One-off setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
- It runs on a push to `main` that changes `docs/`, `tools/` or this workflow, and by hand from the
  **Actions** tab (**Docs → Run workflow**).
- To check the site locally: `npm run docs` (it installs the docs' own packages into `docs/node_modules/`
  the first time), and `npm run docs:build` for the full build with its checks.
