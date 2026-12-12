# Front Matter Schema

Entries in all four `src/content/` collections share the fields below. Omit optional fields that have no value. Astro validates it with Zod at build time; the content check adds privacy and publishing-policy checks.

```yaml
title:
display_title:
subtitle:
date:
updated:
description:
type:
tags: []
status:
visibility:
lang:
featured: false
icon:
cover:
cover_alt:
slug:
```

## Common Fields

- `title`: required complete title used by lists, browser metadata and SEO.
- `display_title`: optional shorter or editorially separated title used on the home directory and as the detail-page `h1`.
- `subtitle`: optional detail-page subtitle shown below the `h1`; useful for translations, explanations or a second title line.
- `date`: first publication or archive date on this site.
- `updated`: last meaningful content update.
- `description`: one or two sentence summary for cards and metadata.
- `type`: `post`, `writing`, `project`, or `log`.
- `tags`: controlled tags from `tags.md`.
- `status`: `seeded`, `in-progress`, `finished`, or `archived`.
- `visibility`: `public` or `unlisted`.
- `lang`: `zh-CN`, `en`, or `ja`.
- `featured`: retained editorial flag. It does not affect ordering.
- `icon`: optional small visual marker.
- `cover`: optional cover image path.
- `cover_alt`: optional alternative text when the cover conveys information; leave empty when the cover is decorative or repeats the title.
- `slug`: required stable ASCII kebab-case route key.

- `route`: optional absolute path with a trailing slash and lowercase kebab-case segments, e.g. `/tests/external-link-preview/`.
- `cover_source`: optional external URL for the image credit.
- `preview`: optional directory label, text excerpt and summary. Omit unused keys.

```yaml
preview:
  label: 音乐随笔
  quote: 那么，一切的故事，便也在结束之后开始。
```

## Writing Fields

```yaml
category: fiction | poetry | essay | worldbuilding | translation
series:
maturity: polished | developing | seed
```

## Project Fields

```yaml
category: code | coursework | event | creative | music | visual | research
role:
start:
end:
links: []
media_heavy: false
media_note:
theme: default | cg-rgba
presentation:
  url:
  title:
  aspect_ratio:
```

Projects may supply a comparison of positive percentage reductions for the directory preview. The PBR project reads the same values from `frontmatter.comparison` in MDX. Each percentage must be greater than zero and at most 100. The longest bar fills the available width.

```yaml
comparison:
  label: 平均 HDR 误差降幅 · 相比 PCA
  values:
    - { label: Corset, percent: 8.50 }
    - { label: Lantern, percent: 60.70 }
    - { label: BoomBox, percent: 5.20 }
```

## Rules

- `visibility: public` is required for active listing.
- `visibility: unlisted` content should not appear in Home, Archive, Writing, or Projects lists.
- `visibility: private` must not be committed.
- Authors must make the publishing decision in each file; `visibility` has no implicit public default.
- `status: draft` should not be used in public directories; strict checks fail on it.
- Update `updated` for meaningful content changes, not typo-only or style-only edits.
- `type` must match its `src/content/` collection: `posts` → `post`, `writing` → `writing`, `projects` → `project`, `logs` → `log`.
- `theme: cg-rgba` is a scoped project-page accent, not a site-wide theme.
- `presentation` is optional and describes a same-origin deck embed. Use an existing site path ending in a slash, a title and a positive integer ratio such as `16:9`. The project layout adds the embed once, after the body. Its page must remain usable without JavaScript.
- Keep `title` complete even when `display_title` or `subtitle` is used. Do not shorten the canonical title for layout reasons.
- When `display_title` is absent, detail pages use `title` and retain a length-based fallback for medium and long strings.
- Use `subtitle` only when the title naturally contains an original/translated title, title/explanation or main/subtitle relationship; ordinary long titles should rely on automatic sizing.

## Typst Source Fields

Typst-authored content can use optional output fields:

```yaml
source_format: typst
typst_source:
html_output:
pdf_output:
outputs: []
```

HTML output is experimental. Keep PDF output local or link to an already public external copy. The repository check rejects PDF files.

## Presentation

Rows show the title, category label and update date. The home preview chooses a project comparison, a cover, an excerpt, a subtitle or the title, in that order. Descriptions supply metadata and the default preview summary. Detail pages include the publication date. A separate update date appears only when it differs. The UI language is configured separately from the entry language.
