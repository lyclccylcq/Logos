# 共享服务器部署

目标为 Google Cloud 的 Shared Infrastructure 项目 `project-dd908638-88ee-4273-b8d` 中的 `evolve` 实例，区域 `us-west1-b`。现有配置为 Debian 12、e2-micro、1GB 内存、30GB 标准持久盘。Logos 使用独立的系统用户、systemd 服务和数据目录，接入现有 Caddy。前端在开发电脑构建，服务器只运行 Node.js 和 SQLite。

同一组织下另有 Evolve 项目 `evolve-lyclccylcq` 和 Logos 项目 `logos-lyclccylcq`，用于应用专属 API、权限及后续云资源管理。两个后端均运行在 Shared Infrastructure 项目的共享虚拟机上，服务器费用归属基础设施项目。两个应用的启停、发布、环境配置和数据目录各自管理。Evolve 现有启动密钥仍位于基础设施项目的 Secret Manager，尚未迁移。完整归属见 [云项目管理说明](../gcp/README.md)。

## 目录和入口

| 用途 | 位置 |
| --- | --- |
| HTTPS 地址 | `https://logos.35-252-204-250.sslip.io` |
| SSH 隧道入口 | `http://127.0.0.1:4173`，连接后访问服务器数据库 |
| 本机登录凭据 | `data/deployment/evolve-access.json`，权限 600，已被 Git 忽略 |
| 应用服务 | `logos.service` |
| 当前发布 | `/opt/logos/current`，指向 `releases` 下的版本目录 |
| 独立 Node.js 24 | `/opt/logos/node` |
| 数据库 | `/var/lib/logos/logos.sqlite` |
| 服务端模型环境 | `/etc/logos/logos.env`，root 和 logos 组可读 |
| Caddy 站点 | `/etc/caddy/logos.caddy` |
| 数据库备份 | `/var/lib/logos/backups/`，保留最近 14 份 |

当前 HTTPS 地址利用现有公网 IP 解析。实例 IP 变化时，需要更新入口和 `PUBLIC_ORIGIN`。登录使用独立的 `logos` 用户和随机生成的访问密码，密码仅保存在本机凭据文件中。服务端只保留 bcrypt 哈希。

本次验收发现，开发电脑的网络会把 `sslip.io` 和 `nip.io` 临时域名解析到其他 IP。指定正确 IP 时，HTTPS 证书、密码认证和保存接口均验证通过。普通公网访问需要正常的域名解析或绑定自己的域名。当前通过 SSH 隧道提供可用的本机入口，应用实际运行在 Evolve 服务器。

## 连接服务器使用

```sh
sh scripts/connect-evolve.sh
```

脚本使用已有 Google Compute Engine SSH 密钥，验证服务器主机密钥，建立只监听本机回环地址的隧道，然后打开工作台。私有入口通过 SSH 密钥认证。服务器上的 SQLite 在 SSH 断开后仍保留。网络中断或电脑重启后重新运行脚本。

本机端口 4173 专用于隧道。需要本地开发时，先关闭隧道，再启动 `npm start`。

```sh
ssh -S "$PWD/data/deployment/evolve-ssh.sock" -O exit yukina@35.252.204.250
```

## 安装与更新

先在本机执行 `npm run build`，再用 `node scripts/backup.mjs <新的备份路径>` 生成在线备份。备份包含当前学习记录、模型设置和已经保存的草稿。把 `dist/`、`server/`、`shared/`、`scripts/backup.mjs` 和 `deploy/evolve/` 打包成 `app/` 目录，连同数据库备份和凭据文件，通过 SSH 上传到服务器上权限为 700 的临时目录。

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
