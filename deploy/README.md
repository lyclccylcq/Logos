# 阿里云部署

Logos 的知识内容、回答、评估、面试、笔记、收藏、模型设置与草稿存入服务器上的 SQLite。部署以单台服务器和一个应用进程为起点，数据库保存在 Docker 持久卷中。

在仓库根目录运行 `docker build -t logos:local .` 可以单独验证镜像。构建阶段使用完整依赖，运行镜像只复制前端产物、服务代码、公开资料和生产依赖。最后一步以 `node` 用户启动临时服务并检查静态文件与登录限制。这个检查使用临时目录，无需挂载现有数据卷。

## 实例与访问方式

部署起点可选 Ubuntu 24.04、2 vCPU、2 GB 内存和至少 40 GB 磁盘。这个配置用于运行应用、数据库和构建工具，模型通过配置的 API 调用。已有合适配置的 ECS 或轻量应用服务器也可以使用。

阿里云将轻量应用服务器面向个人开发者和简单应用部署。使用中国内地服务器通过域名提供网站服务时，需要按阿里云要求办理 ICP 备案。中国香港节点的备案要求不同。地域、套餐和费用以购买页为准。[阿里云产品说明](https://help.aliyun.com/zh/simple-application-server/product-overview/what-is-simple-application-server) · [备案说明](https://help.aliyun.com/zh/icp-filing/basic-icp-service/getting-started/quick-start-for-icp-filing-for-personal-websites)

初次部署可以通过 SSH 隧道私有访问。绑定域名后，附加配置可开启 HTTPS 与访问认证。

## 准备服务器

服务器需要 Docker Engine 与 Compose 插件，安装方式见 [Docker Ubuntu 官方说明](https://docs.docker.com/engine/install/ubuntu/)。

把项目源码上传到服务器的部署目录，进入该目录，复制运行配置。

```sh
cp .env.production.example .env.production
chmod 600 .env.production
```

在服务器上填写模型环境变量。<code>.env.production</code> 只用于容器运行时，Docker 构建上下文排除了环境文件和本地数据库。

SSH 的安全组规则应限定管理来源地址。启用域名 HTTPS 访问时开放 80 和 443。

## 迁移现有学习记录

先在目前保存学习记录的电脑上生成在线备份。

```sh
npm run backup -- /private/tmp/logos-migration.sqlite
```

备份包含已经提交的学习记录、模型设置和已经保存到服务器的草稿。旧浏览器中的草稿在打开对应练习或面试后会迁入数据库。

将备份通过 SSH 上传到服务器部署目录，命名为 <code>logos-migration.sqlite</code>。在第一次启动应用前构建镜像并导入。

```sh
docker compose --env-file .env.production build app
docker compose --env-file .env.production run --rm --no-deps -T app sh -c 'test ! -e /data/logos.sqlite && umask 077 && cat > /data/logos.sqlite' < logos-migration.sqlite
```

导入命令要求目标卷尚无数据库。如果已经存在数据库，先确认当前服务器的记录和恢复目标。

## 首次启动与私有访问

```sh
docker compose --env-file .env.production up -d --build
docker compose --env-file .env.production ps
```

数据库位于持久卷 <code>logos_logos_data</code> 中的 <code>/data/logos.sqlite</code>。更新或重建应用容器时会继续挂载该卷。Docker 的卷生命周期见 [持久卷文档](https://docs.docker.com/engine/storage/volumes/)。

在自己的电脑上建立 SSH 隧道，<code>logos-server</code> 为已经配置好的 SSH 主机别名。

```sh
ssh -N -L 44173:127.0.0.1:4173 logos-server
```

然后打开 <code>http://127.0.0.1:44173</code>。这个网页使用服务器上的数据库。服务端的 4173 端口绑定在服务器回环地址上，入口由 SSH 管理。

## 域名 HTTPS 访问

先将域名解析到服务器，并完成所选地域要求的接入手续。在服务器终端生成访问密码的哈希。

```sh
docker run --rm -it caddy:2 caddy hash-password
```

将域名、用户名和生成的哈希填写到 <code>.env.production</code> 的 <code>LOGOS_DOMAIN</code>、<code>LOGOS_USERNAME</code> 和 <code>LOGOS_PASSWORD_HASH</code>。哈希用单引号包围，以保留其中的美元符号。

启用 HTTPS 网关。

```sh
docker compose --env-file .env.production -f compose.yaml -f compose.public.yaml up -d --build
```

Caddy 管理 HTTPS 证书并校验用户名和密码。应用收到的浏览器 Origin 会与配置的访问地址核对。AI 流式响应通过网关直接转发。[Caddy 认证说明](https://caddyserver.com/docs/caddyfile/directives/basic_auth)

## 备份与更新

在服务器运行在线备份，并将备份目录复制出来。

```sh
docker compose --env-file .env.production exec -T app node scripts/backup.mjs
docker compose --env-file .env.production cp app:/data/backups ./logos-backups
```

把备份再保存到服务器之外的位置，可用于实例故障或磁盘损坏后的恢复。备份文件包含私人学习内容，应按个人数据管理。

更新源码后，使用与当前访问方式一致的 Compose 命令重新构建并启动。应用会继续读取原来的持久卷。

## 验收

部署后检查容器健康状态，完成一次笔记或草稿保存，刷新网页并重启应用容器，确认内容仍可恢复。随后从第二个浏览器打开同一个访问地址核对记录。配置真实模型后，再验证一次评估和连续追问。

当前开发电脑未安装 Docker。Compose 与 Dockerfile 的实际镜像构建、网关证书和远程访问，需要在目标服务器上验证。
