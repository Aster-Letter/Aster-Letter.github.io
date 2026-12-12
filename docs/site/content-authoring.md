# 内容撰写与迁移指南

本指南用于把 Obsidian、项目文件夹或新的写作整理成 Aster Letter 可发布的内容。目标是制作一份适合公开阅读的发布版副本，而不是镜像原始笔记库。

## 1. 先选择内容类型

只回答“这份内容完成后，读者会把它当成什么？”：

- `post`：可以独立阅读的文章，例如评论、观点、技术整理、学习总结。
- `writing`：创作型文字，例如小说、诗、散文、设定、翻译或准备继续发展的片段。
- `project`：有明确范围的产出或活动，例如代码、课程、活动、音乐、视觉或研究项目。
- `log`：过程记录，例如站点维护、迁移进度、阶段复盘或公开学习记录。

不要因为内容较短就建立 `note`。短内容仍按用途归入以上四类。

## 2. 确定文件与 URL

| 类型 | 文件位置 | 推荐文件名 | URL |
| --- | --- | --- | --- |
| post | `src/content/posts/` | `short-slug.md` | `/posts/short-slug/` |
| writing | `src/content/writing/` | `short-slug.md` | `/writing/short-slug/` |
| project | `src/content/projects/` | `short-slug.md` | `/projects/short-slug/` |
| log | `src/content/logs/` | `short-slug.md` | `/logs/short-slug/` |

slug 使用短而稳定的 ASCII kebab-case。标题仍可使用中文、英文、日文或混合文本。

如果内容还不适合进入公开仓库，请把私人资料留在仓库外。可公开但还没写完的草稿可以放在已忽略的 `local-workspace/`。`unlisted` 页面有公开网址，任何拿到链接的人都能阅读。

## 3. 从模板开始

从 `docs/site/templates/` 复制对应模板，然后填写 front matter。

通用字段示例：

```yaml
---
title: "一篇清晰、可辨识的标题"
display_title:
subtitle:
date: 2026-07-10
updated: 2026-07-10
description: "一至两句话说明内容主题，以及读者为什么可能关心。"
type: post
tags: [review, music]
status: finished
visibility: public
lang: zh-CN
featured: false
icon:
cover: /assets/posts/example/cover.jpg
cover_alt: "只有图片承载正文未说明的信息时才填写"
slug: example
---
```

关键判断：

- `date` 是首次发布或归档日期。
- `title` 始终填写完整标题，用于归档列表、浏览器标题和 SEO。
- `display_title` 与 `subtitle` 是可选的标题排印字段；标题存在明确简称、原题或解释层级时优先语义拆分，普通标题留空即可。
- `updated` 只在内容、结论、状态或重要链接发生实质变化时更新。
- `description` 应能脱离正文独立出现在卡片和搜索摘要中。
- `status` 使用 `seeded`、`in-progress`、`finished` 或 `archived`。
- `visibility` 必须显式填写；公开列表只展示 `public`。
- `featured` 保留为编辑标记，首页始终按 `updated` 从新到旧排列。同日的作品按网址排序。
- `cover_alt` 在封面只是装饰或重复标题时留空。

新增标签前先查看 `docs/site/tags.md`，优先复用已有标签。

### 长标题与主副标题

普通长标题只填写完整 `title`：

```yaml
title: "这是一篇较长但没有明确主副结构的文章标题"
```

详情页会根据字符数自动使用普通、较长或超长标题字号，不会截断内容。

当标题天然包含原题与译题、主标题与解释时，可以显式拆分：

```yaml
title: "アンノウン・マザーグース——请继续深爱吧，以璀璨的心之光泽"
display_title: "アンノウン・マザーグース"
subtitle: "请继续深爱吧，以璀璨的心之光泽"
```

此时归档、浏览器和 SEO 仍使用完整 `title`；首页用 `display_title` 作简称，详情页在简称下显示 `subtitle`。不要为了版面把 `title` 改成简称，也不要把普通 description 填进 subtitle。

### 首页目录

公开的文章、写作和项目会自动进入首页。建站记录可以在归档里找到。若要自定义某行的类别或无图预览，可在文件头加入下面的可选字段。

```yaml
preview:
  label: 音乐随笔
  quote: 那么，一切的故事，便也在结束之后开始。
```

`preview.summary` 可以覆盖预览区的摘要。没有填写时直接使用 `description`。封面有外部出处时，在 `cover_source` 填写原作网址。

## 4. 各类型的额外元数据

### Writing

```yaml
category: fiction
series: "可选系列名"
maturity: developing
```

- `category`：`fiction`、`poetry`、`essay`、`worldbuilding`、`translation`。
- `maturity`：`polished`、`developing`、`seed`。
- `series` 只在作品确实属于一个系列时填写。

### Project

```yaml
category: code
role: owner
start: 2026-06-07
end:
links:
  - label: Source repository
    url: https://example.com/repository
media_heavy: false
media_note:
theme: default
```

- `category`：`code`、`coursework`、`event`、`creative`、`music`、`visual`、`research`。
- 进行中的项目将 `end` 留空；中文界面会显示为「至今」。
- `links` 只放读者真正需要的入口，不要罗列所有内部资料。

带互动演示的项目只需在文件头填写 `presentation`。布局会在正文后加入演示和独立页面入口，MDX 中无需再引入 `ProjectDeck`。

## 5. 正文怎么写

正文结构不是强制 schema。下面是遇到空白页时可采用的起点。

### Post

```markdown
用一到两段说明文章讨论什么，以及写作缘由。

## 背景或问题

给出读者理解正文所需的上下文。

## 主要内容

按论点、主题或过程拆分小节。

## 结论或后续

总结当前判断，也可以明确仍未解决的问题。
```

### Writing

Writing 不要求固定提纲。作品正文优先；创作说明、来源或版本信息可放在结尾，并与作品本身清楚分隔。

### Project

```markdown
## Overview

项目是什么、面向谁、最终产出是什么。

## Context

为什么开始，受到哪些限制。

## Work

记录关键设计、制作或协作过程。

## Outcome

已有成果、可访问链接、仍存在的问题和下一步。
```

### Log

```markdown
## Changed

本阶段实际发生了什么。

## Learned

哪些判断得到验证，哪些需要修正。

## Next

下一步准备做什么。
```

## 6. 图片与附件

资源放在 `public/` 下与类型和 slug 对应的目录：

```text
public/assets/
  posts/example/
    cover.jpg
    figure-01.png
```

正文引用：

```markdown
![说明图片中与正文相关的信息](/assets/posts/example/figure-01.png)
```

规则：

- 只复制发布需要的资源，不复制完整 Obsidian 附件目录或项目工程文件。
- 使用稳定的 ASCII 文件名。
- 卡片封面优先命名为 `cover.*`。
- 核心归档图片尽量放在仓库资源目录；外站缩略图只用于预览卡。

## 7. 外链媒体

普通来源只需 Markdown 链接。需要静态预览卡时把文件改为 `.mdx`、导入组件并使用统一入口：

```mdx
import MediaCard from '../../components/content/MediaCard.astro';

<MediaCard provider="youtube" url="https://www.youtube.com/watch?v=VIDEO_ID" caption="这段视频与正文的关系。" />
```

需要原生播放器时显式选择 embed：

```mdx
<MediaCard provider="youtube" mode="embed" url="https://www.youtube.com/watch?v=VIDEO_ID" source_label="Open on YouTube" />

<MediaCard provider="bilibili" mode="embed" url="https://www.bilibili.com/video/BV_ID" source_label="Open on Bilibili" />
```

刷新缓存：

```powershell
python scripts\update_link_previews.py --reuse-ok
```

YouTube 与 Bilibili 的 iframe URL 由构建脚本生成，不要把第三方 iframe HTML 直接粘贴进正文。解析失败时页面会退化为可点击的文本卡。

对于知乎等会阻止构建脚本访问、但能在普通浏览器中打开的页面，可以显式提供公开元数据：

```mdx
<MediaCard
  provider="zhihu"
  url="https://www.zhihu.com/question/QUESTION_ID"
  title="问题标题"
  description="人工核对后的简短公开摘要。"
  source_label="Open on Zhihu"
/>
```

当 `title` 与 `description`（或 `author` / `image`）同时存在时，即使远程抓取返回 403，构建器也会把它作为 `metadata_source: authored` 的可用缓存。可以让 Agent 从你已经打开的浏览器标签页只读提取公开标题和 description，再由你确认后写入；不要保存登录 Cookie、验证码或账户信息。

## 8. 从 Obsidian 或项目目录迁移

推荐每次只迁移少量内容：

1. 在原始资料中选定一篇内容，不直接移动或删除原文件。
2. 判断类型、visibility、status、slug 和目标资源目录。
3. 复制正文到对应模板，删除私密批注、内部链接和仅对自己有意义的上下文。
4. 将 Obsidian wikilink 改为站内 Markdown 链接或普通文本。
5. 只复制正文实际引用的资源，并修正路径。
6. 写出能独立阅读的 `description`，确认标签来自现有词表。
7. 本地构建并逐页检查；确认后再提交发布版副本。

迁移的完成标准不是“原文全部搬过来”，而是“公开版本无需访问原始资料也能被读懂”。

## 9. 发布前检查

```powershell
npm run check
npm run build
npm run check:dist
npm run test:browser
```

人工确认：

- 页面 URL、标题、description 和类型正确。
- 没有私密信息、机器本地路径或失效的 Obsidian 引用。
- 图片替代文本说明了必要信息。
- Archive、Writing、Projects 和首页展示符合预期。
- 外链卡在没有缩略图或第三方脚本时仍可阅读。

## 10. 可以交给 Agent 的整理任务

提供原始文件位置后，可以使用以下请求作为起点：

```text
请先只读审查这份内容，判断它应归入 post、writing、project 还是 log。
列出可能涉及的隐私信息、失效内部链接、需要复制的资源和建议 front matter。
先给出迁移预览，不要修改原始文件；我确认后再创建公开发布版副本。
```

对于拿不准是否公开的内容，默认停止在预览阶段。
