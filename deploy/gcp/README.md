# 云项目与共享服务器

组织 `lyclccylcq-org` 下使用一个共享基础设施项目和两个应用项目，Evolve 与 Logos 应用共用一台虚拟机。布局配置保存在 [shared-hosting.json](shared-hosting.json)。虚拟机必须归属某个项目，不能直接放在组织下。

| 项目 | 项目 ID | 用途 |
| --- | --- | --- |
| Shared Infrastructure | `project-dd908638-88ee-4273-b8d` | 现有共享虚拟机、磁盘、网络及现有运行配置 |
| Evolve | `evolve-lyclccylcq` | Evolve 专属 API、权限及后续云资源管理 |
| Logos | `logos-lyclccylcq` | Logos 后续 API、权限及云资源的独立管理 |

三个云项目关联同一结算账号。原项目的显示名从 Evolve 改为 Shared Infrastructure，项目 ID 保留。服务器原地保留，本次只创建应用项目并调整管理层级。虚拟机的计算、磁盘和公网 IP 费用归基础设施项目，免费额度按结算账号的规则合并计算。

## 管理入口

- [Shared Infrastructure 云项目](https://console.cloud.google.com/home/dashboard?project=project-dd908638-88ee-4273-b8d)
- [Evolve 云项目](https://console.cloud.google.com/home/dashboard?project=evolve-lyclccylcq)
- [Logos 云项目](https://console.cloud.google.com/home/dashboard?project=logos-lyclccylcq)
- [共享虚拟机](https://console.cloud.google.com/compute/instances?project=project-dd908638-88ee-4273-b8d)

一台虚拟机只归属一个 Google Cloud 项目。两个应用项目下都没有这台虚拟机，进入 Shared Infrastructure 云项目管理服务器。创建应用项目不会自动把既有后端变成该项目内的 Compute Engine 资源，也不会为应用生成新的 Google API 密钥。

## 已有运行配置的归属

Evolve 在启动时根据虚拟机元数据中的项目 ID，从 Secret Manager 读取运行配置。因此，现有两项 Evolve 启动配置保留在 Shared Infrastructure 项目中，应用仍使用原来的读取路径。本次未读取或迁移密钥内容。以后若要把这些配置也放进独立 Evolve 项目，需要同步修改配置读取引用和必要的访问权限，再验证服务启动。

## 分别管理应用

现有服务器中，Evolve 使用 `evolve.service`，后端监听 `127.0.0.1:8000`。Logos 使用 `logos.service`，后端监听 `127.0.0.1:4173`，环境配置在 `/etc/logos/logos.env`，学习数据库在 `/var/lib/logos/logos.sqlite`。两个服务可以分别更新、重启和查看日志。

```sh
sudo systemctl status evolve.service
sudo systemctl status logos.service
sudo systemctl restart logos.service
sudo journalctl -u logos.service -n 50 --no-pager
```

Logos 通过 [GitHub Pages 工作台](https://lyclccylcq.github.io/Logos/) 访问，网页内登录后连接共享服务器上的 HTTPS 后端。原有 [公网 IP 入口](https://35.252.204.250) 保留，Caddy 验证访问密码，证书由独立定时任务自动续期。本机 `sh scripts/connect-evolve.sh` 保留为备用 SSH 入口。前端发布见 [GitHub Pages 部署说明](../github-pages/README.md)，数据库在线备份、定时备份、公网入口及发布回退见 [共享服务器部署说明](../evolve/README.md)。

以后为 Evolve 或 Logos 启用专属 Google API 时，分别明确使用 `evolve-lyclccylcq` 或 `logos-lyclccylcq`。管理共享虚拟机或既有运行密钥时，明确指定 `project-dd908638-88ee-4273-b8d`。

Evolve 现有部署脚本依赖 CLI 的默认项目。执行这些脚本时，可用单次命令的环境变量明确指定基础设施项目，避免误把虚拟机操作指向新的应用项目。

```sh
CLOUDSDK_CORE_PROJECT=project-dd908638-88ee-4273-b8d ./deploy/deploy.sh
```

这条命令应在 Evolve 源码目录运行。应用配置资源迁移应与源代码的部署引用一起安排。
