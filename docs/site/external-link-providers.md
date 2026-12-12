# External Link Provider Notes

Status: provider implementation and maintenance notes
Last updated: 2026-07-14 (Asia/Shanghai)

This document records what external media providers can be parsed during the static Astro build. The site keeps build-time metadata cards as the default presentation and only opts into provider embeds when native playback or interactive rendering is useful.

## Provider Feasibility

| Provider | Stability | Build-time data | Embed option | Notes |
| --- | --- | --- | --- | --- |
| `youtube` | High | Implemented: title, channel, channel URL, thumbnail and provider name from oEmbed | Generated `youtube-nocookie.com` iframe | No API key is required. Remote oEmbed iframe HTML is discarded; the script generates the trusted embed URL. |
| `bilibili` | Medium-high | Implemented: title, owner, cover, description, duration, stats and `cid` from `x/web-interface/view` | Generated `player.bilibili.com/player.html` iframe | Canonical `/video/BV...` URLs are supported. No nonexistent oEmbed endpoint is used. |
| `netease_music` | Medium | Song title, artist/album description, cover image, site name from Open Graph metadata | `music.163.com/outchain/player` iframe for songs, playlists, or albums where IDs are known | Treat as an audio provider. Prefer a compact audio card over the large media-card shape. |
| `zhihu` | Low | Direct script fetches may receive HTTP 403; authored/browser-assisted metadata seeds are supported | None by default | Do not depend on automatic parsing. Use a verified `title` plus `description`, `author`, or `image` as a reusable authored fallback. |

Existing providers:

| Provider | Stability | Current handling |
| --- | --- | --- |
| `pixiv` | Medium | Static preview card from fetched metadata or curated fields. Remote thumbnails may fail and must degrade to a text card. |
| `x` | Medium | Static card or explicit official oEmbed with `mode="embed"`. Official widgets may be blocked by browser extensions, privacy settings, or network policy. |

## Provider Adapter Seam

`scripts/update_link_previews.py` exposes one internal provider-fetching interface through `PROVIDER_FETCHERS`. YouTube, Bilibili, X, and generic Open Graph fetchers are concrete adapters at that seam. All adapters normalize their output into the cache schema; the Astro `MediaCard` component remains the only authoring entry point.

Remaining provider order:

1. NetEase Cloud Music: add a provider-specific adapter and compact audio rendering after the video surface stabilizes.
2. Zhihu: keep the generic best-effort text/link adapter until a reliable public metadata source is identified.

## Cache Schema Direction

`src/data/link-previews.json` schema version 3 remains keyed by source URL. Provider adapters may add fields beyond the common set, but cards depend only on safe optional fields.

Common fields:

```json
{
  "url": "https://example.com/source",
  "provider": "youtube",
  "kind": "video",
  "title": "Example title",
  "description": "Example description",
  "author": "Example author",
  "author_url": "https://example.com/author",
  "site_name": "Example",
  "image": "https://example.com/thumbnail.jpg",
  "embed_url": "https://example.com/embed",
  "html": "<iframe ...></iframe>",
  "duration": 123,
  "published_at": "2026-07-06T00:00:00+00:00",
  "fetched_at": "2026-07-06T00:00:00+00:00",
  "status": "ok"
}
```

Provider-specific examples:

- Bilibili may store `bvid`, `aid`, `cid`, `page`, `stat`.
- NetEase Cloud Music may store `media_id`, `media_type`, `album`, `artist`.
- X may store official oEmbed `html` and `embed_type`.

## Current Implementation

1. Provider discovery is restricted to the documented whitelist; ordinary links outside it are not fetched.
2. YouTube and Bilibili use provider-specific adapters and generated iframe URLs.
3. Generic Open Graph remains the fallback path for failed specialized adapters and the default adapter for Pixiv, NetEase Cloud Music, and Zhihu.
4. X is the only adapter allowed to cache trusted raw embed HTML.
5. `/tests/external-link-preview/` covers static cards for every whitelisted provider (`pixiv`, `x`, `youtube`, `bilibili`, `netease_music`, `zhihu`), plus the available X/YouTube/Bilibili embed modes; unit tests cover discovery, normalization, fallback, and response-size limits.
6. A failed remote fetch remains publishable when the include supplies a verified title plus at least one of description, author or image. The cache records `metadata_source: authored` and retains the fetch error for maintenance diagnostics.

## Test Sources

Use stable, non-private public URLs for local testing. Avoid relying on logged-in-only or region-restricted examples.

Suggested endpoint checks:

- YouTube oEmbed: `https://www.youtube.com/oembed?format=json&url=<encoded video URL>`
- YouTube iframe: `https://www.youtube-nocookie.com/embed/<video_id>`
- YouTube regression sample: `M7lc1UVf-VE`, the video ID used by the official IFrame Player API documentation.
- Bilibili detail: `https://api.bilibili.com/x/web-interface/view?bvid=<bvid>`
- Bilibili iframe: `https://player.bilibili.com/player.html?isOutside=true&bvid=<bvid>&cid=<cid>&p=1`
- NetEase player: `https://music.163.com/outchain/player?type=2&id=<song_id>&auto=0&height=66`
- Zhihu fallback regression URL: `https://www.zhihu.com/question/2043103002907738805`; the page is valid in an ordinary browser, while the build-time fetch currently receives HTTP 403 and must retain the authored text fallback.

## Acceptance Rules

- Fetch failures must never block publishing.
- A single metadata response must remain within the script's bounded response size.
- The fallback card must remain readable without JavaScript.
- Remote thumbnails must not be downloaded or committed by default.
- Embeds are opt-in unless the provider card is explicitly designed as an interactive card.
- Browser-specific third-party script blocking is acceptable only when the fallback remains usable.
