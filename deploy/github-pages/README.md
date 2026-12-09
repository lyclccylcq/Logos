# GitHub Pages 前端

访问地址：<https://lyclccylcq.github.io/Logos/>。

Pages 托管构建后的 HTML、CSS、JavaScript 和图标。后端仍在 Google Cloud 的共享 VM 上运行，API 地址为 `https://35.252.204.250`。SQLite 数据库、AI 密钥与备份均留在服务器上。

用户名仍为 `logos`。访问密码保存在开发电脑 `data/deployment/evolve-access.json`，不进入 Git、构建参数或 Actions secrets。网页登录验证现有 Caddy Basic Authentication；密码仅在页面内存中保留，刷新或锁定工作台后重新输入。

## 发布流程

仓库 Settings → Pages 的发布方式为 GitHub Actions。开发分支先提交目标为 `main` 的 PR；`.github/workflows/pages.yml` 的 `Test and build` 在 PR 上运行全部测试，并分别构建同源前端和 Pages 前端。PR 不上传发布产物或部署。

PR 合并到 `main` 后重新检查并构建，成功后只上传 `dist/` 并发布。手动运行工作流时也只有 `main` 可以上传和部署，Pages 环境仅允许 `main` 分支；`codex/initial-logos` 不再用于发布。分支保护要求 PR、检查成功和解决讨论，详情见 [贡献说明](../../CONTRIBUTING.md)。

构建参数 `LOGOS_API_ORIGIN=https://35.252.204.250` 是公开 API 来源，不是密钥。留空时生成原有同站点部署版本。资源使用相对路径，页面路由使用 hash，因此支持 `/Logos/` 路径。

## 后端要求

`/etc/logos/logos.env` 保留 `PUBLIC_ORIGIN=https://35.252.204.250`，另加 `PAGES_ORIGIN=https://lyclccylcq.github.io`，不包含 `/Logos/` 路径。

`deploy/evolve/public_ip.py` 为该来源和 `/api/*` 配置 CORS。只有合法 Pages 来源的 OPTIONS 预检无需密码；实际 GET、POST 仍通过 Caddy 密码验证，未授权请求返回 401。没有开放跨站 Cookie，也没有通配符来源。Node 同时检查 API 的来源和目标 Host。

`deploy/evolve/update_release.py --release <预构建代码目录> --pages-origin https://lyclccylcq.github.io` 在服务器上以 root 执行，先备份现有配置和 SQLite，然后更新应用版本与 Caddy 配置。失败时恢复应用链接和配置。成功输出中有恢复目录。该脚本保留原访问密码和 Evolve 服务。

更新后应验证 Pages HTML/JS/CSS、带密码跨站读取与保存、无密码和错误密码拒绝、未知来源拒绝、SSE 回答和导出。原有 IP 入口继续可用。

GitHub Pages 属于静态托管，服务端功能依赖这台云服务器；前端发布并不替代后端部署。
