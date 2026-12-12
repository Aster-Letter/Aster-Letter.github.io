# Design and Composition System

## Why Astro Changes the Editing Model

Astro renders the site as static HTML, but MDX entries may compose typed Astro components at build time. This makes richer editorial layouts possible without adding React, a client-side router, or a UI framework.

The useful boundary is:

- Markdown for ordinary prose.
- MDX plus static Astro components for project evidence, responsive media and structured results.
- Small browser scripts only for behavior that cannot exist in static HTML, such as deck playback and deferred video loading.
- Astro islands only when a future feature needs persistent client state; they are not the default solution for layout.

## Layout ownership

- `BaseLayout` owns metadata, indexing directives, the shared header and footer. `Brand.astro` uses the star in `public/assets/favicon.svg` as a mask. Replace that SVG to update the mark and browser icon.
- `src/pages/index.astro` renders the dark directory. It keeps ordinary links in the initial HTML, with an optional side preview above 800px. Pointer hover and keyboard focus change the preview. Tapping a row opens the work directly.
- `IndexLayout` renders years and rows for the archive, writing and project indexes. Archive rows retain full titles.
- `ReadingLayout` uses the light Quiet Observatory reading column, capped at 760px. The heading uses `display_title` or `title`. The optional `subtitle` sits above the date.
- `ProjectLayout` adds links, media information, composition CSS and an optional deck. Only projects selecting `cg-rgba` link the CG theme, which expands the article to 1040px. Text paragraphs retain the reading width.

## Project Composition Primitives

Project MDX may import the components under `src/components/project/`.

### MediaText

Use when an image and its interpretation must be read together:

```mdx
<MediaText
  eyebrow="02 · LONG TRAINING"
  title="Lantern：收益何时出现"
  side="left"
  ratio="media-wide"
  src="/projects/example/figure.png"
  alt="可独立理解图片证据的替代文本"
  caption="实验条件与这张图能证明什么。"
>
  <p>解释证据、条件和不能推出的结论。</p>
</MediaText>
```

- `side`: `left` or `right`; mobile output always returns to media-first semantic order.
- `ratio`: `media-wide` or `balanced`.
- `tone`: `paper` or `ink`; dark treatment is reserved for a genuine chapter change or dark media.

### EvidenceFigure

Use for comparison montages that need the full project content width. A caption is required because the figure should state its test conditions and evidentiary role.

### MetricStrip

Use for a small set of real, directly comparable results. It is not a decorative statistics component and should not contain invented or context-free numbers.

## Composition Rhythm

- Start with the problem and a conditional one-sentence verdict.
- Keep method and assumptions in the reading column.
- Use a full-width evidence figure for broad comparisons.
- Alternate split sections only when image and explanation are tightly coupled.
- Return to the reading column for limitations and conclusions.
- Keep captions adjacent to media; do not place an explanatory paragraph several screens below its figure.
- On narrow screens, preserve DOM order and stack media before interpretation.

## Media and Motion

- Published raster files must remain below 3 MiB; prefer responsive AVIF/WebP sources with a lightweight fallback.
- Article videos use `preload="none"` and receive their source near the viewport.
- Embedded project decks use `?mode=preview`; they auto-advance in roughly one minute and pause off-screen.
- The canonical deck URL remains manual and retains full presentation timing.
- Reduced-motion users never receive automatic deck playback.

## Good Next Expansions

The current architecture can later support additional project themes, data-driven comparison tables, generated project indexes and small interactive diagrams. Add these as typed, reusable primitives after a second real project demonstrates the need. Avoid introducing a client framework merely to change page arrangement.
