# Content Model

## Types

`post`
: Complete standalone articles, including essays, reviews, technical notes, learning summaries, and reflective long-form writing.

`writing`
: Creative text works, including fiction, poetry, literary essays, worldbuilding, translation, adaptation, and developed creative fragments.

`project`
: Bounded outputs or activities, including code, coursework, events, creative works, music, visual work, and research.

`log`
: Public maintenance, progress, migration, or learning records. Logs appear in the archive. The home directory omits them.

## Source Directories

- `src/content/posts/`
- `src/content/writing/`
- `src/content/projects/`
- `src/content/logs/`

Each collection uses Astro's build-time `glob()` loader. Markdown remains the default; MDX is reserved for pages that need repository-owned Astro components.

## URLs

- `/posts/:slug/`
- `/writing/:slug/`
- `/projects/:slug/`
- `/logs/:slug/`

Every entry declares a stable ASCII kebab-case `slug`; filenames may change without changing the public route. Titles may be Chinese, English, Japanese, or mixed.

All four collections share the content route in `src/pages/[...path].astro`. An explicit `route` overrides the normal URL. The source check reserves top-level indexes, old redirects and static pages. Slugs must be unique within their collection. Routes must be unique across the site.

The home directory and year groups use the most recent meaningful update, with the URL as the tie breaker. Every work appears once. The archive offers a type filter that preserves the selection in the query string. Without JavaScript all public rows remain visible. `featured` remains available to authors and does not override date order.

## Visibility

- `public`: appears in public lists.
- `unlisted`: has a direct URL and a `noindex` directive. Lists and the sitemap omit it. Anyone with the link can still read it.
- `private`: must stay outside this public repository. Content checks and the collection schema reject it, along with drafts.

## Type Routing

Do not create a standalone `notes` collection in v1. Route note-like content by purpose:

- Complete learning or reflective writeups become `post`.
- Creative fragments with clear development intent become `writing`.
- Project-specific notes belong in a project page or project-related log.
- Short maintenance or progress records become `log`.
