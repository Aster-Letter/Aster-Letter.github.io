# Aster-Letter.github.io

Aster Letter is a personal knowledge and works archive built with Astro 7 and GitHub Pages.

The home directory lists writing, posts and projects by most recent content update. The archive also includes maintenance logs. Each entry has a static URL. Desktop previews and interactive project presentations enhance the HTML pages.

## Local Preview

Install Node 24 and npm, then run:

```powershell
npm ci
npm run dev
```

## Content Check

Run before publishing:

```powershell
npm run check
npm run build
npm run check:dist
npm run test:browser
```

The browser suite uses installed Chrome by default. See [maintenance](docs/site/maintenance.md) for browser options and the CI build.

## Maintenance Docs

Tracked maintenance documentation lives in `docs/site/`.

The Chinese writing and migration workflow is documented in `docs/site/content-authoring.md`.

Local agent planning memory lives in `docs-agent/`, which is intentionally ignored by Git.
