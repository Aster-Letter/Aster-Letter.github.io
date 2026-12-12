# Site Architecture Migration Record

Status: completed on the `aster/astro-migration` branch

The Jekyll v1 implementation established Aster Letter's four content types, stable routes, Quiet Observatory visual language and fail-closed publishing rules. It is preserved by the annotated tag `jekyll-v1-baseline-20260817`.

The active implementation uses Astro 7, Node 24, npm, TypeScript strict, build-time content collections and static GitHub Pages output. Existing public and unlisted routes are retained; `/projects/site-refactor-v1/` redirects to the maintenance log at `/logs/site-refactor-v1/`.

Astro pages and components own presentation, Markdown/MDX entries own published content, Zod owns structural validation, and `scripts/check-content.mjs` owns repository/privacy policy checks. The site intentionally has no client UI framework, SSR adapter, CMS, search, comments or RSS.
