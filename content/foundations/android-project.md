# 从空目录到第一屏笔记

## 基本原理

一个可运行的 Android 工程由源码、资源、清单和构建设置组成。先在电脑上编译出安装包，再安装到模拟器，由系统创建入口页面。第一次先验证一条最短操作，暂时不要求读懂全部文件。

## 准备同一套工具

1. 第一次先[安装 Android Studio](https://developer.android.com/studio/install)。下载本课的 notes-android 并解压。根目录应有 `settings.gradle.kts`、`build.gradle.kts` 和 app 文件夹。在 Android Studio 的 SDK Manager 安装 Android SDK Platform 36、Build Tools 35.0.0 和 Platform Tools。记下 SDK Location。
2. 在终端跟做下方命令时，先准备 [JDK 17 或 21](https://adoptium.net/installation/)，从 [Gradle 发行页](https://gradle.org/releases/)下载 8.13 binary-only，解压后把 bin 加入 PATH。新开终端，`java -version`、`gradle -v` 要能显示相应版本。将 ANDROID_HOME 指向刚才的 SDK 目录。也可以按随包 README 设置本地路径。
3. 在根目录运行 `gradle :app:testDebugUnitTest :app:assembleDebug`。首次需要联网，依赖较多。应看到 BUILD SUCCESSFUL。找不到 SDK 就回到第 2 步。若提示找不到 app 任务，先检查所在目录。
4. 下载包只含可审读的文本。执行 `gradle wrapper --gradle-version 8.13` 生成该项目的启动脚本，后面才能用 `./gradlew`，Windows 用 `gradlew.bat`。不生成时沿用 gradle 命令。

## 找不到工具时先分开查

能打开开发工具，终端仍可能找不到 gradle。展开或打开压缩包里的 README.md，找到“只改本次终端”。先确认 java 能启动，再查 gradle，最后核对 SDK 地址。三个位置不同。只需要本地测试和生成安装包时，还不用启动模拟器。

## 在模拟器打开

用支持 Android Gradle Plugin 8.11 的 Android Studio 打开工程根目录。在 Device Manager 新建并启动一台 API 36 模拟器。选择 app 和这台模拟器，点 Run。看到“笔记 7”后输入 A，点收藏。按钮要变为“取消收藏”，标题也会变化。先用虚构文字，程序只使用练习设备的本地数据。

只用命令行时，确保只连接练习模拟器。执行 `gradle :app:installDebug`，在模拟器应用列表点击“笔记练习”。APK 位于 app/build/outputs/apk/debug。找不到设备先查 Platform Tools 和模拟器启动状态。没有模拟器时，先做下方纯函数测试，保留设备验证待办。

## 循着四个文件找入口

在 app/src/main 中打开 AndroidManifest.xml，找到 NotesActivity。再进 java/learn/notes，打开 NotesActivity.kt 看 setContent，顺着 Editor 到 Editor.kt 找“收藏”。先读 ResultState.kt 的 receive 判断，把两次不同编号的返回顺序写在纸上。它的三项测试在 app/src/test，能在普通 JVM 上运行。不要把包含 Android 依赖的页面代码直接粘进 Kotlin Playground。

## 延伸核对

[Gradle 安装](https://docs.gradle.org/current/userguide/installation.html) · [SDK 环境变量](https://developer.android.com/tools/variables) · [SDK Manager](https://developer.android.com/studio/intro/update#sdk-manager) · [创建模拟器](https://developer.android.com/studio/run/managing-avds) · [Android Gradle Plugin 8.11](https://developer.android.com/build/releases/agp-8-11-0-release-notes) · [Gradle Wrapper](https://docs.gradle.org/current/userguide/gradle_wrapper.html)
