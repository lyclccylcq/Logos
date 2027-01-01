# 共享服务器部署

网页首选入口为 [GitHub Pages 工作台](https://lyclccylcq.github.io/Logos/)，通过网页登录连接这里的受保护后端。Pages 发布与来源配置见 [前端部署说明](../github-pages/README.md)。本说明中的 IP 地址同时保留为直连入口和 API 地址。

目标为 Google Cloud 的 Shared Infrastructure 项目 `project-dd908638-88ee-4273-b8d` 中的 `evolve` 实例，区域 `us-west1-b`。现有配置为 Debian 12、e2-micro、1GB 内存、30GB 标准持久盘。Logos 使用独立的系统用户、systemd 服务和数据目录，接入现有 Caddy。前端在开发电脑构建，服务器只运行 Node.js 和 SQLite。

同一组织下另有 Evolve 项目 `evolve-lyclccylcq` 和 Logos 项目 `logos-lyclccylcq`，用于应用专属 API、权限及后续云资源管理。两个后端均运行在 Shared Infrastructure 项目的共享虚拟机上，服务器费用归属基础设施项目。两个应用的启停、发布、环境配置和数据目录各自管理。Evolve 现有启动密钥仍位于基础设施项目的 Secret Manager，尚未迁移。完整归属见 [云项目管理说明](../gcp/README.md)。

## 目录和入口

| 用途 | 位置 |
| --- | --- |
| HTTPS 地址 | `https://35.252.204.250` |
| SSH 隧道入口 | `http://127.0.0.1:4173`，连接后访问服务器数据库 |
| 管理员入口 | 部署电脑上的 [open-admin.command](../../scripts/open-admin.command)，通过已配置的 SSH 身份签发一次性链接 |
| 应用服务 | `logos.service` |
| 当前发布 | `/opt/logos/current`，指向 `releases` 下的版本目录 |
| 独立 Node.js 24 | `/opt/logos/node` |
| 数据库 | `/var/lib/logos/logos.sqlite` |
| 服务端模型环境 | `/etc/logos/logos.env`，root 和 logos 组可读 |
| Caddy 站点 | `/etc/caddy/logos.caddy` |
| HTTPS 证书 | `/etc/caddy/logos-tls/`，私钥仅 root 和 caddy 组可读 |
| 证书续期 | `logos-certificate.timer`，每六小时检查 |
| 数据库备份 | `/var/lib/logos/backups/`，保留最近 14 份 |

当前 HTTPS 地址直接使用已预留的固定公网 IP，证书包含该 IP 的 Subject Alternative Name。共享服务器使用[受邀小组免密登录](../multi-user.md)，管理员首次授权需要服务器本机或受信任的部署电脑。

开发电脑的网络会把 `sslip.io` 和 `nip.io` 临时域名解析到其他 IP，因此公网入口使用 IP 地址。用户可以直接通过浏览器访问，应用继续使用同一个服务器数据库。SSH 隧道作为备用入口保留。

## 公网 HTTPS 发布与续期

`public_ip.py` 生成 IP 站点配置。`publish_ip.py` 在现有应用部署完成后配置 Let's Encrypt 证书，保留原部署的账号模式，并把 `PUBLIC_ORIGIN` 更新为公网 HTTPS 地址。

把 `deploy/evolve/` 上传到服务器上 root 可控的临时目录后，执行以下命令。首次运行会在 `/opt/logos/certbot` 安装隔离的 Certbot 环境，先验证 staging 申请，再申请正式证书。现有 Evolve 的 Python 环境独立保留。

```sh
sudo python3 /path/to/upload/publish_ip.py --ip 35.252.204.250
```

HTTP 的 `/.well-known/acme-challenge/` 路径只用于地址控制验证，其余 HTTP 请求跳转到 HTTPS。小组版的静态页面和登录入口公开，资料与学习 API 由后端验证会话。单用户网关模式保留 Basic 验证。网页资源与 JSON 响应启用 gzip/zstd 压缩，`text/event-stream` 流式响应保持原有传输方式。

IP 地址访问时，浏览器通常不发送 TLS SNI。Caddy 主配置的全局选项 `default_sni 35.252.204.250` 用于选择 IP 证书，原有 Evolve 域名继续使用它自己的证书和站点配置。

Certbot 的账户、证书源文件和工作目录位于 `/var/lib/logos-acme/`，私有子目录权限为 700。Caddy 使用的证书副本位于 `/etc/caddy/logos-tls/`，文件权限为 640，所属用户 root、所属组 caddy。部署钩子 `/usr/local/libexec/logos-certificate-deploy` 检查证书和私钥后复制文件、验证网关配置并平滑重载。

Let's Encrypt 的 IP 证书使用短期证书配置。`logos-certificate.timer` 每六小时检查续期，避免依赖开发电脑的连接状态。[Let's Encrypt IP 证书说明](https://letsencrypt.org/2026/03/11/shorter-certs-certbot/)

```sh
sudo systemctl status logos-certificate.timer
sudo systemctl start logos-certificate.service
sudo journalctl -u logos-certificate.service -n 50 --no-pager
sudo /opt/logos/certbot/bin/certbot renew --dry-run \
  --config-dir /var/lib/logos-acme/config \
  --work-dir /var/lib/logos-acme/work \
  --logs-dir /var/log/logos-acme \
  --no-random-sleep-on-renew
```

发布前的 Caddy 主配置、Logos 站点和环境文件备份保存在 `/var/backups/logos-public-ip-<UTC时间戳>/`，仅 root 可读。切换失败时发布脚本恢复原配置。更换公网 IP 时，需要重新安排证书与全局 SNI 配置，不能只改网页链接。

验收需覆盖正式证书、账号访问控制、前端资源、跨来源拒绝、HTTP 跳转和 Evolve 健康状态。

## 备用 SSH 入口

```sh
sh scripts/connect-evolve.sh
```

脚本使用已有 Google Compute Engine SSH 密钥，验证服务器主机密钥，建立只监听本机回环地址的隧道，然后打开工作台。私有入口通过 SSH 密钥认证。服务器上的 SQLite 在 SSH 断开后仍保留。网络中断或电脑重启后重新运行脚本。

本机端口 4173 专用于隧道。需要本地开发时，先关闭隧道，再启动 `npm start`。

```sh
ssh -S "$PWD/data/deployment/evolve-ssh.sock" -O exit yukina@35.252.204.250
```

## 安装与更新

从已合并的提交准备发布包。在项目根目录运行 `npm ci` 和 `npm run build`，构建时留空 `LOGOS_API_ORIGIN`，让服务器直连入口使用同源 API。另建一个空的 `app/` 目录，按原路径放入下列文件。

- `package.json`、`package-lock.json` 和刚生成的 `dist/`
- `server/`、`shared/`、`content/`、`deploy/evolve/`
- `scripts/backup.mjs`、`scripts/check-runtime.mjs` 和 `scripts/bootstrap-user.mjs`

在这个 `app/` 目录内运行以下命令，生产依赖会装进这里的 `node_modules/`，一并上传。

```sh
npm ci --omit=dev --ignore-scripts --no-audit --no-fund
npm run check:runtime
```

已有小组版按[多用户更新步骤](../multi-user.md#现有服务器发布)部署。以下首次安装命令供原单用户网关使用。

首次迁入个人版数据时，在原工作区执行 `node scripts/backup.mjs <新的备份路径>`。通过 SSH 把发布包、初始数据库备份和凭据文件上传到权限为 700 的临时目录。备份和凭据放在 `app/` 外。已有多用户数据的服务按[多用户更新和备份说明](../multi-user.md)处理，保留主库旁的成员库和密钥。

安装和更新都会在切换版本前以 `logos` 用户执行运行检查。检查使用临时数据库和本机随机端口。若提示 `check-runtime.mjs` 失败，先在待发布的 `app/` 里复查生产依赖和前端产物。

首次安装由 `install.py` 下载官方 Node.js 24 Linux x64 运行时，并按官方 SHA-256 清单校验。运行时保存在 Logos 自己的目录中。安装器会导入初始数据库，生成独立环境文件，验证 systemd 和 Caddy 配置，启动服务并平滑重载 Caddy。原 Caddy 主配置会保存一份仅 root 可读的备份。

```sh
sudo python3 /path/to/upload/app/deploy/evolve/install.py \
  --release /path/to/upload/app \
  --release-id 20261208T120000Z \
  --initial-db /path/to/upload/initial.sqlite \
  --access /path/to/upload/access.json
```

每次发布使用新的 UTC 时间戳。更新会保留服务器现有的数据库和模型环境配置。应用健康检查失败时，安装器会切回上一版本代码。数据库在发布目录之外，不随切换版本而替换。发布完成后删除上传临时目录。

## 资源和备份

应用的 V8 堆上限为 160MiB，systemd 内存软阈值为 192MiB，硬上限为 256MiB。数据库备份进程单独限制在 128MiB。这些限制用于控制 Logos 的占用，实际容量仍取决于并发和学习记录大小。

`logos-backup.timer` 每天北京时间 03:30 后随机延迟最多十分钟进行在线备份。备份位于同一块持久盘，还应定期复制到本机或其他独立存储。

```sh
sudo systemctl status logos.service logos-backup.timer
sudo systemctl start logos-backup.service
sudo journalctl -u logos.service -n 50 --no-pager
sudo systemctl restart logos.service
```

模型密钥在服务器 `/etc/logos/logos.env` 中配置，修改后重启 `logos.service`。首次部署不读取 Evolve 的模型密钥。未配置时可使用学习、自检和记录功能，真实 AI 评估需配置提供商密钥。

## 回退

先生成数据库备份，再将 `/opt/logos/current` 原子切换到上一个发布目录并重启 `logos.service`。只有在明确需要恢复数据时才恢复数据库备份，恢复前停止 Logos 并另存当前数据库。撤销 HTTPS 入口时移除 Caddy 主配置中的 Logos import，验证配置后重载 Caddy。
