import io
import pathlib
import sys
import unittest
from unittest import mock

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

import update_link_previews as previews


class ProviderRecognitionTests(unittest.TestCase):
    def test_recognizes_documented_provider_hosts(self) -> None:
        cases = {
            "https://www.pixiv.net/artworks/1": "pixiv",
            "https://x.com/example/status/1": "x",
            "https://youtu.be/example": "youtube",
            "https://www.bilibili.com/video/BV1xx": "bilibili",
            "https://music.163.com/song?id=1": "netease_music",
            "https://www.zhihu.com/question/1": "zhihu",
        }

        for url, expected in cases.items():
            with self.subTest(url=url):
                self.assertEqual(previews.provider_for_url(url), expected)

    def test_discovery_drops_non_whitelisted_urls(self) -> None:
        with mock.patch.object(previews, "CONTENT_DIRS", ()):
            discovered = previews.discover_urls(
                ["https://example.com/article", "https://youtu.be/example"]
            )

        self.assertNotIn("https://example.com/article", discovered)
        self.assertEqual(discovered["https://youtu.be/example"]["provider"], "youtube")

    def test_extracts_supported_video_identifiers(self) -> None:
        self.assertEqual(
            previews.youtube_video_id("https://www.youtube.com/watch?v=abcdefghijk"),
            "abcdefghijk",
        )
        self.assertEqual(
            previews.youtube_video_id("https://youtu.be/abcdefghijk"),
            "abcdefghijk",
        )
        self.assertEqual(
            previews.bilibili_video_parts("https://www.bilibili.com/video/BV1Example?p=2"),
            ("BV1Example", 2),
        )

    def test_discovers_mdx_media_card_props(self) -> None:
        fixture_dir = pathlib.Path(__file__).resolve().parent / "fixtures"
        with mock.patch.object(previews, "REPO_ROOT", fixture_dir.parent), mock.patch.object(
            previews, "CONTENT_DIRS", (fixture_dir.name,)
        ):
            discovered = previews.discover_urls([])

        self.assertEqual(discovered["https://youtu.be/abcdefghijk"]["provider"], "youtube")
        self.assertEqual(discovered["https://youtu.be/abcdefghijk"]["title"], "Example")


class FetchSafetyTests(unittest.TestCase):
    def test_response_size_is_bounded(self) -> None:
        self.assertEqual(previews.read_limited_response(io.BytesIO(b"123"), 3), b"123")
        with self.assertRaises(ValueError):
            previews.read_limited_response(io.BytesIO(b"1234"), 3)

    def test_remote_text_is_truncated_at_the_cache_interface(self) -> None:
        self.assertEqual(previews.truncate_text("abcdef", 5), "abcd…")
        self.assertEqual(previews.truncate_text("short", 10), "short")

    @mock.patch.object(previews, "request_json")
    def test_youtube_adapter_builds_privacy_enhanced_embed_url(self, request_json: mock.Mock) -> None:
        request_json.return_value = {
            "title": "Example video",
            "author_name": "Example channel",
            "author_url": "https://www.youtube.com/@example",
            "provider_name": "YouTube",
            "thumbnail_url": "https://img.youtube.com/example.jpg",
            "html": "<iframe>remote html is not trusted</iframe>",
            "type": "video",
        }

        result = previews.fetch_youtube("https://youtu.be/abcdefghijk", 1)

        self.assertEqual(result["embed_url"], "https://www.youtube-nocookie.com/embed/abcdefghijk")
        self.assertEqual(result["kind"], "video")
        self.assertNotIn("html", result)
        self.assertNotIn("embed_type", result)

    @mock.patch.object(previews, "request_json")
    def test_bilibili_adapter_normalizes_detail_response(self, request_json: mock.Mock) -> None:
        request_json.return_value = {
            "code": 0,
            "data": {
                "aid": 42,
                "bvid": "BV1Example",
                "title": "Example video",
                "desc": "Example description",
                "pic": "https://i.example/cover.jpg",
                "pubdate": 1_700_000_000,
                "duration": 120,
                "owner": {"mid": 7, "name": "Example owner"},
                "pages": [
                    {"page": 1, "cid": 101, "duration": 60},
                    {"page": 2, "cid": 202, "duration": 60},
                ],
                "stat": {"view": 100},
            },
        }

        result = previews.fetch_bilibili(
            "https://www.bilibili.com/video/BV1Example?p=2",
            1,
        )

        self.assertEqual(result["cid"], 202)
        self.assertEqual(result["page"], 2)
        self.assertEqual(result["author"], "Example owner")
        self.assertIn("player.bilibili.com/player.html", str(result["embed_url"]))
        self.assertEqual(result["stat"], {"view": 100})

    @mock.patch.object(previews, "fetch_open_graph", return_value={})
    @mock.patch.object(
        previews,
        "fetch_oembed",
        return_value={"title": "Video", "html": "<iframe></iframe>", "embed_type": "video"},
    )
    def test_non_embed_provider_drops_remote_html(
        self,
        _fetch_oembed: mock.Mock,
        _fetch_open_graph: mock.Mock,
    ) -> None:
        result = previews.fetch_preview(
            "https://youtu.be/example",
            {"provider": "youtube"},
            1,
        )

        self.assertEqual(result["title"], "Video")
        self.assertEqual(result["html"], "")
        self.assertEqual(result["embed_type"], "")

    @mock.patch.object(previews, "fetch_open_graph", return_value={"title": "Fallback title"})
    @mock.patch.object(previews, "fetch_provider_metadata", side_effect=ValueError("provider failed"))
    def test_specialized_adapter_failure_uses_open_graph_fallback(
        self,
        _fetch_provider_metadata: mock.Mock,
        _fetch_open_graph: mock.Mock,
    ) -> None:
        result = previews.fetch_preview(
            "https://youtu.be/abcdefghijk",
            {"provider": "youtube"},
            1,
        )

        self.assertEqual(result["status"], "ok")
        self.assertEqual(result["title"], "Fallback title")

    @mock.patch.object(previews, "fetch_provider_metadata", side_effect=ValueError("blocked"))
    def test_authored_metadata_remains_usable_when_provider_blocks_fetch(
        self,
        _fetch_provider_metadata: mock.Mock,
    ) -> None:
        result = previews.fetch_preview(
            "https://www.zhihu.com/question/1",
            {
                "provider": "zhihu",
                "title": "Authored question title",
                "description": "Authored public summary.",
            },
            1,
        )

        self.assertEqual(result["status"], "ok")
        self.assertEqual(result["metadata_source"], "authored")
        self.assertEqual(result["fetch_error"], "blocked")
        self.assertEqual(result["description"], "Authored public summary.")


if __name__ == "__main__":
    unittest.main()
