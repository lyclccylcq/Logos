# Logos 重构记录

2026 年 12 月 19 日，基于 [ae750f7](https://github.com/lyclccylcq/Logos/commit/ae750f70bdccc2b123a6f2cbbdcff30d822013ad)。

这次排查里有个容易复现的问题。打开一道练习题，切到别的窗口再切回来，浏览器会向服务器取一次草稿。如果这次请求很慢，等你写完新答案、提交成功，先前的草稿才回来，输入框就会重新出现旧答案。

这个问题牵涉页面焦点、草稿版本和答题事务。原来，主动回忆和模拟面试各写了一遍提交逻辑，服务端的题目校验、模型调用和数据库写入又都挤在入口文件里。现在可以从一条提交路径把这几件事顺着看完。

## 一次回答如何保存

1. [草稿模块](../client/answers/draft.js)跟着账号和题目走。面试还要区分轮次。开始编辑或提交时，取消尚未返回的读取。上一次写入没结束，下一次就等它返回版本号。两页同时修改时，保留本页输入并显示服务器版本，由使用者选择。
2. [提交逻辑](../client/answers/useAnswerSubmission.js)先等草稿写完，再发回答。同一页面因断线重试相同内容时，沿用原请求 ID。改过答案再提交，分配新 ID。
3. [答题接口](../server/routes/answers.mjs)先核对已保存的记录。需要模型评估或追问时，等网络请求结束再进入 SQLite 事务。模拟面试进行中，评估和参考答案留在服务端，交卷后再展示。
4. [工作区存储](../server/storage/workspace.mjs)在同一笔事务里写回答、清理对应草稿。清理前再比一次内容。如果另一页已经写了新答案，就留下那份草稿。清空时也保留版本号，迟到的旧写入会收到冲突提示。

阅读笔记沿用同一套[版本检查](../server/storage/versioned-text.mjs)，仍由读者手动保存。处理冲突时如果第三个页面又改了笔记，服务器会返回新版本，供读者再次核对。

## 修改功能时从哪儿看

| 要改的内容 | 入口 | 容易漏掉的地方 |
| --- | --- | --- |
| 页面与导航 | [页面表](../client/app/pages.jsx)、[工作台](../client/app/Shell.jsx) | 学习账号和管理员有各自的菜单。接口权限在服务端另行检查。 |
| 接口与权限 | [应用组装](../server/app.mjs)、[路由](../server/routes/)、[权限检查](../server/http/router.mjs) | 每个接口声明访问范围。管理员能预览正文，不能借此写入个人进度。 |
| 账号与本地数据 | [打开数据库](../server/store.mjs)、[成员库](../server/user-databases.mjs)、[建表和初始化](../server/storage/schema.mjs) | 原管理员沿用主库。成员库按需打开，跨过异步调用后再取当前连接。 |
| 资料库与历史卡片 | [阅读页](../client/reading/)、[卡片](../client/cards/)、[原文关联](../shared/reading-entry.mjs) | 历史卡片按稳定 ID 和来源定位原文，用户编辑过的卡片仍能单独打开。 |
| 共建资料 | [任务列表](../server/submissions.mjs)、[采集](../server/contributions/worker.mjs)、[发布](../server/contributions/publication.mjs) | 抓到的原文与分类意见分开保存。人工恢复可以直接沿用已留存的正文。 |
| AI 老师和面试评估 | [对话状态](../client/teacher/useConversation.js)、[模型请求](../server/ai/)、[事件流解析](../shared/event-stream.mjs) | 关掉面板后回答可以继续生成。模型中断时不能把半截回答当成完整记录。 |

服务启动分两步。[入口](../server/index.mjs)先调用 `openStore()`，再创建应用并监听端口。导入模块本身不会打开学习数据库。只想核对资料包时，直接从 [reading-bundles.mjs](../server/reading-bundles.mjs) 引入校验函数即可。

## 目录和原文

Android 课程有 12 个阶段，旧的人工归类下拉框只列出前 5 个。现在新建文章、人工恢复和服务端校验都读取当前目录里的阶段 ID。若模型返回的逐节分类漏掉一节，或把同一节分了两次，任务会停在“需要处理”，原文仍可查看。

发布和重新归类会更新目录版本。阅读页、全文搜索、上下节链接和归档配图随同一版本刷新。已有章节 ID 保持不变，原来的笔记和阅读进度仍能对应到同一节。

本次没有改动 `content/` 下的资料。完整性检查核对了 45 份固定来源、Java 基础 80 问、7 篇已恢复的外链原文和 21 张 Android 配图。外链清单里仍有 5 篇待恢复原文和 12 处动态配图缺口，具体范围见[资料库说明](../content/reading-library/README.md)。

## 升级和备份

不需要手工改表、重建学习库或重新导入正文。已有成员库打开时会走和主库相同的内置卡片检查。新账号各自取得一份可编辑的初始卡片。

多用户备份要把主库和同名的 `.accounts/` 目录一起保管。以前目标目录重名时，失败清理可能删掉原有的成员备份。现在遇到重名会退出，只清理由本次操作创建的文件。各库依次备份，要求所有账号处于同一时点时，应先暂停写入。

旧镜像只带了打包后的前端和服务代码，服务启动时会找不到正文解析器。现在镜像安装生产依赖，服务器安装和更新也会在切换版本前运行 `npm run check:runtime`。手工打包按[发布包清单](../deploy/evolve/README.md#安装与更新)准备，真实数据库、密钥和私有资料放在发布目录外。

## 怎么复查

[提交前验证](../CONTRIBUTING.md#提交前验证)列出了完整命令。定位具体回归时可以先跑下面几组。

```sh
node --test tests/draft-client.test.mjs tests/storage.test.mjs tests/learning-api.test.mjs
node --test tests/community-review.test.mjs tests/reading-client.test.mjs tests/teacher-client.test.mjs
node --test tests/architecture.test.mjs tests/multi-user-backup.test.mjs tests/release.test.mjs
```

本机还用临时账号走了一遍笔记冲突、草稿重载与提交、面试回顾、发布到 Android 第 12 阶段和切换账号。桌面与手机各检查了 23 条页面路径。首页、资料库、练习卡片、主动回忆和模拟面试的截图与改动前一致。学习分析页原来在 390 像素宽的屏幕上多出 88 像素，现在按图表宽度安排日期标签，320 到 1280 像素间抽查的 7 个宽度都能放下。

模型相关测试使用本地模拟服务。上述验证没有调用真实模型，也没有改动线上学习记录。
