# Aster Letter Agent 指南

最后更新：2026-08-18 (Asia/Shanghai)

## 极简概要

本仓库是 `Aster Letter` 的 Astro 7 / GitHub Pages 个人档案站源码。

## 必读索引

- 当前网站方案：`docs-agent/CURRENT_PLAN.md`
- 仓库结构索引：`docs-agent/STRUCTURE.md`
- 本地 agent 文档区说明：`docs-agent/README.md`
- 历史决议归档：`docs-agent/decisions/`
- 正式维护文档：`docs/site/`

`docs-agent/` 已被 git 忽略，是本地 agent 记忆区，不是公开项目文档。

## 工作原则

- 开始任务前先读取相关索引文件。
- 小步修改，优先保持现有 Astro 组件、内容 schema 与 Quiet Observatory CSS 风格。
- 不要回退用户已有改动或无关文件。
- 若修改 schema、URL、目录职责、隐私规则或维护流程，同步更新对应文档。

## 技术边界

- 当前主线技术栈是 Astro 7、Node 24、npm、TypeScript strict 与纯静态输出。
- 不引入 UI 框架、Tailwind 或 SSR adapter，除非有单独决议。
- 具体重构范围、内容模型和后置事项见 `docs-agent/CURRENT_PLAN.md`。

## 隐私边界

- 本仓库按公开源码仓库处理。
- `private` 内容不得进入本仓库。
- `unlisted` 只表示站点不主动链接，不表示保密。
- 不要依赖 draft、隐藏导航或未索引页面来保密。
- `local-workspace/` 只保存忽略的本地草稿、原始媒体与遗留工具，站点构建不得依赖其中内容。

## 检查入口

提交前运行：

```powershell
npm run check
npm run build
npm run check:dist
```

需要清理可再生构建和浏览器产物时运行 `npm run clean`；该命令不删除依赖或本地资料。

严格草稿检查、导入规则和维护流程见当前方案与 `docs/site/maintenance.md`。

## 其余补充

对于不合理或会导致可能风险的修改，先停止并质询，修改/确认后再继续。
同时，本项目作为个人建站的实现尝试，希望能够通过对话从agent处学习相关技术与维护的基础知识，并预留拓展阅读主题/其余教程等。
合作愉快。
