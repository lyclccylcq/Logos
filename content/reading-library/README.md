# 完整八股资料库

## JavaUp 主教材

安装 [JavaUp 资料包](javaup/README.md)后，首页、计划、连续阅读和默认搜索使用作者分类。旧版中的独有材料可在「补充阅读」中查找，重合材料集中到「旧资料归档」。两个分区均独立搜索。两个系列保留 495 篇公开 Markdown 的全部字节，含 74 篇作者试读。每篇可以核对原始文本、署名、许可和固定提交。下面各包的历史统计不含 JavaUp，旧 ID、笔记和已读记录继续使用。

本资料库的主内容是经过筛选的原始技术正文。分类、学习顺序、补充说明和校正作为独立元数据保存，不用摘要替换原文，也不把不同作者的解释强行揉成一段回答。

## 原有资料与未安装 JavaUp 时的目录

基础包和补充包的检查结果见 [12 月 9 日全分类审计](audit/2026-12-09-foundation-gaps.md)，当时分别核对旧练习界面 14 个领域与阅读库 16 个领域。后续 [Android 选源和学习路径](audit/2026-12-16-android.md) 补上原来仅有四张练习卡的领域。以上资料共 17 个领域、81 个阶段、259 个主题。77 篇资料条目中有 60 篇上游全文、12 篇 Logos 原创问答和 5 篇旧外链待恢复。可用正文分为 506 节原文与 74 道原创问答。

可选的私有专题「AI 与后端基础知识和面试题」另收录 9 份手册选文，包含 70 节基础知识、348 道面试题与 266 张配图。基础知识进入学习路径，问答进入面试题库。两边都可在专题内按来源顺序阅读。具体取舍和原表缺失情况见 [12 月 18 日手册筛选记录](audit/2026-12-18-handbooks.md)。

[基础教程](../foundations/README.md)共 244 节原创课、856 条术语解释。所有课程、[八股问答](../foundations/oral-questions.mjs)、[面经转述](../foundations/interviews.mjs)和 [13 份实操问答](practical/plan.mjs)随服务提供，未安装的私人资料不会出现在相关题目和练习推荐中。检索覆盖课程正文和校正说明。笔记和已读状态保存在后端，已读不自动提升掌握状态。

两个固定仓库快照的基础包保留 45 篇来源文章，分为 16 个领域、217 个学习主题、383 个原文章节，保留 283,427 字符的技术正文和 173 张配图。Java 入门 80 个问题全部保留，分别归入语言、对象、集合、异常、I/O、JVM 与并发等学习阶段。原始源码、数学公式、表格和必要的案例背景保留；原文代码有错误时保留原片段，另写明确的校正或修正示例。

## 原有课程和面试题怎么分

读 JVM 运行时内存，下一节是类加载。想检验理解，可以在课末试着判断三次嵌套调用中哪个栈帧先弹出。成组的 JVM 面试题在「面试题库」，有自己的前后顺序。

- 最早的 580 节资料中，276 节是讲解和技术文章，304 节是问答或题组。部分题组含多道小问，统计按章节计算。Java 学习路线和资源导航放在「延伸阅读」。另增 40 节原创实操问答。
- 安装基础包、补充包、Android 资料与手册后，24 个领域共 590 节课程与阅读材料、692 节面试题或题组，后者含 348 节手册问答。590 节中有一处原文待补，保留入口与替代课程，连续翻页和新计划会跳过，589 节可学。小组投稿另计。
- 基础教程有 111 章、244 节，手册精读有 24 章、70 节，技术文章有 47 章、254 节，延伸阅读有 2 组、22 节。面试题库按 172 个知识点分组。自选领域按目录取课，也可按[五条路线](../../shared/learning-paths.mjs)跨领域分阶段学习。预览会追溯前置，并提示所选节数是否覆盖全部方向。旧计划保留原来的选课顺序。
- [分区规则](../../shared/reading-tracks.mjs)按章节类型和已核对的来源区分文章与题组。同一份来源里既有讲解又有面试题时，按章节归类。「来源核对」保留整份原文，旧链接、笔记和已读记录仍使用原来的章节 ID。
- [基础课例题](../foundations/examples.mjs)按文件名关联，[手册例题](../foundations/handbook-examples.mjs)按手册顺序关联。手册有独立的[原创讲解](../foundations/handbook-guides.mjs)和[换条件练习](../foundations/handbook-transfer.mjs)。技术文章与延伸阅读按主题 ID 关联[导读](../foundations/article-guides.mjs)，按章节 ID 关联[练习与前置段落](../foundations/article-practice/index.mjs)。更新来源要复查顺序、关联和段落。
- [题课关联](../../server/question-bridges.mjs)把题目和小问连到具体基础课小节，支持从课文回到原题。原有题组的[另例讲解](worked/index.mjs)与[校正或补充](revisions.mjs)单独保存。整篇原文不插入这些练习，原文校验值不变。维护方法见[教学结构审查](../../docs/foundation-concepts.md)。

## 内容、来源与学习路径

- `catalog.json` 记录每个来源的仓库、提交、路径、Git Blob、原始 / 保留正文校验值、保留和排除的行范围；每节均能定位回固定版本原文。
- `linked-catalog.json` 记录恢复来源、历史提交、公开备份、章节校验值和 86 项来源核对。正文仍只在私有补充包。
- `android/` 维护 [8 篇快照清单](android/snapshots.json)、[上游许可](android/licenses/)、[图片校验信息](android/images.json)、[逐节校正](android/annotations.mjs)、[独立问答](android/interviews/) 和 [12 阶段学习顺序](android/plan.mjs)。`server/android-library.mjs` 在服务启动时校验并切分资料。`server/reading-catalog.mjs` 合并各目录，保留旧私有包校验值、章节 ID 和个人记录。
- [章节表](chapters.mjs)按课程文件名、来源与起始位置指定知识点。共享的 [subjectGroups](../../shared/study.mjs) 按领域、分区、章节生成目录和阅读顺序。尚未单独归类的新投稿沿用投稿时选择的阶段。更新来源版本时须复核起始位置、章节分类与手册示例的关联。
- `plan.mjs` 维护领域、阶段、前置领域、主题和顺序。先按依赖组织主题，再保留同主题下不同文章和问题的完整内容。任何新增章节都必须明确归位；不依赖“高频”标签、公司名或文章发布时间排序。
- `annotations.mjs` 维护校正、版本说明和补充代码。旁注与原文分开呈现，避免不透明地改写原作者的意思。
- `sources/` 按字节保存可公开分发的 AI 和 Android 原始 Markdown。AI 来源为 [Lau-Jonathan/LLM-Agent-Interview-Guide](https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/tree/5adfdb5355922854f6dd7ce593ca9e64c6c68eed)，许可证见 [上游许可副本](../interview-2026-12/LICENSE-LLM-Agent-Interview-Guide.txt)。Android 来源为 MIT 和 Apache-2.0 许可，正文的保留范围与排除理由逐篇记录。
- Java 仓库的原始来源为 [CoderLeixiaoshuai/java-eight-part](https://github.com/CoderLeixiaoshuai/java-eight-part/tree/77620444e663d2bd54fc2286678162f473478d35)。用户已确认取得全文转载授权，限定个人、非商业使用。Java 正文及所有归档图片存放在被 Git 忽略的私有资料包和后端 SQLite，不进入公开仓库或 Pages 构建产物；该确认不是向其他使用者授予通用再分发许可。

补充包逐条核对 README 目录与技术外链，补回被删的 Java 8 函数接口原文、学习路线、工程工具与资源导航、软总线历史架构及两篇可恢复的外链正文。仅基础包和补充包共 57 篇来源条目，其中 52 篇全文已准备、440 个原文章节。5 篇受站点验证阻挡，明确标为待恢复。Git 工作流备份有 12 张仅提供动态地址的图片，正文明确标记待恢复。

Android 的 8 篇原文按原始行重组为 66 节，保留 102,295 字符。28 节基础课和 13 节技术文章组成 41 节课程。上游 53 节题组、12 份独立编写的 74 道中文题和 3 道新增实操题共 130 节。跨领域 Android 学习路线另按前置和阶段选择课程。旧的 Activity、Handler、ANR 和 Compose 卡片按稳定 ID 关联材料，不要求重置。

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

验证包括源 Git Blob 与正文完整性、80 问覆盖、分区与知识点覆盖、阶段及主题顺序、代码块边界、重复导入、个人数据保留、笔记冲突处理、全文搜索、受保护配图，以及表格、公式、安全 Markdown 和桌面 / 手机阅读。执行 `node --test tests/*.test.mjs`，分别构建同源与 Pages 版本；完整私有包另外运行上述内容检查。
