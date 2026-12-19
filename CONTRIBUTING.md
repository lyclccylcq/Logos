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

完整资料库另运行 `node scripts/check-reading-library.mjs`、`node scripts/check-linked-reading.mjs` 和 `node scripts/prepare-android-images.mjs --check` 校验私有包。CI 使用获许可的 AI、Android 原始快照、Logos 课程和合成测试数据。Java 全文、归档配图及预览数据库留在被忽略的 `data/`，不上传公开 PR 或 CI artifact。资料准备及后端导入见 [资料库说明](content/reading-library/README.md)。

## PR 与合并

只暂存本次任务的文件并提交，然后推送任务分支：

```sh
git push -u origin HEAD
```

在 GitHub 创建目标为 `main` 的草稿 PR，说明问题与改动后的行为、实际验证结果，以及必要的部署或数据影响。命令行创建时可使用 `gh pr create --draft --base main --body-file <说明文件路径>`，保留说明中的实际换行。

所有 PR，包括草稿，都会运行 `Test and build`。检查会安装锁定依赖、运行测试、构建同源前端、验证 Docker 镜像并构建 GitHub Pages 前端。PR 不推送镜像，不上传 Pages 发布产物，也不部署线上服务。更新提交后会取消该 PR 过时的检查，重新验证当前版本。

`main` 要求通过 PR 合并、`Test and build` 成功、分支基线保持最新并解决讨论；保护规则也约束管理员，禁止强制推送和删除。个人仓库不设置无法由作者自行满足的“另一名成员批准”门槛。需要更改检查名称时，同时更新 GitHub 分支保护中的必需检查名称。

默认保留草稿供审查；获得本项目的合并授权后，将 PR 设为可合并并完成合并。建议使用 Squash merge；合并后自动清理任务分支。不得把技术检查通过写成用户已验收，也不代替用户制造 GitHub APPROVE。

## 合并后发布

`main` 更新后重新执行相同测试与两种构建，成功后发布 Pages。手动运行工作流时，只有 `main` 可以上传发布产物和部署；任务分支只做检查。Pages 环境也仅允许 `main` 部署。

Google Cloud 后端仍按 [共享服务器部署说明](deploy/evolve/README.md) 更新。需要后端改动时，从已合并提交构建发布包，按当前授权备份和部署，并验证服务与个人数据；GitHub Pages 发布本身不会更新后端。
