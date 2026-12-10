# GitHub Pages 前端

访问地址：<https://lyclccylcq.github.io/Logos/>。

Pages 托管构建后的 HTML、CSS、JavaScript 和图标。后端仍在 Google Cloud 的共享 VM 上运行，API 地址为 `https://35.252.204.250`。SQLite 数据库、AI 密钥与备份均留在服务器上。

用户名仍为 `logos`。访问密码保存在开发电脑 `data/deployment/evolve-access.json`，不进入 Git、构建参数或 Actions secrets。登录时由现有 Caddy Basic Authentication 验证密码，随后后端签发有效期 30 天的随机会话。浏览器仅保存此会话令牌，刷新或关闭浏览器后可恢复；密码不持久化。退出登录会删除浏览器令牌并撤销后端会话，过期或被撤销后需重新登录。暂时断网不清除仍有效的登录。

## 发布流程

仓库 Settings → Pages 的发布方式为 GitHub Actions。开发分支先提交目标为 `main` 的 PR；`.github/workflows/pages.yml` 的 `Test and build` 在 PR 上运行全部测试，并分别构建同源前端和 Pages 前端。PR 不上传发布产物或部署。

PR 合并到 `main` 后重新检查并构建，成功后只上传 `dist/` 并发布。手动运行工作流时也只有 `main` 可以上传和部署，Pages 环境仅允许 `main` 分支；`codex/initial-logos` 不再用于发布。分支保护要求 PR、检查成功和解决讨论，详情见 [贡献说明](../../CONTRIBUTING.md)。

构建参数 `LOGOS_API_ORIGIN=https://35.252.204.250` 是公开 API 来源，不是密钥。留空时生成原有同站点部署版本。资源使用相对路径，页面路由使用 hash，因此支持 `/Logos/` 路径。

## 后端要求

邀请注册模式的账号迁移、网关路由、个人 AI 密钥和多用户完整备份见 [多用户部署说明](../multi-user.md)。该模式通过 `update_release.py --multi-user` 启用；原 Basic 验证仅用于旧管理员一次性初始化，普通账号在应用内登录。

`/etc/logos/logos.env` 保留 `PUBLIC_ORIGIN=https://35.252.204.250`，另加 `PAGES_ORIGIN=https://lyclccylcq.github.io` 和 `LOGOS_AUTH_REQUIRED=1`，不包含 `/Logos/` 路径。Node 应继续只监听回环地址。

`deploy/evolve/public_ip.py` 为该来源和 `/api/*` 配置 CORS。合法来源的 OPTIONS 预检无需登录。Basic 路径验证密码后由 Caddy 覆盖内部身份头；Bearer 路径只适用于 `/api/*`，Caddy 必须移除外部传入的内部身份头，由 Node 核验令牌。数据库仅保存随机令牌的 SHA-256，不保存明文令牌。没有开放跨站 Cookie 或通配符来源；Node 同时检查 API 的来源和目标 Host。应用存活探针不包含业务数据。

`deploy/evolve/update_release.py --release <预构建代码目录> --pages-origin https://lyclccylcq.github.io` 在服务器上以 root 执行，先备份现有配置和 SQLite，然后更新应用版本与 Caddy 配置。失败时恢复应用链接和配置。成功输出中有恢复目录。该脚本保留原访问密码和 Evolve 服务。

先更新后端代码、环境和 Caddy，再发布新的 Pages 前端。更新后验证正确/错误密码、刷新与重开页面、退出撤销、过期令牌、伪造身份头、未知来源、跨站读取与保存、SSE 和导出。原有 IP 入口继续可用。轮换密码需要同时撤销 `access_sessions` 中的已有会话；在备份数据库后执行 `DELETE FROM access_sessions`，避免旧设备继续使用原登录。

GitHub Pages 属于静态托管，服务端功能依赖这台云服务器；前端发布并不替代后端部署。
