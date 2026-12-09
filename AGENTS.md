# Logos 项目工作规则

本项目按用户于 2026-12-09 指定的 GitHub PR 流程开发。

- 以远端最新 `origin/main` 为基线，为每项任务建立 `codex/<任务名>` 分支。先检查工作区并保留用户未提交的改动；需要隔离时使用独立工作树。
- 功能、修复、内容整理和配置调整均通过 PR 进入 `main`。不要直接提交或推送到 `main`；`codex/initial-logos` 仅保留历史，不再作为开发或发布分支。
- 本地完成实现、审查和必要验证后推送任务分支，默认创建目标为 `main` 的草稿 PR。PR 写明实际行为变化、验证结果及必要的部署或数据影响。
- 跟进 PR 当前提交的 `Test and build` 检查，修复失败；修改提交后重新验证。不得以旧提交或旧 CI 结果代替当前版本的证据。
- 合并按本项目当前会话的用户授权执行；其他项目的自动合并授权不能套用。没有合并授权时，交付可审查的 PR 和检查结果，保留草稿状态。
- Pages 仅从 `main` 发布。PR 验证不发布网页，不部署 Google Cloud 后端。后端更新应使用已合并提交，按已有部署授权执行，先备份 SQLite 并核对个人数据保留情况。

## 验证与敏感数据

- 使用 Node.js 24+。基本检查为 `node --test tests/*.test.mjs`、`npm run build` 和 `git diff --check`；修改前端连接或构建时也验证 `LOGOS_API_ORIGIN=https://35.252.204.250 npm run build`。
- 测试使用临时数据库和模拟凭据，不调用真实模型，不写入线上学习记录。
- 不提交 `data/`、访问密码、密钥、数据库、真实学习记录或构建产物；保留现有忽略规则。
- 知识包修改遵循 `content/interview-2026-12/README.md` 的来源、版本和去重规则，保留用户已编辑的内容、笔记、草稿及回答。

常规操作见 [CONTRIBUTING.md](CONTRIBUTING.md)，发布边界见 [Pages 部署说明](deploy/github-pages/README.md)。
