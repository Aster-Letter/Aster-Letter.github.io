#!/usr/bin/env python3
"""Build a static cache of external link preview metadata."""

from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import pathlib
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser


REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]
CONTENT_DIRS = (
    "src/content/posts",
    "src/content/writing",
    "src/content/projects",
    "src/content/logs",
)
OUTPUT_PATH = REPO_ROOT / "src" / "data" / "link-previews.json"
SCHEMA_VERSION = 3
SCHEMA_KEY = "_schema_version"
RAW_HTML_PROVIDERS = {"x"}
IFRAME_PROVIDERS = {"youtube", "bilibili"}
SUPPORTED_PROVIDERS = {"pixiv", "x", "youtube", "bilibili", "netease_music", "zhihu"}
MAX_RESPONSE_BYTES = 2 * 1024 * 1024
TEXT_LIMITS = {"title": 180, "description": 360, "author": 120, "site_name": 80}
INCLUDE_PATTERN = re.compile(
    r"{%\s*include\s+media_card\.html\s+(?P<attrs>.*?)\s*%}",
    re.IGNORECASE | re.DOTALL,
)
COMPONENT_PATTERN = re.compile(
    r"<MediaCard\s+(?P<attrs>.*?)(?:/?>)",
    re.IGNORECASE | re.DOTALL,
)
ATTRIBUTE_PATTERN = re.compile(
    r"""(?P<key>[A-Za-z_][\w-]*)\s*=\s*(?:"(?P<double>[^"]*)"|'(?P<single>[^']*)'|(?P<bare>[^\s%]+))"""
)
MARKDOWN_LINK_PATTERN = re.compile(r"!?\[[^\]]*\]\((?P<url>https?://[^)\s]+)\)")
STANDALONE_URL_PATTERN = re.compile(r"^\s*(?P<url>https?://[^\s)]+)\s*$", re.MULTILINE)

PROVIDER_PATTERNS = (
    ("pixiv", re.compile(r"(^|\.)pixiv\.net$", re.IGNORECASE)),
    ("x", re.compile(r"(^|\.)(x|twitter)\.com$", re.IGNORECASE)),
    ("youtube", re.compile(r"(^|\.)(youtube\.com|youtu\.be)$", re.IGNORECASE)),
    ("bilibili", re.compile(r"(^|\.)bilibili\.com$", re.IGNORECASE)),
    ("netease_music", re.compile(r"^music\.163\.com$", re.IGNORECASE)),
    ("zhihu", re.compile(r"(^|\.)zhihu\.com$", re.IGNORECASE)),
)


class MetadataParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.in_title = False
        self.title_parts: list[str] = []
        self.meta: dict[str, str] = {}

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() == "title":
            self.in_title = True
            return

        if tag.lower() != "meta":
            return

        attr_map = {
            key.lower(): value
            for key, value in attrs
            if key and value is not None
        }
        name = attr_map.get("property") or attr_map.get("name")
        content = attr_map.get("content")
        if name and content:
            self.meta[name.lower()] = html.unescape(content).strip()

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() == "title":
            self.in_title = False

    def handle_data(self, data: str) -> None:
        if self.in_title:
            self.title_parts.append(data)

    @property
    def title(self) -> str:
        return normalize_space(" ".join(self.title_parts))


def normalize_space(value: str | None) -> str:
    if not value:
        return ""
    return re.sub(r"\s+", " ", html.unescape(value)).strip()


def truncate_text(value: str, limit: int) -> str:
    if len(value) <= limit:
        return value
    return value[: max(limit - 1, 0)].rstrip() + "…"


def parse_include_attrs(raw_attrs: str) -> dict[str, str]:
    attrs: dict[str, str] = {}
    for match in ATTRIBUTE_PATTERN.finditer(raw_attrs):
        value = match.group("double") or match.group("single") or match.group("bare") or ""
        attrs[match.group("key")] = html.unescape(value)
    return attrs


def normalize_url(raw_url: str) -> str:
    return raw_url.strip().rstrip(".,;")


def provider_for_url(url: str) -> str:
    parsed = urllib.parse.urlparse(url)
    host = parsed.netloc.lower().split("@")[-1].split(":")[0]
    for provider, pattern in PROVIDER_PATTERNS:
        if pattern.search(host):
            return provider
    return host.removeprefix("www.") or "source"


def discover_urls(extra_urls: list[str]) -> dict[str, dict[str, str]]:
    discovered: dict[str, dict[str, str]] = {}

    for raw_url in extra_urls:
        url = normalize_url(raw_url)
        if url:
            discovered.setdefault(url, {"url": url, "provider": provider_for_url(url)})

    for dirname in CONTENT_DIRS:
        root = REPO_ROOT / dirname
        if not root.exists():
            continue

        for path in sorted(root.rglob("*")):
            if path.suffix.lower() not in {".md", ".mdx", ".markdown", ".html"}:
                continue
            text = path.read_text(encoding="utf-8")

            for match in INCLUDE_PATTERN.finditer(text):
                attrs = parse_include_attrs(match.group("attrs"))
                url = normalize_url(attrs.get("url", ""))
                if not url:
                    continue
                discovered.setdefault(url, {"url": url})
                discovered[url].update({
                    key: attrs[key]
                    for key in ("provider", "title", "description", "author", "caption", "image")
                    if attrs.get(key)
                })

            for match in COMPONENT_PATTERN.finditer(text):
                attrs = parse_include_attrs(match.group("attrs"))
                url = normalize_url(attrs.get("url", ""))
                if not url:
                    continue
                discovered.setdefault(url, {"url": url})
                discovered[url].update({
                    key: attrs[key]
                    for key in ("provider", "title", "description", "author", "caption", "image")
                    if attrs.get(key)
                })

            for match in MARKDOWN_LINK_PATTERN.finditer(text):
                url = normalize_url(match.group("url"))
                if url:
                    discovered.setdefault(url, {"url": url, "provider": provider_for_url(url)})

            for match in STANDALONE_URL_PATTERN.finditer(text):
                url = normalize_url(match.group("url"))
                if url:
                    discovered.setdefault(url, {"url": url, "provider": provider_for_url(url)})

    for url in list(discovered):
        detected_provider = provider_for_url(url)
        if detected_provider not in SUPPORTED_PROVIDERS:
            del discovered[url]
            continue
        discovered[url]["provider"] = detected_provider

    return discovered


def read_limited_response(response: object, limit: int = MAX_RESPONSE_BYTES) -> bytes:
    data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError(f"Response exceeded {limit} bytes")
    return data


def request_json(url: str, timeout: int) -> dict[str, object] | None:
    request = urllib.request.Request(
        url,
        headers={
            "Accept": "application/json,*/*;q=0.8",
            "User-Agent": "AsterLetterLinkPreview/1.0 (+https://Aster-Letter.github.io)",
        },
    )
    with urllib.request.urlopen(request, timeout=timeout) as response:
        charset = response.headers.get_content_charset() or "utf-8"
        loaded = json.loads(read_limited_response(response).decode(charset, errors="replace"))
        if not isinstance(loaded, dict):
            raise ValueError("Expected a JSON object response")
        return loaded


def request_html(url: str, timeout: int) -> str:
    request = urllib.request.Request(
        url,
        headers={
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "User-Agent": "Mozilla/5.0 AsterLetterLinkPreview/1.0",
        },
    )
    with urllib.request.urlopen(request, timeout=timeout) as response:
        charset = response.headers.get_content_charset() or "utf-8"
        return read_limited_response(response).decode(charset, errors="replace")


def fetch_oembed(url: str, provider: str, timeout: int) -> dict[str, str]:
    endpoint = ""
    if provider == "x":
        endpoint = "https://publish.twitter.com/oembed"
    elif provider == "youtube":
        endpoint = "https://www.youtube.com/oembed"

    if not endpoint:
        return {}

    query = urllib.parse.urlencode({"url": url, "omit_script": "true"})
    data = request_json(f"{endpoint}?{query}", timeout)
    if not data:
        return {}

    result: dict[str, str] = {}
    for source_key, target_key in (
        ("title", "title"),
        ("author_name", "author"),
        ("author_url", "author_url"),
        ("provider_name", "site_name"),
        ("thumbnail_url", "image"),
        ("html", "html"),
        ("type", "embed_type"),
    ):
        value = normalize_space(str(data.get(source_key, "")))
        if value:
            result[target_key] = value
    return result


def fetch_open_graph(url: str, timeout: int) -> dict[str, str]:
    parser = MetadataParser()
    parser.feed(request_html(url, timeout))
    meta = parser.meta
    return {
        "title": (
            normalize_space(meta.get("og:title"))
            or normalize_space(meta.get("twitter:title"))
            or parser.title
        ),
        "description": (
            normalize_space(meta.get("og:description"))
            or normalize_space(meta.get("twitter:description"))
            or normalize_space(meta.get("description"))
        ),
        "site_name": normalize_space(meta.get("og:site_name")),
        "image": normalize_space(meta.get("og:image") or meta.get("twitter:image")),
        "author": normalize_space(meta.get("author") or meta.get("twitter:creator")),
    }


def youtube_video_id(url: str) -> str:
    parsed = urllib.parse.urlparse(url)
    host = parsed.netloc.lower().split(":")[0].removeprefix("www.")
    path_parts = [part for part in parsed.path.split("/") if part]

    candidate = ""
    if host == "youtu.be" and path_parts:
        candidate = path_parts[0]
    elif host in {"youtube.com", "m.youtube.com"}:
        if parsed.path == "/watch":
            candidate = urllib.parse.parse_qs(parsed.query).get("v", [""])[0]
        elif len(path_parts) >= 2 and path_parts[0] in {"embed", "shorts", "live"}:
            candidate = path_parts[1]

    if candidate and re.fullmatch(r"[A-Za-z0-9_-]{6,}", candidate):
        return candidate
    return ""


def bilibili_video_parts(url: str) -> tuple[str, int]:
    parsed = urllib.parse.urlparse(url)
    match = re.search(r"/video/(?P<bvid>BV[0-9A-Za-z]+)", parsed.path, re.IGNORECASE)
    if not match:
        return "", 1

    try:
        page = int(urllib.parse.parse_qs(parsed.query).get("p", ["1"])[0])
    except ValueError:
        page = 1
    return match.group("bvid"), max(page, 1)


def timestamp_to_iso8601(value: object) -> str:
    if not isinstance(value, (int, float)) or value <= 0:
        return ""
    return dt.datetime.fromtimestamp(value, dt.timezone.utc).replace(microsecond=0).isoformat()


def fetch_youtube(url: str, timeout: int) -> dict[str, object]:
    video_id = youtube_video_id(url)
    if not video_id:
        raise ValueError("Unsupported YouTube URL; use a watch, youtu.be, shorts, live, or embed URL")

    metadata: dict[str, object] = fetch_oembed(url, "youtube", timeout)
    if not metadata:
        raise ValueError("YouTube oEmbed returned no metadata")

    metadata.pop("html", None)
    metadata.pop("embed_type", None)
    metadata.update({
        "kind": "video",
        "video_id": video_id,
        "embed_url": f"https://www.youtube-nocookie.com/embed/{urllib.parse.quote(video_id)}",
    })
    return metadata


def fetch_bilibili(url: str, timeout: int) -> dict[str, object]:
    bvid, requested_page = bilibili_video_parts(url)
    if not bvid:
        raise ValueError("Unsupported Bilibili URL; use a canonical /video/BV... URL")

    endpoint = "https://api.bilibili.com/x/web-interface/view?" + urllib.parse.urlencode({"bvid": bvid})
    response = request_json(endpoint, timeout)
    if not isinstance(response, dict) or response.get("code") != 0:
        message = response.get("message", "unknown response") if isinstance(response, dict) else "empty response"
        raise ValueError(f"Bilibili detail request failed: {message}")

    payload = response.get("data")
    if not isinstance(payload, dict):
        raise ValueError("Bilibili detail response did not contain a data object")

    pages = payload.get("pages")
    page_data: dict[str, object] = {}
    if isinstance(pages, list):
        for candidate in pages:
            if isinstance(candidate, dict) and candidate.get("page") == requested_page:
                page_data = candidate
                break
        if not page_data and 0 < requested_page <= len(pages) and isinstance(pages[requested_page - 1], dict):
            page_data = pages[requested_page - 1]

    cid = page_data.get("cid") or payload.get("cid")
    if not cid:
        raise ValueError("Bilibili detail response did not contain a cid")

    owner = payload.get("owner") if isinstance(payload.get("owner"), dict) else {}
    resolved_bvid = str(payload.get("bvid") or bvid)
    embed_query = urllib.parse.urlencode({
        "isOutside": "true",
        "bvid": resolved_bvid,
        "cid": str(cid),
        "p": str(requested_page),
    })
    metadata: dict[str, object] = {
        "kind": "video",
        "title": normalize_space(str(payload.get("title", ""))),
        "description": normalize_space(str(payload.get("desc", ""))),
        "author": normalize_space(str(owner.get("name", ""))),
        "site_name": "Bilibili",
        "image": normalize_space(str(payload.get("pic", ""))),
        "embed_url": f"https://player.bilibili.com/player.html?{embed_query}",
        "bvid": resolved_bvid,
        "cid": cid,
        "page": requested_page,
        "duration": page_data.get("duration") or payload.get("duration") or 0,
        "published_at": timestamp_to_iso8601(payload.get("pubdate")),
    }
    if payload.get("aid"):
        metadata["aid"] = payload["aid"]
    if owner.get("mid"):
        metadata["author_url"] = f"https://space.bilibili.com/{owner['mid']}"
    if isinstance(payload.get("stat"), dict):
        metadata["stat"] = payload["stat"]
    return {key: value for key, value in metadata.items() if value not in (None, "", 0, {}, [])}


def fetch_x(url: str, timeout: int) -> dict[str, object]:
    metadata: dict[str, object] = fetch_oembed(url, "x", timeout)
    if not metadata:
        raise ValueError("X oEmbed returned no metadata")

    try:
        open_graph = fetch_open_graph(url, timeout)
    except (OSError, urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError):
        open_graph = {}
    for key, value in open_graph.items():
        if value and not metadata.get(key):
            metadata[key] = value
    return metadata


def fetch_generic(url: str, timeout: int) -> dict[str, object]:
    return fetch_open_graph(url, timeout)


PROVIDER_FETCHERS = {
    "youtube": fetch_youtube,
    "bilibili": fetch_bilibili,
    "x": fetch_x,
    "pixiv": fetch_generic,
    "netease_music": fetch_generic,
    "zhihu": fetch_generic,
}


def fetch_provider_metadata(url: str, provider: str, timeout: int) -> dict[str, object]:
    fetcher = PROVIDER_FETCHERS.get(provider)
    if not fetcher:
        raise ValueError(f"No provider adapter registered for '{provider}'")
    return fetcher(url, timeout)


def x_fallback_embed_html(url: str) -> str:
    safe_url = html.escape(url, quote=True)
    return (
        '<blockquote class="twitter-tweet">'
        f'<a href="{safe_url}">View post on X</a>'
        '</blockquote>'
    )


def fetch_preview(url: str, seed: dict[str, str], timeout: int) -> dict[str, object]:
    provider = seed.get("provider") or provider_for_url(url)
    preview: dict[str, object] = {
        "url": url,
        "provider": provider,
        "title": seed.get("title") or url,
        "description": "",
        "author": seed.get("author", ""),
        "site_name": "",
        "image": seed.get("image", ""),
        "html": "",
        "embed_type": "",
        "author_url": "",
        "fetched_at": dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat(),
        "status": "ok",
    }

    errors: list[str] = []
    provider_metadata: dict[str, object] = {}
    fallback_metadata: dict[str, object] = {}

    try:
        provider_metadata = fetch_provider_metadata(url, provider, timeout)
    except (OSError, urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError) as exc:
        errors.append(str(exc))

    if not provider_metadata and provider in {"youtube", "bilibili", "x"}:
        try:
            fallback_metadata = fetch_open_graph(url, timeout)
        except (OSError, urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError) as exc:
            errors.append(str(exc))

    if provider not in RAW_HTML_PROVIDERS:
        provider_metadata.pop("html", None)
        provider_metadata.pop("embed_type", None)

    cache_fields = (
        "title", "description", "author", "author_url", "site_name", "image",
        "html", "embed_type", "kind", "embed_url", "video_id", "duration",
        "published_at", "bvid", "aid", "cid", "page", "stat",
    )
    for key in cache_fields:
        value = seed.get(key) or provider_metadata.get(key) or fallback_metadata.get(key)
        if key in TEXT_LIMITS and isinstance(value, str):
            value = truncate_text(normalize_space(value), TEXT_LIMITS[key])
        if value not in (None, "", 0, {}, []):
            preview[key] = value

    if not preview.get("site_name"):
        preview["site_name"] = provider

    if provider == "x" and not preview.get("html"):
        preview["html"] = x_fallback_embed_html(url)
        preview["embed_type"] = preview.get("embed_type") or "rich"
        preview["embed_source"] = "generated"
        if preview["title"] == url:
            preview["title"] = "Post on X"

    authored_metadata = bool(
        seed.get("title")
        and any(seed.get(key) for key in ("description", "author", "image"))
    )

    if errors and not provider_metadata and not fallback_metadata:
        if preview.get("html"):
            preview["error"] = "; ".join(errors)
        elif authored_metadata:
            preview["metadata_source"] = "authored"
            preview["fetch_error"] = "; ".join(errors)
        else:
            preview["status"] = "failed"
            preview["error"] = "; ".join(errors)

    return preview


def load_existing(output_path: pathlib.Path) -> dict[str, dict[str, object]]:
    if not output_path.exists():
        return {}
    try:
        loaded = json.loads(output_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return {}
    if not isinstance(loaded, dict):
        return {}
    if loaded.get(SCHEMA_KEY) != SCHEMA_VERSION:
        return {}
    return {
        str(url): data
        for url, data in loaded.items()
        if url != SCHEMA_KEY and isinstance(data, dict)
    }


def can_reuse_preview(url: str, preview: dict[str, object]) -> bool:
    if preview.get("status") != "ok":
        return False
    provider = provider_for_url(url)
    if provider in RAW_HTML_PROVIDERS and not preview.get("html"):
        return False
    if provider in IFRAME_PROVIDERS and not preview.get("embed_url"):
        return False
    return True


def main() -> int:
    parser = argparse.ArgumentParser(description="Update static external link preview metadata.")
    parser.add_argument("--output", default=str(OUTPUT_PATH), help="Output JSON path.")
    parser.add_argument("--timeout", type=int, default=12, help="Per-request timeout in seconds.")
    parser.add_argument("--url", action="append", default=[], help="Additional URL to fetch.")
    parser.add_argument("--reuse-ok", action="store_true", help="Keep existing successful previews.")
    args = parser.parse_args()

    output_path = pathlib.Path(args.output)
    if not output_path.is_absolute():
        output_path = REPO_ROOT / output_path

    discovered = discover_urls(args.url)
    existing = load_existing(output_path)
    previews: dict[str, dict[str, object]] = {}

    for url in sorted(discovered):
        if args.reuse_ok and can_reuse_preview(url, existing.get(url, {})):
            previews[url] = existing[url]
            continue
        fetched = fetch_preview(url, discovered[url], args.timeout)
        if fetched.get("status") == "failed" and can_reuse_preview(url, existing.get(url, {})):
            previews[url] = existing[url]
            print(f"[cached-after-fail] {url}")
            continue
        previews[url] = fetched
        status = previews[url].get("status", "unknown")
        print(f"[{status}] {url}")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_data: dict[str, object] = {SCHEMA_KEY: SCHEMA_VERSION}
    output_data.update(previews)
    output_path.write_text(
        json.dumps(output_data, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
    )
    try:
        output_label = str(output_path.relative_to(REPO_ROOT))
    except ValueError:
        output_label = str(output_path)
    print(f"Wrote {len(previews)} link previews to {output_label}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
