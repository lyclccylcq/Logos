# GitHub Pages 前端

访问地址：<https://lyclccylcq.github.io/Logos/>。

Pages 托管构建后的 HTML、CSS、JavaScript 和图标。后端仍在 Google Cloud 的共享 VM 上运行，API 地址为 `https://35.252.204.250`。SQLite 数据库、AI 密钥与备份均留在服务器上。

新成员从邀请链接进入，普通成员在任何设备上只需填写用户名。浏览器按后端来源保存 30 天的会话。Pages 和直连站点分别保存登录状态，换入口时直接输入原用户名即可。知道成员用户名的人可以读写其记录、访问资料并使用账号配置的 AI 额度。管理员仍须授权浏览器，部署电脑上的管理员脚本使用直连入口。详见[多用户部署说明](../multi-user.md)。

## 发布流程

仓库 Settings → Pages 的发布方式为 GitHub Actions。开发分支先提交目标为 `main` 的 PR。`.github/workflows/pages.yml` 的 `Test and build` 会运行测试、构建同源前端、检查生产镜像并构建 Pages 前端。PR 不上传发布产物，不推送镜像，也不部署。

PR 合并到 `main` 后重新检查并构建，成功后只上传 `dist/` 并发布。手动运行工作流时也只有 `main` 可以上传和部署，Pages 环境仅允许 `main` 分支；`codex/initial-logos` 不再用于发布。分支保护要求 PR、检查成功和解决讨论，详情见 [贡献说明](../../CONTRIBUTING.md)。

构建参数 `LOGOS_API_ORIGIN=https://35.252.204.250` 是公开 API 来源，不是密钥。留空时生成原有同站点部署版本。资源使用相对路径，页面路由使用 hash，因此支持 `/Logos/` 路径。

## 后端要求

共享服务器按[多用户部署说明](../multi-user.md#现有服务器发布)启用 `--multi-user`。Node 仅监听回环地址。环境文件 `/etc/logos/logos.env` 中配置以下公开地址，令牌和私有资料不得进入 Pages 构建。

```ini
PUBLIC_ORIGIN=https://35.252.204.250
PAGES_ORIGIN=https://lyclccylcq.github.io
LOGOS_APP_URL=https://lyclccylcq.github.io/Logos/
LOGOS_AUTH_REQUIRED=1
LOGOS_MULTI_USER=1
```

`PAGES_ORIGIN` 仅包含来源，`LOGOS_APP_URL` 另含页面路径。Caddy 只允许该来源对 `/api/*` 的跨域请求和预检，移除外部提供的内部身份头。多用户模式不再启用 Basic 初始化。Node 另行检查 Host、Origin 和请求权限。静态资源、健康检查与登录入口无需已有会话，学习和管理接口仍受保护。旧单用户网关部署保留其 Basic 认证。

发布后核对实际页面和脚本、API 来源与跨域预检、未登录访问限制、会话恢复、退出撤销、管理员和成员权限边界。涉及写操作的流程使用隔离临时库验证。前端发布不更新云端服务。
