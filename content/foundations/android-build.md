# 模块、构建产物与测试

## 基本原理

构建是将源代码和资源编译、打包成应用的过程。Gradle 是组织这项工作的构建工具，按模块依赖和任务依赖组织构建。Android 构建变体通常由构建类型和产品风味组合而成，例如同一个风味下的 debug 与 release 可以有不同的配置、签名和优化设置。

## 构建和安装

先解压 notes-android，进入能同时看到 settings.gradle.kts 和 app 的目录。在工程准备课配置好的终端运行 `gradle :app:testDebugUnitTest :app:assembleDebug`。打开 app/build/reports/tests/testDebugUnitTest/index.html 确认 18 项本地测试。再到 app/build/outputs/apk/debug 找 app-debug.apk。前一项能说明逻辑测试结果，后一项能拿去安装。先把这两样找到，再继续。

这个练习包只带源码，用已安装的 Gradle 8.13。在根目录执行 `gradle wrapper --gradle-version 8.13` 才会生成随工程启动 Gradle 的脚本。已有脚本时，macOS 或 Linux 用下表的 `./gradlew`，Windows 用 `gradlew.bat`。想继续使用原来的 Gradle 也可以把表中开头的 `./gradlew` 换成 `gradle`。安装和设备测试只连专用空白模拟器。

| 命令 | 用途 |
| --- | --- |
| `./gradlew :app:tasks` | 查看模块可用任务 |
| `./gradlew :app:assembleDebug` | 构建调试 APK |
| `./gradlew :app:installDebug` | 安装到已连接的设备 |
| `./gradlew :app:testDebugUnitTest` | 运行本地 JVM 单元测试 |
| `./gradlew :app:connectedDebugAndroidTest` | 在连接的设备或模拟器上运行仪器测试 |

构建会合并清单和资源，编译源码，生成 Android 运行时使用的 DEX。D8 负责字节码到 DEX 的转换，启用 R8 后还涉及代码压缩、优化和混淆。安装包需要签名。

## 调试包能生成，为什么覆盖安装失败

假设模拟器已装过同名练习包，换了构建环境后出现 `INSTALL_FAILED_UPDATE_INCOMPATIBLE`，后面写着 signatures do not match。先停在安装环节。应用还没启动，改页面代码或数据库升级语句都太早。

1. 在 app/build.gradle.kts 查应用标识和版本，再运行 `gradle :app:signingReport`。在本机看 debug 对应的签名证书指纹，和上次构建的记录比较。调试用的用户目录改变时，工具可能创建另一份调试密钥。
2. 保留旧应用和记录。若原有调试环境可用，回到它重新构建并覆盖安装，读取原来保存的练习文字。若旧签名不可用，另建空白模拟器做全新安装。不能从新装成功推出旧数据升级也成功。
3. 不把调试密钥、密码或个人路径发给别人。真实发布还要查分发渠道的签名与更新规则。

本次用 API 36 做了这个对照。第二个调试签名被拒绝，沿用原调试签名覆盖安装成功。前后核对的是同一条虚构记录，编号 7、内容 A、写入计数 3。你的计数应与自己安装前的值比较。第一次学习到这里就可以先做页面实验，下面有关发布优化与历史实现的部分可回来看。

[应用签名与签名报告](https://developer.android.com/studio/publish/app-signing) · [构建工具的用户目录](https://developer.android.com/tools/variables)

## 选择验证环境

纯函数和状态转换可在本地 JVM 测试。依赖系统组件、权限或实际布局时用设备环境验证。只有发布包出错时，逐项对照变体依赖、资源、签名和优化设置，特别检查反射访问的类是否仍被保留。

## 从依赖追到安装包

打开 notes-android 的 app/build.gradle.kts。implementation 主要将依赖留在当前模块的实现边界。库的公开接口若暴露另一个库的类型，才考虑 api 等方式把编译依赖交给使用方。testImplementation 只给本地测试使用。用 `gradle :app:dependencies --configuration debugRuntimeClasspath` 看调试运行时最终选择的版本，再用 dependencyInsight 定位引入路径。

从提交到交付可按编译、单测、静态检查、打包、设备冒烟、分批验证和回退准备分开留证。APK 是可安装包，AAB 可以按配置生成适合设备的一组 APK。遇到安装后资源缺失，先检查变体、语言密度、动态模块和实际安装的拆分包，别只在工程里找文件名。

## 小包、快启动与旧实现

图片变小可以减下载体积，但启动仍可能卡在主线程读盘或依赖初始化。用相同设备和构建比较安装大小、第一次绘制和首次可操作时间。R8 可能删除或重命名静态分析看不到的反射入口，按映射还原栈、重现问题，再只保留必要成员并用发布变体复测。

早期 Android 的 Dalvik 和后来的 ART 都涉及 DEX。ART 的解释、即时编译、预编译及配置文件优化会随系统版本变化，别用“安装时全部编译”概括所有设备。遇到历史的动态加载方案，先用版本和加载来源确认类型身份。同名类若由不同定义类加载器定义，转换仍可能失败。

[Android App Bundle](https://developer.android.com/guide/app-bundle) · [ART 的执行方式](https://source.android.com/docs/core/runtime) · [R8 保留规则](https://developer.android.com/topic/performance/app-optimization/keep-rules-overview)

## 虚拟寄存器在哪里

DEX 指令以寄存器为基本操作位置。纸面示意“v0 放 2，v1 放 3，把两者的和写到 v2”，结果 v2 为 5。这里的 v0 等是每次方法执行所用的虚拟位置，不能直接当成某个 CPU 的物理寄存器。可以和把两个数逐个压栈、再弹出相加的指令组织方式对照。

区分程序的表示和系统如何执行它。换成 ART 仍可以处理 DEX。运行时代码编译策略和设备上的性能取决于平台版本、使用情况和配置，不能只凭字节码格式预测启动时间。

[DEX 字节码格式](https://source.android.com/docs/core/runtime/dalvik-bytecode)

## 编译能找到，运行还能找到吗

给一个库模块提供接口类型时，api 会把依赖暴露给使用方的编译路径。implementation 用于内部实现，外部调用者不应直接依赖其内部类型。compileOnly 只提供编译期可见性，实际运行环境必须另行提供所需类型。若调用栈提示运行时找不到类，比较编译路径和实际打包内容，再查缩减与变体。

缩减去掉不可达代码，优化改写执行方式，混淆可重命名符号，资源压缩还要分析资源引用。不能为了修复一个反射入口就长期保留全部类。先用发布版本重现，再按最小反射范围补规则，用映射和实际包验证。

## 旧构建词汇怎样落到一份交付记录

把提交号和目标变体写在第一行。Jenkins 等持续集成工具按约定检出这次代码，调用同一组构建与测试任务。它负责组织步骤，实际生成 DEX、打包的仍是构建工具链。用单测报告、设备复测结果、包的版本和构建对应的映射文件逐项对齐。调试包不包含发布配置的全部行为。

| 旧笔记里的线索 | 怎样复核 |
| --- | --- |
| ProGuard、保留规则 | 看该变体实际采用的工具。R8 也能读取很多这种格式的规则。规则文件名不能证明使用了哪个优化器 |
| 64K | 看单个 DEX 的方法引用数，包含依赖等引入的引用。超过 65,536 项要考虑缩减和多 DEX，并核对最低平台。不能直接算源码行数 |
| 动态模块、升级、旧热更新 | 区分随版本交付的功能模块、正常签名更新、依赖特定历史运行时的方案。前两者也必须核对来源、版本与兼容性 |
| MVC 或 MVVM | 这是界面、业务状态与事件的职责分配。换构建工具不会自动改变这些职责 |

实操时可从本地执行 `gradle :app:assembleDebug` 开始，记录生成的是 APK、变体是 debug、版本号来自哪一行。再把旧库升级测试的默认值改错。即使 APK 能生成，升级流程仍会失败。发布前需复测目标变体、准备停止分发和修复方案，还要检查数据结构能否与兼容版本一起使用。

[多 DEX 的方法引用限制](https://developer.android.com/build/multidex) · [优化发布版本](https://developer.android.com/topic/performance/app-optimization/enable-app-optimization)

## 遇到旧项目的三种更新方案

假设维护笔记里出现“修好后直接下发”。先问当年的项目想改变什么、面向哪个运行时、今天还能否据此判断兼容。以下只用于读懂历史资料。

| 旧名称 | 当年资料关注的层次 | 当前审查时怎样判断 |
| --- | --- | --- |
| Dexposed | 运行时的面向切面编程，在方法执行的特定位置加入行为 | 作者仓库已归档。不能当成现代平台保证的通用能力 |
| AndFix | 运行时的方法替换 | 项目说明写的是 Android 2.3 至 7.0 的支持范围。不能据此断言 API 36 也兼容 |
| Nuwa | 与旧版本构建结果关联的 Java 补丁方案 | 关注基线、构建工具、混淆和多 DEX 配置。旧示例成功无法证明当前发布条件满足 |

三者并不共享一个足以解释全部行为的“先读某个文件”规则。还要把“某个类何时由谁定义”和“已安装应用如何经过验证更新”分开。仅凭文件名，不能保证已经创建的对象、旧数据和所有运行时都切换到新行为。

回到练习。版本 1 已保存 A，版本 2 增加写入次数。即使 APK 顺利构建，数据库升级也可能漏掉默认值。先在原代码修复，按提交号构建、测试旧库和新库，核对应用标识、版本和签名关系，再通过受支持的分发机制更新。若要按需提供独立功能，可了解官方功能交付。不要用来源不明的运行时代码处理这次升级。

[Dexposed 项目状态](https://github.com/alibaba/dexposed) · [AndFix 当年的兼容声明](https://github.com/alibaba/AndFix) · [Nuwa 历史资料](https://github.com/jasonross/Nuwa) · [应用签名](https://developer.android.com/studio/publish/app-signing) · [动态加载风险](https://developer.android.com/privacy-and-security/risks/dynamic-code-loading) · [功能交付](https://developer.android.com/guide/playcore/feature-delivery)

## 延伸核对

- [构建配置](https://developer.android.com/build)
- [构建依赖配置](https://developer.android.com/build/dependencies)
- [D8](https://developer.android.com/tools/d8)
- [R8 优化](https://developer.android.com/topic/performance/app-optimization/enable-app-optimization)
- [Android 测试基础](https://developer.android.com/training/testing/fundamentals)
