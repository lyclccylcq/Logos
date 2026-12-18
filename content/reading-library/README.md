# 完整八股资料库

本资料库的主内容是经过筛选的原始技术正文。分类、学习顺序、补充说明和校正作为独立元数据保存，不用摘要替换原文，也不把不同作者的解释强行揉成一段回答。

基础包和补充包的检查结果见 [12 月 9 日全分类审计](audit/2026-12-09-foundation-gaps.md)，当时分别核对旧练习界面 14 个领域与阅读库 16 个领域。后续 [Android 选源和学习路径](audit/2026-12-16-android.md) 补上原来仅有四张练习卡的领域。现有 17 个领域、81 个阶段，另有独立导读专题的两个分组，共 259 个主题。77 篇资料条目中有 60 篇上游全文、12 篇 Logos 原创问答和 5 篇旧外链待恢复。可用正文分为 506 节原文与 74 道原创问答。

可选的私有手册共 9 份，分成「AI 基础知识」6 份和「AI 与后端面试题」3 份，共 70 节基础知识、348 道面试题与 266 张配图。旧专题链接仍能打开这两组资料。具体取舍和原表缺失情况见 [12 月 18 日手册筛选记录](audit/2026-12-18-handbooks.md)。

`content/foundations/` 另存 57 节 Logos 原创课程，约 8.3 万字符、190 个术语解释。56 节技术课进入基础知识，1 节学习方法课进入学习导读。每课有概念、完整小例子或流程推演、常见误解、自检与核对来源。它们不计入原文保留量。笔记和已读状态保存在后端，已读不自动提升掌握状态。

两个固定仓库快照的基础包保留 45 篇来源文章，分为 16 个领域、217 个学习主题、383 个原文章节，保留 283,427 字符的技术正文和 173 张配图。Java 入门 80 个问题全部保留，分别归入语言、对象、集合、异常、I/O、JVM 与并发等学习阶段。原始源码、数学公式、表格和必要的案例背景保留；原文代码有错误时保留原片段，另写明确的校正或修正示例。

## 内容、来源与学习路径

阅读目录按 [栏目规则](../../shared/reading-tracks.mjs) 分类。每个章节只有一个阅读栏目。搜索、同主题推荐和前后跳转限定在当前栏目。按来源打开整篇时仍保留原始顺序，原文中同一节内的题目、解释与例子一起保留。

| 栏目 | 固定目录节数 | 私有手册增量 | 归类依据 |
| --- | ---: | ---: | --- |
| 基础知识 | 319 | 70 | 基础课、技术讲解、代码、案例和参考表。标题带问号的讲解仍按内容归类 |
| 面试题 | 295 | 348 | Java 80 问、Redis 20 题、Android 历史题本与原创问答、AI 题组及问答章节、手册面试题。一个原文章节可能含多道题 |
| 学习导读 | 23 | 0 | 「学习路径与资源导航」专题收录学习方法课、Java 路线 13 节和学习资源导航 9 节 |

新计划可单选知识或面试题。默认搭配时，先按领域和阶段排序，每阶段先排首次引入的基础课和技术原文，再排同阶段的题目。只有一类内容的阶段保留已有材料。导读、已读及未导入的资料不参与新安排。已保存的计划仍按原章节 ID 和顺序读取。目录调整在服务端合并时完成，原包及其校验值保持不变，无需重新生成资料或迁移个人数据。

- `catalog.json` 记录每个来源的仓库、提交、路径、Git Blob、原始 / 保留正文校验值、保留和排除的行范围；每节均能定位回固定版本原文。
- `linked-catalog.json` 记录恢复来源、历史提交、公开备份、章节校验值和 86 项来源核对。正文仍只在私有补充包。
- `android/` 维护 [8 篇快照清单](android/snapshots.json)、[上游许可](android/licenses/)、[图片校验信息](android/images.json)、[逐节校正](android/annotations.mjs)、[独立问答](android/interviews/) 和 [12 阶段学习顺序](android/plan.mjs)。`server/android-library.mjs` 在服务启动时校验并切分资料。`server/reading-catalog.mjs` 合并三个目录，保留旧私有包校验值、章节 ID 和个人记录。
- `plan.mjs` 维护领域、阶段、前置领域、主题和顺序。先按依赖组织主题，再保留同主题下不同文章和问题的完整内容。任何新增章节都必须明确归位；不依赖“高频”标签、公司名或文章发布时间排序。
- `annotations.mjs` 维护校正、版本说明和补充代码。旁注与原文分开呈现，避免不透明地改写原作者的意思。
- `sources/` 按字节保存可公开分发的 AI 和 Android 原始 Markdown。AI 来源为 [Lau-Jonathan/LLM-Agent-Interview-Guide](https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/tree/5adfdb5355922854f6dd7ce593ca9e64c6c68eed)，许可证见 [上游许可副本](../interview-2026-12/LICENSE-LLM-Agent-Interview-Guide.txt)。Android 来源为 MIT 和 Apache-2.0 许可，正文的保留范围与排除理由逐篇记录。
- Java 仓库的原始来源为 [CoderLeixiaoshuai/java-eight-part](https://github.com/CoderLeixiaoshuai/java-eight-part/tree/77620444e663d2bd54fc2286678162f473478d35)。用户已确认取得全文转载授权，限定个人、非商业使用。Java 正文及所有归档图片存放在被 Git 忽略的私有资料包和后端 SQLite，不进入公开仓库或 Pages 构建产物；该确认不是向其他使用者授予通用再分发许可。

补充包逐条核对 README 目录与技术外链，补回被删的 Java 8 函数接口原文、学习路线、工程工具与资源导航、软总线历史架构及两篇可恢复的外链正文。仅基础包和补充包共 57 篇来源条目，其中 52 篇全文已准备、440 个原文章节。5 篇受站点验证阻挡，明确标为待恢复。Git 工作流备份有 12 张仅提供动态地址的图片，正文明确标记待恢复。

Android 新增 8 篇原文，按原始行重组为 66 节，保留 102,295 字符。另有 12 篇独立编写的中文面试问答，含 74 道题。路径从 16 节配套基础课逐段进入原文和问答，共 156 个可分配单元。旧的 Activity、Handler、ANR 和 Compose 卡片按稳定 ID 分别关联入门、机制与深入材料，不要求重置个人卡片。

上述仓库资料只排除宣传、重复目录和非技术分享。原仓库中公司面经组的技术题保留，并提示公司 / 日期未经核实。未经核验的频次统计不作为学习内容。可用技术文章不会因为个别图片、历史参数或代码错误而被整篇丢弃。

## 准备与检查私有正文

已有经核对的源文件时不必重新下载。下面命令中关于授权的参数表示操作者确认已经具备对应资料的使用权，不会修改上游许可证。

```sh
node scripts/fetch-reading-sources.mjs --authorized-private-use
node scripts/prepare-reading-library.mjs --authorized-private-use
node scripts/archive-reading-images.mjs
node scripts/check-reading-library.mjs
python3 scripts/prepare-linked-reading.py --authorized-private-use
node scripts/archive-reading-images.mjs --bundle data/library/linked-readings.json --catalog content/reading-library/linked-catalog.json --image-cache data/library/linked-image-assets.json --report data/library/linked-image-report.json
node scripts/check-linked-reading.mjs
```

获取源文件与恢复 GitHub 配图需要已登录的 `gh`；图片工具可在已有缓存基础上继续。它优先按原配图库中的 Git Blob 获取并核对图片字节，保留原 URL、资源路径和校验值，不把网络下载失败等同于文章无效。HTML 图片只在展示时转成可安全渲染的 Markdown，存储的原始正文不变。

基础包输出默认为 `data/library/repository-library.json`；补充包为 `data/library/linked-readings.json`。后者只包含实际取得的 7 篇正文，5 篇待恢复不会用空文本或自编说明伪装成原文。Java 8 删除文章固定到原仓库删除前提交；外链备份记录原链接、备份地址及 HTML/正文哈希。来源覆盖页按当前后端是否实际导入显示状态。

外链 HTML 缓存在 `data/library/linked-cache/`，需与计划中的公开页面及原作者核对。验证码页会拒绝作为正文；取得可阅读原文或同作者备份后可重新生成补充包。

基础包 `data/library/repository-library.json`，完整包包含正文与图片，属于私有材料。它不应被放进公开的 Git、PR 附件、CI artifact 或 Pages `dist/`。

### 私有手册选文

已有审核过的私有快照时，可在本机离线生成资料包。输入为 `data/imports/handbooks/normalized.json` 和同目录的归档图片。`sources` 按来源提供 `key`、`title`、`originalTitle`、`url`、`sha256` 与 `rows`。每行包含连续的 `i`、原文 `md`、块类型 `type`、可选标题 `title` 和飞书锚点 `anchor` 或 PDF 页码 `page`。`files` 将正文中的图片地址映射到分来源存储的相对文件路径。快照、图片、成品包和分享凭据均不得加入 Git、Pages 或 CI。

```sh
node scripts/prepare-interview-handbooks.mjs
node scripts/prepare-interview-handbooks.mjs --write
node --test tests/handbooks.test.mjs
```

第一条命令检查选区、正文、图片并输出目录摘要。写入时目录必须匹配 `server/handbooks.mjs` 中已审核的 SHA-256。新快照须重新核对选区和旁注。资料包默认存放在基础包旁边的 `interview-handbooks.json`，也可通过 `LOGOS_HANDBOOK_BUNDLE` 指定位置。没有该包的新安装沿用原有目录。显式指定的文件缺失或校验失败会报错。

启动服务时，手册目录、正文和图片在同一事务中导入。也可以用 `node scripts/import-reading-library.mjs --bundle data/library/interview-handbooks.json --database <目标数据库路径>` 单独导入，重启服务后加载。导入会保留原有个人笔记和已读状态。线上更新遵循合并、部署授权及 SQLite 备份流程。

## 后端保存与迁移

服务启动时从 `LOGOS_READING_BUNDLE` 指定的位置读取资料包，本地默认 `data/library/repository-library.json`。校验完整目录及正文、章节和图片后，事务导入 SQLite 的独立资料表。无私有包的新安装可直接读取 16 篇 AI 正文和 20 篇 Android 正文与问答。Java 目录明确显示未导入。

Android 的 21 张图单独存放在基础包旁边的 `android-images.json`，也可设置 `LOGOS_ANDROID_IMAGES` 指定私有文件路径。服务没有配置图片包时仍导入正文并保留原图来源。显式指定的文件缺失或校验失败会停止导入。服务启动、CI 和阅读器不会主动从外网下载图片。

```sh
# 在有 curl 和已登录 gh 的环境中准备私有归档
node scripts/prepare-android-images.mjs --fetch
# 已有图片时可改用 --source-dir，目录内以清单中的 SHA-256 命名文件，不加扩展名
node scripts/prepare-android-images.mjs --check
node scripts/audit-reading-library.mjs
```

脚本核验 URL、文件签名、字节数、SHA-256 和可用的 Git Blob，整包通过后再以权限 `600` 写入。发布时与两个旧私有包分开上传，默认可放在 `/var/lib/logos/android-images.json`，属主 `logos`。预期完整本地包共有 227 张归档图，原补充包的 12 个失效动态地址不计入。

正文、归档配图、阅读状态与个人笔记均由后端保存。重复导入不重写相同正文或图片；笔记和阅读状态单独保存，不随内容更新覆盖。旧练习卡片和原有回答、笔记、草稿、收藏、掌握度不被删除，界面提供入口跳到对应完整资料。

新账户的练习、收藏、笔记、浏览和掌握状态从空白开始，不注入示例答题。旧版明确标记 `source: example` 的系统夹具会在启动时迁出活动记录；迁移前在 `workspace_seed_archive` 保存原始工作区，重复启动不再改写。真实操作（包括使用示例模型完成的个人回答）、手动掌握状态和资料阅读进度不会按分数、名称或时间猜测删除。普通发布前仍应备份 SQLite。

讲解层次分别取前置基础课、与卡片引文最匹配的完整章节、同主题独立的实现与边界章节；没有独立材料就显示缺口，不用相同段落换标题。离线问答按资料呈现，不假装提供模型推理。课程在路径中只引入一次，后续阶段仅列为前置复习。

也可在停止服务后导入已有数据库：

```sh
node scripts/import-reading-library.mjs --bundle data/library/repository-library.json --database data/logos.sqlite
node scripts/import-reading-library.mjs --bundle data/library/linked-readings.json --database data/logos.sqlite
```

JSON 导出包含阅读正文、目录、笔记和阅读状态；SQLite 在线备份还包含已归档图片。服务端渲染接口沿用已有的 Caddy 认证及 Origin 检查；图片经认证读取为浏览器临时 Blob URL，访问密码不会放入图片链接。

## 发布与验证

改动通过 PR 合并后，从已合并提交构建后端发布包。将私有资料包单独上传至服务器 `/var/lib/logos/reading-library.json`，属主 `logos`、权限 `600`；在受保护的服务环境中设置 `LOGOS_READING_BUNDLE=/var/lib/logos/reading-library.json`。另上传私有补充包并设置 `LOGOS_LINKED_BUNDLE=/var/lib/logos/linked-readings.json`（相同目录时可用默认兄弟文件名）。按既有部署流程备份 SQLite、更新代码并核对资料数量、原文哈希与个人数据，再验证 Pages 连接的新接口。私有资料包不混入普通代码 tar 或 CI 发布包。

本地预览使用独立数据库与 `LOGOS_PREVIEW=1`，界面明确标记预览笔记只保存在本机。正式学习数据仍以线上数据库为准。

前端先于后端更新时，未就绪的资料接口会显示同步提示并保留已有练习入口；新接口就绪后可重新读取，不用旧卡片冒充全文，也不会因发布顺序出现白屏。

验证包括源 Git Blob 与正文完整性、80 问覆盖、阶段及主题顺序、代码块边界、重复导入、个人数据保留、笔记冲突处理、全文搜索、受保护配图，以及表格、公式、安全 Markdown 和桌面 / 手机阅读。执行 `node --test tests/*.test.mjs`，分别构建同源与 Pages 版本；完整私有包另外运行上述内容检查。
