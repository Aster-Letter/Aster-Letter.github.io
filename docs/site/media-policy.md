# Media Policy

## Default Location

Store directly served publishing assets under `public/assets/` by content type and slug.

```text
public/assets/
  posts/<slug>/
  writing/<slug>/
  projects/<slug>/
  logs/<slug>/
```

Use stable ASCII file names. Prefer `cover.*` for cover images.

## Front Matter

```yaml
cover: /assets/projects/example-project/cover.jpg
```

## Markdown

```markdown
![Screenshot](/assets/projects/example-project/screenshot-01.png)
```

## Rules

- Do not commit private source assets.
- Do not keep Obsidian raw attachment paths in published content.
- Treat external media URLs as source links, not stable asset storage.
- Prefer build-time metadata preview cards for whitelisted media providers instead of default third-party embeds.
- X links may opt into official embeds with `mode="embed"` when media playback or native tweet presentation is required.
- YouTube and Bilibili links may opt into generated iframe embeds with `mode="embed"`; the build script creates the trusted embed URL from provider metadata.
- Do not download or commit external preview images by default; use remote thumbnail URLs returned by provider metadata when available.
- Cards must work without covers.
- Home, Archive, and card views should not load large originals.
- Published raster files must be 3 MiB or smaller; the build check enforces this limit.
- For large illustrations, publish responsive AVIF/WebP variants plus a lightweight compatibility fallback. Keep source-resolution originals only in the ignored local workspace or an external archive.
- Article videos use `preload="none"` and are activated near the viewport; provide direct links for no-JavaScript fallback.

The shared `Picture.astro` component checks local sibling files at build time. For `cover.png`, supply `cover.avif`, `cover.webp` or width variants such as `cover-960.webp`. The width in the filename must match the image. Gallery, cover and article components share this convention. File conversion remains an authoring step.

## Whitelisted Preview Providers

Current and planned preview-card providers are:

- `pixiv`
- `x`
- `youtube`
- `bilibili`
- `netease_music`
- `zhihu`

If a remote preview image is unavailable, show a text media card with an outbound source link.

Provider capabilities and implementation notes are tracked in `docs/site/external-link-providers.md`.

Provider stability should guide implementation order:

- High confidence: `youtube`
- Medium confidence: `bilibili`, `netease_music`, `pixiv`, `x`
- Best-effort only: `zhihu`

## Link Preview Cache

External preview data is cached in `src/data/link-previews.json` and refreshed by:

```powershell
python scripts/update_link_previews.py
```

The cache stores source URL, provider, title, description, author, site name, remote thumbnail URL, generated safe embed URL, fetch time, and status. Fetch failures must not block publishing; the site renders a text-only card with the outbound link.

## Project Decks and Video

- Put a self-contained same-origin deck under `public/projects/<slug>/deck/`.
- Embed it lazily with a title, keyboard instructions, new-page fallback and `prefers-reduced-motion` support.
- Use `?mode=preview` only for the in-page quick tour. The canonical deck URL keeps full manual timing.
- Keep videos opt-in and non-autoplaying. Do not publish source edits, identity-bearing submissions, captions without their media, or unreleased full-course videos.

The PBR deck starts as a scrollable document with video links. When the player initializes, it switches to the slide stylesheet and enables its controls.
