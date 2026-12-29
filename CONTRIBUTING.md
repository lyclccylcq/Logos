# 开发与 Pull Request

`main` 是集成分支。每项改动在 `codex/<任务名>` 分支完成，再提交 GitHub PR；原 `codex/initial-logos` 仅保留历史。新任务应从最新的远端主分支开始，已有任务分支需要时更新基线：

```sh
git fetch origin
git switch -c codex/my-change origin/main
```

先检查现有改动，避免混入其他任务。工作区有未提交内容或需要并行隔离时，使用独立工作树并保留原目录。

## 提交前验证

使用 Node.js 24+、npm 和 Python 3。Python 用于验证知识库中的教学代码，不需要模型服务或生产凭据。

```sh
npm ci
node --test tests/*.test.mjs
npm run build
npm run check:runtime
LOGOS_API_ORIGIN=https://35.252.204.250 npm run build
git diff --check
```

测试使用临时 SQLite，生产数据库、密码及个人学习数据不进入 Git 或 CI。`npm run check:runtime` 需要先构建前端。它会用随机回环端口检查健康接口、访问限制和静态资源，退出后清理临时库。验证 Pages 后要继续本机开发，再运行一次 `npm run build` 恢复同源连接。

要查某个功能的实现和针对性测试，见[重构记录](docs/refactoring.md)。

课程和导读的审查包含在测试中。单独运行 `node scripts/check-teaching.mjs --details` 可以查看每节课的概念、实际操作、术语和代码行数，以及文章、题库和练习卡的覆盖情况。编写规则见[教学结构审查](docs/foundation-concepts.md)。

完整资料库另运行 `node scripts/check-reading-library.mjs`、`node scripts/check-linked-reading.mjs` 和 `node scripts/prepare-android-images.mjs --check` 校验私有包。CI 使用获许可的 AI、Android 原始快照、Logos 课程和合成测试数据。Java 全文、归档配图及预览数据库留在被忽略的 `data/`，不上传公开 PR 或 CI artifact。资料准备及后端导入见 [资料库说明](content/reading-library/README.md)。

## PR 与合并

只暂存本次任务的文件并提交，然后推送任务分支：

```sh
git push -u origin HEAD
```

在 GitHub 创建目标为 `main` 的草稿 PR，说明问题与改动后的行为、实际验证结果，以及必要的部署或数据影响。命令行创建时可使用 `gh pr create --draft --base main --body-file <说明文件路径>`，保留说明中的实际换行。

所有 PR，包括草稿，都会运行 `Test and build`。检查会安装锁定依赖、运行测试、构建同源前端、验证 Docker 镜像并构建 GitHub Pages 前端。PR 不推送镜像，不上传 Pages 发布产物，也不部署线上服务。更新提交后会取消该 PR 过时的检查，重新验证当前版本。

`main` 要求通过 PR 合并、`Test and build` 成功、分支基线保持最新并解决讨论；保护规则也约束管理员，禁止强制推送和删除。个人仓库不设置无法由作者自行满足的“另一名成员批准”门槛。需要更改检查名称时，同时更新 GitHub 分支保护中的必需检查名称。

自 2026-12-19 起，Codex 完成一个 Logos 小版本后，默认负责合并和发布，无需逐次确认。授权只覆盖 Codex 在本项目完成的相应 PR。用户要求只提 PR 或暂缓上线时，保留草稿，因为合并到 `main` 会触发 Pages 发布。

合并前核对目标分支、最新基线、讨论和通过检查的提交 SHA。将草稿转为 Ready for review，使用 Squash merge 合并。命令行可用 `gh pr merge <编号> --squash --match-head-commit <已验证的提交 SHA>`。如果提交已变化，先审查新改动并跟进对应检查。检查通过只说明技术验证结果，不代替用户验收或 GitHub 审批。

## 合并后发布

`main` 更新后重新执行相同测试与两种构建，成功后发布 Pages。手动运行工作流时，只有 `main` 可以上传发布产物和部署；任务分支只做检查。Pages 环境也仅允许 `main` 部署。

1. 记录合并后的提交 SHA。用它跟进 `main` 上的 `Test and build` 和 `deploy`，核对 [Pages 工作台](https://lyclccylcq.github.io/Logos/) 实际返回的页面和静态资源。
2. Pages 工作流只发布静态站点。服务端代码、直连入口、生产依赖或知识包有变化时，另按[共享服务器部署说明](deploy/evolve/README.md#安装与更新)从同一合并提交准备发布包。仅改文档时，核对 Pages 发布即可，无需重启云端服务。
3. 切换前按[多用户备份说明](deploy/multi-user.md#多用户备份与恢复)保存并核对主库、成员库和加密密钥，保留配置与上一版本路径。切换后检查健康接口、登录要求、跨域访问和直连资源，核对原有笔记、草稿、回答、进度与私有资料，并确认同机的 Evolve 正常。
4. 发布失败时先查明原因并重试或修复，必要时按[回退说明](deploy/evolve/README.md#回退)切回上一版代码，保留期间新增的数据。交付时写明 PR、合并提交、各发布目标的验证结果和仍未解决的问题。
