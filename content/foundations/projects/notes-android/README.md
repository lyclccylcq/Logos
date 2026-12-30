# 笔记练习

不需要账号或远端服务。只在练习模拟器里输入虚构文字。程序没有网络权限，不会发出真实请求。

## 准备

1. 解压后找到与 app 文件夹同级的 settings.gradle.kts。把这一层当作根目录。需要 JDK 17 或 21、Gradle 8.13、Android SDK Platform 36 与 Build Tools 35.0.0。Android Studio 可以在 SDK Manager 里安装缺少的 SDK，并在 Device Manager 里新建一台 API 26 或更高的模拟器。推荐用 API 36。
2. 在终端执行 java -version 和 gradle -v。下载地址为 https://gradle.org/releases/ ，选 8.13 的 binary-only 压缩包，解压后把 bin 目录加入 PATH。若系统有多个版本，可以直接用该目录内的 gradle，Windows 选 gradle.bat。
3. 将 ANDROID_HOME 指向 SDK Manager 顶部显示的 Android SDK Location，重新打开终端。或在工程根目录自行创建 local.properties，填一行 sdk.dir=实际路径，Windows 路径可用正斜杠。不要把这个本机配置分享给其他人。
4. 在根目录运行 gradle :app:testDebugUnitTest :app:assembleDebug。首次需联网访问 Google Maven 和 Maven Central。看到 BUILD SUCCESSFUL 说明12 项本地测试与 APK 构建已通过。报告在 app/build/reports/tests/testDebugUnitTest/index.html。调试包为 app/build/outputs/apk/debug/app-debug.apk。
5. 本包只含源码。需要 Wrapper 时，在根目录执行 gradle wrapper --gradle-version 8.13，之后可使用 ./gradlew（Windows 用 gradlew.bat）。也可用支持 AGP 8.11 的 Android Studio 打开这个根目录。选择模拟器后点击 Run，启动 app。若只用命令行，先确保仅连接练习模拟器，运行 gradle :app:installDebug，再在模拟器应用列表启动“笔记练习”。

遇到 SDK location not found 先查第 3 步。找不到任务先检查目录层级。依赖解析失败先核对仓库网络和 JDK。工程固定使用 AGP 8.11.1、Kotlin 与 Compose 编译插件 2.2.21，不必为了运行示例修改版本。

## 操作与预期

- 输入 A，点收藏。点模拟新旧请求，在三秒内旋转模拟器。草稿 A 与收藏标记应保留，最终显示“新结果 · 忽略 1 次”。若禁止自动旋转，可按系统的旋转提示。再次点击时计数会累积。
- 输入两侧带空格的 A，点预览并返回。用系统返回键，空格仍在。再次预览，点“去掉首尾空格并返回”，空格消失。回传对象很小。
- 输入 B，两次点击保存到本机，等每次完成后再点。两次表里都是一行。输入 C 但不保存，点读取本机记录，结果为 B，输入框仍是 C。数据库记录由单一主键 7 保存，同一事务内先更新，未找到才插入。第二次保存时本地写入计数仍会加一。该例不模拟网络侧效果去重。
- 在 Android Studio 的 Logcat 过滤 NotesLab。对照预览、系统返回、转屏前后的页面实例标记与生命周期事件。程序不打印正文。

## 阅读顺序

从 app/src/main/java/learn/notes 下的 ResultState.kt 开始。把 receive 改为每次都采用返回值，再运行 ResultStateTest 的三项测试，定位失败并恢复。然后看 NotesActivity.kt 的页面入口、Editor.kt 的按钮、NotesModel.kt 的两次延迟和 LocalNote.kt 的本地表。预览的接收端在 PreviewActivity.kt。测试单独放在 app/src/test/java/learn/notes。

SavedStateHandle 只保存极短草稿，收藏由 rememberSaveable 保存，结果与忽略数只在 ViewModel 中。主动退出页面、强制停止和系统重建是不同情形。需要跨启动保留时，显式点保存到本机，并用读取按钮核实。卸载练习应用会删除它的本地数据。
## 分开验证三个机制

1. 在根目录执行 `gradle :app:testDebugUnitTest --tests '*PagesTest'`，Windows 的 cmd 使用双引号。先读 PagesTest 的第一个用例。翻页还在路上时刷新，刷新成功后旧翻页才回来，结果中只剩 9，下一页代号仍是 next。其余五项检查离线编辑、失败重试、不同筛选条件、账号边界和空页。Pages 是单线程内存模型，手工指定回包顺序，不连网络，也没有接入页面或真实 Paging 库。
2. 打开 ChangesTest，看三项角色练习。拦截处理应给有效提交附加 v2，空标题不能送出。复用的行必须清掉旧图并打开新 ID。取消观察后旧观察者不能继续收到变化。这三个小对象独立于 Compose。它们和另外六项分页、三项乱序结果测试一起计入 12 项本地测试。
3. 在一台专用空白模拟器上验证真实 SQLite。只连接该模拟器。先看 `adb devices`，若有其他设备先断开。把 SDK 的 platform-tools 加入 PATH 后可用 adb。回到根目录运行 `gradle :app:connectedDebugAndroidTest`，按输出打开设备测试报告。请先完成其他有记录的练习或另建模拟器，连接测试运行器可能卸载测试用应用。不要在装有个人资料的设备上做实验。
4. MigrationTest 放在 app/src/androidTest 下。两项测试各用独立临时库。第一项从版本 1 的记录 (7, A) 升到版本 2，读回 (7, A, 0)，修改成 B 后重新打开应为 (7, B, 1)。第二项从空库连续保存 A 两次，读回 (7, A, 2)。两条路径都核对列、类型、主键、非空限制、默认值和表结构版本。若只第一项失败，先对照 onUpgrade 和 onCreate。测试不会打开编辑页的 lab.db。
