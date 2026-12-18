# Logos

Logos 是供个人和受邀小组使用的八股资料库。成员共享不同来源的完整技术资料，按分类和学习阶段阅读，独立管理学习计划、练习和面试记录。

## 使用已部署的服务器版本

打开 [Logos 线上工作台](https://lyclccylcq.github.io/Logos/) 并使用自己的账号登录。新成员使用管理员提供的邀请链接注册。前端由 GitHub Pages 发布，后端与学习数据库运行在 Google Cloud 的共享服务器上。

点击顶栏右侧的「账号」或进入「设置 → 我的账号」，可选择「切换账号」或「退出登录」。切换时输入另一个账号的用户名和密码，验证成功后进入该账号的学习首页或管理台。切换和退出会同步到同一浏览器里同一站点的其他标签页，其他设备的登录不受影响。请先保存正在编辑的内容。

原有 [服务器直连入口](https://35.252.204.250) 继续可用。前端发布与后端连接说明见 [GitHub Pages 部署说明](deploy/github-pages/README.md)。

IP 证书由 Let's Encrypt 签发，服务器每六小时检查续期，续期后自动平滑重载网关。公网发布和恢复方法见 [部署说明](deploy/evolve/README.md)。

SSH 隧道仍可作为备用入口。在项目目录运行 `sh scripts/connect-evolve.sh`，然后打开 [Logos 私有入口](http://127.0.0.1:4173)。公网工作台可以独立于这台电脑和 SSH 隧道使用。

## 开发与 PR

以 `main` 为集成分支，任务在 `codex/<任务名>` 分支开发并提交草稿 PR。通过 `Test and build` 和审查后合并，Pages 只从 `main` 发布。操作步骤见 [贡献说明](CONTRIBUTING.md)，代理开发规则见 [AGENTS.md](AGENTS.md)。

## 本地开发启动

需要 Node.js 24 或更新版本。

```sh
npm install
npm start
```

打开 [Logos 本机工作台](http://127.0.0.1:4173)。

`public/index.html` 是构建使用的源码模板。本地开发通过上述 HTTP 服务访问；直接打开源码文件时，可点击页面中的「打开线上工作台」进入已部署版本。

本机端口 4173 若用于服务器隧道，先按 [部署说明](deploy/evolve/README.md) 关闭隧道，再启动本地开发服务。

修改源文件后运行 <code>npm run build</code>，刷新页面即可查看更新。<code>npm run serve</code> 使用已有构建启动服务。

## AI 配置

复制 <code>.env.example</code> 为 <code>.env</code>，在服务端填写 <code>AI_API_KEY</code>，并根据提供商配置 <code>AI_BASE_URL</code> 和 <code>AI_MODEL</code>。重新启动服务后生效。模型名称与接口地址也可在应用的「AI 配置」中保存，其优先级高于环境变量。

接口需兼容 OpenAI Chat Completions，支持 SSE 流式返回和 JSON 对象输出。评估采用模型对语义的判断，反馈中的回答引用会核对是否来自用户实际原文。协议说明见 [OpenAI Chat Completions 文档](https://developers.openai.com/api/reference/resources/chat)。

未配置密钥时，可使用知识库、自检练习、预设追问和学习记录。此模式提供参考要点，个人回答以未评分记录保存。新账户不写入示例学习记录。资料讲解按入门、机制、实现选择不同正文；缺少某层内容会明确显示缺口。

真实提供商的调用仍需使用你自己的服务端密钥验证。接口已使用本机模拟提供商验证流式输出、结构化评估和动态追问的数据传递。

## 核心功能

- 管理员在「设置」中创建邀请链接。成员自行注册、修改昵称和密码，在「AI 配置」中管理自己的模型和密钥。[启用、迁移与备份说明](deploy/multi-user.md)
- 「学习首页」显示今日任务、全库与分类进度、练习统计和最近 365 天的学习日志。点击方格可查看当天读完的章节和答题次数。即使没有计划，也能直接开始第一节未读课程。
- 「八股资料库」把基础知识和面试题分栏展示，各自按领域、阶段检索和连续阅读。「学习导读」中的学习方法、Java 路线与资源导航可单独查阅。
- 「学习计划」可选「只学基础知识」「只练面试题」或「知识与面试题搭配」。搭配时在每个领域内逐阶段先学知识、再练对应的题。计划按选定的未读节数和 1–365 天的期限安排，跳过导读、已读和未就绪的资料。旧计划保留创建时固定的篇目。每天按北京时间更新，漏学的任务按剩余天数分摊，提前完成后可继续学习。调整计划会从当天重新选取未读章节，结束计划会保留个人进度和日志。
- 「共建资料库」支持提交链接采集完整技术文章，也可撰写 Markdown 补充资料并手动选择分类和学习阶段。练习卡片中新添加的知识点和题目也对小组开放。
- [完整资料库](content/reading-library/README.md) 的基础包、补充包和 Android 资料覆盖 17 个领域及独立导读专题。77 篇目录条目中已准备 60 篇上游原文、12 篇原创问答，另 5 篇旧外链标为待恢复。共 506 节上游正文和 74 道原创问答。Java 8 五篇原文设有独立专栏，Java 入门 80 问完整归位。
- 在「八股资料库」点「Android · 从基础开始」，按 12 个阶段学习应用运行、状态恢复、组件、协程、IPC、View、Compose、数据、架构、构建、性能与综合面试。已有基础时可直接进入「Android 面试实战」。[选源记录和阶段清单](content/reading-library/audit/2026-12-16-android.md) 标明技术正文、校正和暂未采用的样本。
- 按学习路径或原文章阅读，提供全文搜索、章节目录、公式 / 表格 / 完整代码、前后顺序、独立校正、阅读笔记和已读状态。
- 历史练习卡片、147 个知识点和 160 道主问题继续可用，保留个人回答及笔记；旧摘要不再作为资料库的主要阅读内容。
- 按领域、主题、知识点和问题组织内容，支持搜索、新增知识内容、编辑讲解与参考答案。
- 主动回忆支持自然语言、代码、提示、不确定和不会标记，作答后可查看参考答案。
- 专题、综合、薄弱点、随机和岗位面试，逐次追问，结束后保存逐题回顾。
- 从回答质量、追问表现、重复回忆和时间间隔推导掌握状态，支持手动调整。
- 按回答表现、复习间隔和面试相关性安排复习队列。
- 笔记、收藏、错题、学习分析、JSON 导出、浅色与深色主题。

## 数据与运行边界

学习内容、完整资料、归档图片、阅读笔记、已读状态、模型设置和未提交草稿保存在后端的 SQLite 数据库，默认路径为项目的 <code>data/logos.sqlite</code>。浏览器中的旧草稿会在打开对应题目时迁移到后端。SQLite 的事务和 WAL 保证每次修改完整写入。运行 <code>npm run backup</code> 可生成在线备份。

Java 全文按用户确认的个人使用授权存放在私有后端，不随公开代码发布。新安装可直接读取 16 篇 AI 文章、8 篇 Android 原文、12 篇 Android 原创问答和基础课。Java、补充资料和归档配图的准备方法见 [资料库导入说明](content/reading-library/README.md)。

服务默认仅监听 <code>127.0.0.1</code>，面向本机单用户。请求会检查 Host 和 Origin，独立前端仅允许明确配置的 Pages 来源访问 API。公网认证由 Caddy 验证。API 密钥只从服务端环境读取，浏览器收到的是配置状态。<code>.env</code>、数据库、依赖和构建输出均已加入 <code>.gitignore</code>。

独立前端登录后使用后端签发的 30 天随机会话，刷新可恢复，退出会撤销。浏览器不持久化访问密码。学习记录继续保存在 SQLite。新账户从零开始，系统不注入示例答题或掌握状态。完整原文之外提供 [57 节基础课程](content/foundations/README.md)，按概念、示例、自检进入原文学习。

<code>PORT</code> 可修改端口，<code>LOGOS_DB_PATH</code> 指定数据库路径。<code>HOST</code> 配置监听地址，<code>PUBLIC_ORIGIN</code> 配置服务器公开访问地址，<code>PAGES_ORIGIN</code> 允许额外的前端来源。构建时的 <code>LOGOS_API_ORIGIN</code> 指定独立前端连接的 HTTPS API 地址。

Google Cloud 在同一组织下使用 Shared Infrastructure、Evolve 和 Logos 三个云项目。Evolve 与 Logos 应用共用 Shared Infrastructure 项目中的服务器。应用项目 ID 分别为 `evolve-lyclccylcq`、`logos-lyclccylcq`，共享虚拟机仍归属 `project-dd908638-88ee-4273-b8d`。运行时使用独立的 systemd 服务和 SQLite 数据目录，现有 Evolve 启动配置仍保留在基础设施项目的 Secret Manager 中。详细归属见 [共享服务器部署说明](deploy/evolve/README.md) 与 [云项目管理说明](deploy/gcp/README.md)。Docker 部署见 [Docker 部署说明](deploy/README.md)。

## 代码结构

- <code>client/</code> 包含 React 页面、可复用界面组件和流式请求处理。
- <code>server/</code> 包含本机 HTTP 服务、SQLite 存储、模型接口和初始内容。
- <code>content/</code> 保存经过筛选的知识包、来源清单与校正记录；启动时事务导入，保留已有笔记、回答和个人修改。
- <code>shared/learning.mjs</code> 包含掌握状态、复习间隔和搜索逻辑。
- <code>scripts/build.mjs</code> 使用 esbuild 生成 <code>dist/</code>。
