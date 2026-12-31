# 主动制造乱序，让一条自动测试真的失败

## 基本原理

一个可验证的案例要说明初始状态、输入顺序和最终断言。先把状态变化提取为只依赖参数的函数，直接传入两种到达顺序。再用模拟器检查真实回调、页面显示与存储。两组测试负责发现不同的错误。

## 让断言变红再恢复

1. 在 notes-android 根目录执行 `gradle :app:testDebugUnitTest`。用浏览器打开 app/build/reports/tests/testDebugUnitTest/index.html，找到 ResultStateTest 的三项测试。
2. 读第一项。先 start 两次，当前编号为 2。随后执行 `receive(2, "new")`、`receive(1, "old")`。预期仍显示 new，忽略计数为 1。第二项先给旧值，最新结果没来前还应继续等待。
3. 在练习副本里把 ResultState.kt 的 `if (number == active)` 暂改为 `if (number > 0)`，重跑，阅读 expected 和 actual。三项都应失败。恢复原条件再运行，确认重新通过。

若验证协程延迟，可注入测试调度器并用 runTest 控制虚拟时间。也可用测试替身暂存请求，按指定顺序交付响应。避免把“恰好等得够久”当成同步条件。

## 完整编辑路径

| 动作 | 在模拟器观察什么 |
| --- | --- |
| 打开页面，输入两侧带空格的 A 并收藏 | 标题和按钮一起更新 |
| 发起模拟新旧请求，三秒内旋转 | 草稿、收藏保留，最终是新结果，第一次忽略 1 次 |
| 预览后系统返回，再预览并确认去空格 | 取消时保留空格，确认时输入框只有 A |
| 连续保存两次，等每次结束 | 本地表仍只有一行 |
| 改成 AC 不保存，点读取 | 输入框 AC，本机记录 A |
| 后台回收进程并恢复原任务 | 核对进程号、轻量状态与数据库记录，区分新开页面 |

设备自动化应等明确的状态或空闲信号，用测试数据隔离账号与存储。既检查文字，也核对数据库或调用次数。小练习没有模拟外部付费或通知，不能据此断言网络副作用也只发生一次。

## 把旧库放进测试里

先用普通的本地测试分别检查 ResultStateTest 的 3 项、PagesTest 的 6 项和 ChangesTest 的 3 项。再用专用的空白模拟器测 SQLite。只连接这一台练习设备，避免影响其他应用数据。连接测试任务可能移除练习应用，已有练习记录时另建一台模拟器。

在根目录运行 `gradle :app:connectedDebugAndroidTest`，检查 MigrationTest 的两项结果。第一项先用旧结构写入 7 和 A，再用新版 LocalNote 打开，期望第三列为 0，原正文仍为 A。第二项直接建新库，连续保存同一条 A 两次，记录为 7、A、2。两项都查列名、主键与默认值。测试各用独立临时库。

在练习副本只把 onUpgrade 语句中的 DEFAULT 0 换成 DEFAULT 1，保留 onCreate。先猜哪条会失败。空库仍能通过，旧库的结构和初始值不再符合约定。恢复后再跑。若只验证首次安装，这个问题就可能一路漏过去。

[设备测试](https://developer.android.com/training/testing/instrumented-tests)

## 延伸核对

[Android 测试基础](https://developer.android.com/training/testing/fundamentals) · [协程测试](https://developer.android.com/kotlin/coroutines/test) · [等待空闲](https://developer.android.com/training/testing/espresso/idling-resource)
