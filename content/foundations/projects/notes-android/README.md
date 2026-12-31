# 笔记练习

不需要账号或远端服务。只在练习模拟器里输入虚构文字。程序没有网络权限，不会发出真实请求。

## 准备

1. 解压后找到与 app 文件夹同级的 settings.gradle.kts。把这一层当作根目录。需要 JDK 17 或 21、Gradle 8.13、Android SDK Platform 36 与 Build Tools 35.0.0。Android Studio 可以在 SDK Manager 里安装缺少的 SDK，并在 Device Manager 里新建一台 API 26 或更高的模拟器。推荐用 API 36。
2. 在终端执行 java -version 和 gradle -v。下载地址为 https://gradle.org/releases/ ，选 8.13 的 binary-only 压缩包，解压后把 bin 目录加入 PATH。若系统有多个版本，可以直接用该目录内的 gradle，Windows 选 gradle.bat。
3. 将 ANDROID_HOME 指向 SDK Manager 顶部显示的 Android SDK Location，重新打开终端。或在工程根目录自行创建 local.properties，填一行 sdk.dir=实际路径，Windows 路径可用正斜杠。不要把这个本机配置分享给其他人。
4. 在根目录运行 gradle :app:testDebugUnitTest :app:assembleDebug。首次需联网访问 Google Maven 和 Maven Central。看到 BUILD SUCCESSFUL 说明 18 项本地测试与 APK 构建已通过。报告在 app/build/reports/tests/testDebugUnitTest/index.html。调试包为 app/build/outputs/apk/debug/app-debug.apk。
5. 本包只含源码。需要 Wrapper 时，在根目录执行 gradle wrapper --gradle-version 8.13，之后可使用 ./gradlew（Windows 用 gradlew.bat）。也可用支持 AGP 8.11 的 Android Studio 打开这个根目录。选择模拟器后点击 Run，启动 app。若只用命令行，先确保仅连接练习模拟器，运行 gradle :app:installDebug，再在模拟器应用列表启动“笔记练习”。

遇到 SDK location not found 先查第 3 步。找不到任务先检查目录层级。依赖解析失败先核对仓库网络和 JDK。工程固定使用 AGP 8.11.1、Kotlin 与 Compose 编译插件 2.2.21，不必为了运行示例修改版本。

## 只改本次终端

已经能构建就跳过。下面供在终端跟做时排错。先分别找到 JDK、Gradle 8.13 和 Android SDK 的根目录。JDK 下能看见 bin 和里面的 javac，macOS 上根目录可能以 Contents/Home 结尾。Gradle 下有 bin 和里面的 gradle 或 gradle.bat。SDK 地址取自 SDK Manager，安装过平台后能看到 platforms 文件夹。

先把各个“实际”路径换成你自己的。保留双引号、分隔符和原有 PATH。只使用本次终端，关闭后恢复原环境。

macOS 或 Linux 的常用终端

    export JAVA_HOME="/实际/JDK目录"
    export ANDROID_HOME="/实际/SDK目录"
    export PATH="$JAVA_HOME/bin:/实际/gradle-8.13/bin:$ANDROID_HOME/platform-tools:$PATH"
    java -version
    gradle -v
    adb version

Windows PowerShell

    $env:JAVA_HOME = "C:/实际/JDK目录"
    $env:ANDROID_HOME = "C:/实际/SDK目录"
    $env:Path = "$env:JAVA_HOME/bin;C:/实际/gradle-8.13/bin;$env:ANDROID_HOME/platform-tools;$env:Path"
    java -version
    gradle -v
    adb version

依次看到 Java 17 或 21、Gradle 8.13 和 Android Debug Bridge 的版本。只有第三条找不到时，查 SDK Manager 的 SDK Tools 是否装了 Android SDK Platform-Tools。若仍提示 SDK 路径不对，也检查根目录 local.properties 里的 sdk.dir 是否指向旧路径。在同一终端进入项目根目录再跑构建。开发工具和命令行可能使用不同的 JDK，若一边成功另一边报错，先对照两边设置。

[Gradle 安装](https://docs.gradle.org/current/userguide/installation.html) · [Android 工具环境变量](https://developer.android.com/tools/variables) · [Android 的 JDK 设置](https://developer.android.com/build/jdks)

## 操作与预期

- 输入 A，点收藏。点模拟新旧请求，在三秒内旋转模拟器。草稿 A 与收藏标记应保留，最终显示“新结果 · 忽略 1 次”。若禁止自动旋转，可按系统的旋转提示。再次点击时计数会累积。
- 输入两侧带空格的 A，点预览并返回。用系统返回键，空格仍在。再次预览，点“去掉首尾空格并返回”，空格消失。回传对象很小。
- 输入 B，两次点击保存到本机，等每次完成后再点。两次表里都是一行。输入 C 但不保存，点读取本机记录，结果为 B，输入框仍是 C。数据库记录由单一主键 7 保存，同一事务内先更新，未找到才插入。第二次保存时本地写入计数仍会加一。该例不模拟网络侧效果去重。
- 在 Android Studio 的 Logcat 过滤 NotesLab。对照预览、系统返回、转屏前后的页面实例标记与生命周期事件。程序不打印正文。

## 阅读顺序

从 app/src/main/java/learn/notes 下的 ResultState.kt 开始。把 receive 改为每次都采用返回值，再运行 ResultStateTest 的三项测试，定位失败并恢复。然后看 NotesActivity.kt 的页面入口、Editor.kt 的按钮、NotesModel.kt 的两次延迟和 LocalNote.kt 的本地表。预览的接收端在 PreviewActivity.kt。测试单独放在 app/src/test/java/learn/notes。

SavedStateHandle 只保存极短草稿，收藏由 rememberSaveable 保存，结果与忽略数只在 ViewModel 中。主动退出页面、强制停止和系统重建是不同情形。需要跨启动保留时，显式点保存到本机，并用读取按钮核实。常规卸载会删除本地数据。保留数据的卸载、覆盖安装和新装要分别验证。

## 分开验证三个机制

1. 在根目录执行 `gradle :app:testDebugUnitTest --tests '*PagesTest'`，Windows 的 cmd 使用双引号。先读 PagesTest 的第一个用例。翻页还在路上时刷新，刷新成功后旧翻页才回来，结果中只剩 9，下一页代号仍是 next。其余五项检查离线编辑、失败重试、不同筛选条件、账号边界和空页。Pages 是单线程内存模型，手工指定回包顺序，不连网络，也没有接入页面或真实 Paging 库。
2. 打开 ChangesTest，看三项角色练习。拦截处理应给有效提交附加 v2，空标题不能送出。复用的行必须清掉旧图并打开新 ID。取消观察后旧观察者不能继续收到变化。这三个小对象独立于 Compose。它们和另外六项分页、三项乱序结果测试、下面六项数据流测试合计 18 项本地测试。
3. 在一台专用空白模拟器上验证真实 SQLite。只连接该模拟器。先看 `adb devices`，若有其他设备先断开。把 SDK 的 platform-tools 加入 PATH 后可用 adb。回到根目录运行 `gradle :app:connectedDebugAndroidTest`，按输出打开设备测试报告。请先完成其他有记录的练习或另建模拟器，连接测试运行器可能卸载测试用应用。不要在装有个人资料的设备上做实验。
4. MigrationTest 放在 app/src/androidTest 下。两项测试各用独立临时库。第一项从版本 1 的记录 (7, A) 升到版本 2，读回 (7, A, 0)，修改成 B 后重新打开应为 (7, B, 1)。第二项从空库连续保存 A 两次，读回 (7, A, 2)。两条路径都核对列、类型、主键、非空限制、默认值和表结构版本。若只第一项失败，先对照 onUpgrade 和 onCreate。测试不会打开编辑页的 lab.db。

## 搜索和收藏的六项测试

在根目录打开 app/src/test/java/learn/notes/FlowExamples.kt。这两个独立练习使用真实的 Kotlin Flow 和虚拟时间，不需要给模拟器打字，也没有接入笔记页面。

- 运行 `gradle :app:testDebugUnitTest --tests "*InputTest"`。搜索输入 A 后 200 毫秒改成 AB。到第 499 毫秒没有结果，第 500 毫秒才交付 AB。再看已显示 A 后迅速改回 A、初始还没有交付过任何值的两种情况。把 debounce(300) 改成 debounce(100)，第一条应失败，试完恢复。
- 运行 `gradle :app:testDebugUnitTest --tests "*FeedTest"`。先看空列表和还没收到过值的差别，然后看晚到的收藏和同名条目换序。把 it.id in savedIds 改成 savedIds.isNotEmpty()，换序测试会发现两条记录被一起收藏。试完恢复。

## 三个模块能互相看见什么

独立的 edges 目录只需要 JDK 17 或 21 与 Gradle 8.13，不使用 Android 插件。以下命令全部在解压后的根目录执行。-p edges 指定另一个小工程。

1. 运行 `gradle -p edges :screen:run`，记录输出 7。catalog 公开返回 key 中的 NoteKey。
2. 运行 `gradle -p edges -PhideKey :screen:run`。这是预期的失败。开关将 catalog 对 key 的依赖改为 implementation，screen 编译时无法访问 NoteKey。
3. 运行 `gradle -p edges -PhideKey :screen:dependencies --configuration compileClasspath`，只看见 catalog。再单独运行 `gradle -p edges -PhideKey :screen:dependencies --configuration runtimeClasspath`，多了 key。两次查询各执行一次。
4. 回到第一步。去掉开关就会用 api 导出，输出重新变成 7。不需要清缓存。这里的 api 是依赖配置，和目录命名无关。

## 在模拟器检查 22 个结果

这些测试都在 app/src/androidTest/java/learn/notes。共十个测试类，第一次只选当前课指定的一个，最后再跑整组。先在工程根目录执行下方第一行，只构建，不会运行设备测试。第三行第一次运行时还可能从 Google Maven 等仓库取得设备测试运行器依赖。即使前两步已经成功，也要保持开发电脑能访问依赖仓库。提示缺少 com.android.tools.utp 下的组件时，先核查仓库连通性与 Gradle 的离线选项。再用 adb 检查设备列表。只有一台连接中的专用空白模拟器时才运行第三行，测试运行器可能安装和卸载调试应用。需要保留手工练习状态时单独建一个模拟器。

```text
gradle :app:assembleDebug :app:assembleDebugAndroidTest
adb devices
gradle :app:connectedDebugAndroidTest
```

打开 app/build/reports/androidTests/connected/debug/index.html 查看结果。正常应通过 22 项，且 Logcat 中没有本次练习的进程崩溃。若只想看一项，在 Android Studio 左侧打开对应 Test.kt，选择练习模拟器，单击测试函数旁的运行按钮。构建后看到两个 APK 还不代表设备断言通过。

| 文件 | 数量 | 第一个要核对的结果 |
| --- | --- | --- |
| MigrationTest | 2 | 旧库补列与空库新建都能保留预期记录 |
| BinderTest | 2 | 同进程时回传同一数组，跨进程时只是内容相等 |
| QueueTest | 2 | 回调消费 1，覆盖的方法只收到 2。安全退出不会等未来的消息 |
| MeasureTest | 2 | 上限 200 时需要 120，强制 150 时接受 150 |
| GestureTest | 3 | 横向仍给子项，纵向取消子项，按下拒绝后由父级处理 |
| BitmapTest | 2 | 先读尺寸，再比较同一张图的两种采样 |
| PageTest | 2 | A 返回时原有 Fragment 的视图已替换。不记入返回栈则无法弹出这条操作 |
| TitleTest | 2 | 旧字符串仍为 A，重查才读到 B。其他列或编号被拒绝 |
| UploadTest | 3 | 约束满足才开始，两次 U7 只受理一笔，无编号不发送 |
| OffsetTest | 2 | 25、65、25 三次按中。动画过半时分别得到 40 和 20 |

### 先对照两种安装结果

若调试包已生成，安装却报 INSTALL_FAILED_UPDATE_INCOMPATIBLE 并提示签名不一致，先留下旧应用。在两次构建环境里各运行一次 `gradle :app:signingReport`，只在本机对照 debug 的证书指纹。若不同，回到原来能构建的环境，使用原调试签名再试。签名文件不能随源码散发。若原环境不可用，另建练习模拟器验证新安装，保留原有数据。要验证记录是否保留，在覆盖前后各点一次“读取本机记录”，比较读到的文字。设备自动测试另选一台没有要保留记录的练习模拟器。

### 读懂四组新增对照

1. 在 app/src/debug 下找 PagesActivity.kt。先对照 PageTest 的两个 keep 值，再看视图创建和释放计数。没有把测试页面添加到主应用的导航里。这里的返回动作由测试代码触发，只证明本次进程内的切换。
2. 在同目录的 TitleProvider.kt 找 item、query 和 update。TitleTest 经 ContentResolver 传入记录地址，关闭读完的 Cursor，订阅地址变化，最后注销。提供方仅在本进程内保存 A 或 B，调试清单不允许其他应用直接访问。
3. 在 UploadTest 先看 waitsForAnAvailableNetwork。通过测试驱动放行网络约束，无需改模拟器网络。再看两个独立的工作函数测试，发送次数记在 calls，成功受理过的编号记在 accepted。这里人为指定尝试序号，既没有真正联网，也没有验证系统重启后的恢复。生产服务不能用内存集合替代持久去重。
4. 在 OffsetTest 先画出初始子项范围 [20,40)，平移后为 [60,80)，父容器滚动后为 [20,40)。再看两个进度函数，都是走到一半时间，第二条写入的值更小。

调试版才引入 [Fragment 1.8.9](https://developer.android.com/jetpack/androidx/releases/fragment#1.8.9)。[WorkManager 2.10.5](https://developer.android.com/jetpack/androidx/releases/work#2.10.5) 的测试工具只在设备测试使用。app/src/androidTest/AndroidManifest.xml 仅移除测试 APK 里的自动初始化入口。测试用目标进程中的驱动初始化，不需要辅助页面的独立进程去启动后台任务。修改依赖后若发现辅助页面启动时进程崩溃，核对测试包合并清单与 Logcat。正式应用的启动配置要按其依赖另行设计，见 [自定义初始化](https://developer.android.com/develop/background-work/background-tasks/persistent/configuration/custom-configuration)。

### 从绑定服务看一眼生成代码

两个服务只在 debug 变体声明，都不导出到其他应用。在 app/src/debug 中，先读 aidl/learn/notes/INoteProbe.aidl，再读 java/learn/notes/ProbeService.kt 和 AndroidManifest.xml。只有 RemoteProbe 放进 :probe 私有进程。测试在非主线程等待回调并在 finally 中解绑，数据固定用 [7, 8]。

在 app/build/generated 下查找 INoteProbe.java。不修改这个生成文件。看 asInterface 先尝试匹配本地接口，再看远端代理的 echo 怎样写入字节数组、发起调用、读取返回值。两次都改返回数组的第一个元素，只有本地调用让原数组也变成 [9, 8]。这里观察的是数组身份，不是在测内核复制次数。

### 每次只改一处

在练习副本中进行，保留预期值。每改一项只运行对应测试，确认报错和下表一致后恢复。最后再次运行全部设备测试。

| 文件 | 改动 | 应看到的差异 |
| --- | --- | --- |
| BinderTest | 将 remoteCopiesValues 里的 RemoteProbe 改成 LocalProbe | 要求不同进程，却得到同一进程 |
| QueueTest | 把 message.what == 1 改成比较 2 | handle 1 出现，handle 2 消失 |
| MeasureTest | 在 AT_MOST 时返回 MeasureSpec.getSize(widthSpec) | 期望 120，得到 200 |
| GestureTest | 把 dy > 8 改成 dy > 80 | 纵向拖动时子项收到 MOVE 和 UP，缺少 CANCEL |
| BitmapTest | 把 inSampleSize = sample 改为固定 1 | 小图预期宽 100，实际宽 400 |
| PageTest | 把 backRebuildsOnlyTheView 中 keep 的 true 改为 false | 弹出返回栈时未找到记录，期望真却返回假 |
| TitleTest | 将保存 B 的一行改为保存 A | 再查预期 B，得到 A |
| UploadTest | 把第二次调用 attempt(input, 1) 改成 attempt(workDataOf("op" to "U8"), 1) | 收到的编号为 U7、U8，没有复用 U7 |
| OffsetTest | 把 t -> t * t 改为 t -> t | 预期 20，得到 40 |

手势通过程序在主线程向真实的父子视图发送单指事件，固定 8 像素只是为了核对坐标。图片在内存中生成，不读取相册。API 36 模拟器上，Logcat 搜 NotesLab 可见 PNG=574 original=480000 smaller=30000。文件字节数、行对齐等可能随环境变化。断言优先检查宽高和实际像素存储。重复安装时要先查旧库是否存在，不要把覆盖安装、清空数据和全新安装当成同一种初始状态。

## 用回环地址分清请求、连接和缓存

http 是独立的 Java 工程。只需 JDK 17 或 21、Gradle 8.13 与本机回环权限，首次需从 Maven Central 取得依赖。使用 OkHttp 4.12.0 和 Retrofit 2.11.0。保持在和 app 同级的根目录，执行以下命令。

```text
gradle -p http run
```

程序只连接同一进程临时启动的 127.0.0.1 服务。它不用模拟器，不改手机应用的清单，不使用真实业务地址。本地缓存单独创建，结束后清理。

1. 从 http/src/main/java/notes/NotesApi.java 的 get 看起。请求路径中 id 被 7 或 8 取代。服务按 note 和编号返回一个简单字符串，Items 负责转换。再打开同目录的 Loopback.java，顺着 main、count、queue 阅读。
2. 先读三行 cache，依次是 false、true、false。查询 7、7、8 时，应用拦截器看三次，第二次 7 来自缓存，网络拦截器只见两次。本机顺序运行时通常看到一条连接，是否复用要看环境和响应体释放情况，程序不强制这个数字。
3. 第四次查 9，接口按约定返回 HTTP 200，但内容是错误格式。看到 conversion failed 才是预期。只把 wrong format 改成 note 9，检查会因没有预期异常而失败，改回后继续。
4. 看到 running 1 queued 1，接着 sync 200 queued 1。第一条异步请求还在等待放行，第二条排队，同一客户端的同步调用能先返回。随后两条异步请求都得到 200。这里的同步调用在控制台程序中，不能照搬到 Android 界面线程。
5. 分别试两个改动。先把 public, max-age=600 换成 no-store，网络次数会变为 3。恢复后把 setMaxRequests(1) 改成 2，原先排队的任务能直接获得执行机会，关于队列的断言会失败。最后恢复正确值再验证。

这里没有模拟正式环境的代理、TLS、移动网络或 HTTP/2 多路复用。连接信任与名字检查可另做网络课的本机证书练习。
