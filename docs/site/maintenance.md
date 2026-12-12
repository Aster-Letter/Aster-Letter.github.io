# Maintenance Workflow

## Local Preview

Install Node 24 and npm, then run:

```powershell
npm ci
npm run dev
```

Open the local server URL printed by Astro.

Generated browser and build artifacts can be removed safely with:

```powershell
npm run clean
```

The command has a fixed allowlist and never removes `node_modules/`, source files or `local-workspace/`.

## Content Check

Zod validates collection structure during `astro check` and build. The repository check fails on private or draft content, forbidden local paths, identity markers and prohibited CG deliverables.

Run before publishing:

```powershell
npm run check
```

`npm run check` includes YAML publication checks, content routing and sorting tests, link-preview tests and `astro check`. Drafts and `visibility: private` always fail in tracked collections.

Run the external-link preview regression tests after changing provider discovery or fetching:

```powershell
npm run test:links
```

## Built output and browser tests

```powershell
npm run build
npm run check:dist
npm run test:browser
```

`check:dist` compares generated URLs to the source manifest and checks local references, canonical links, indexing directives and sitemap membership. Keep the legacy URL tests in `scripts/content.test.mjs` up to date when a deliberate migration introduces redirects.

The Playwright suite uses local Chrome by default. Use `$env:BROWSER_CHANNEL = 'msedge'` in PowerShell to run it with Edge. It serves the current `dist/` through browser request routing and blocks external requests. It covers directory order, previews, keyboard navigation, touch, media selection and static deck reading. External service availability is outside this test.

`npm run build:ci` also refreshes the link cache before building and runs the browser checks after validating `dist/`. The CI environment needs Chrome or the configured channel.

## Publishing Checklist

- New content uses the shared front matter schema.
- `visibility` is correct.
- No `private` content is committed.
- Public list pages show the expected items.
- `npm run build` and `npm run check:dist` pass locally or in GitHub Actions.
- Large assets are not loaded by cards or index pages.
- No published raster image exceeds the 3 MiB build budget.
- Project deck preview and canonical manual mode both work with keyboard controls and reduced motion.

## Documentation Updates

- Update `docs/site/` when content rules, workflow, or schema change.
- Update local `docs-agent/` indexes when the agent-facing plan or structure changes.

## Local-Only Workspace

Unpublished drafts, source-resolution images and retired Jekyll utilities live under the ignored `local-workspace/`. Nothing in that directory may be required for a clean clone to build the public site.
