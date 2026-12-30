# Android 工程 · 情景问答

## 1. 循环里拿到笔记编号 7，为什么不能直接用它读取列表的下一项？

对列表直接用 for 遍历，循环变量拿到的是元素。笔记编号只是业务数据，和它排在第几位没有固定关系。

### 两本笔记的最小程序

把下面的完整程序放到 Kotlin 的 JVM 运行环境中。第一行输出 7，第二行输出 9。列表只包含两个位置，分别为 0 和 1，所以把 7 当下标会越界。

```kotlin
fun main() {
    val ids = listOf(7, 9)
    for (id in ids) println(id)
}
```

### 追问

如果列表变成 9、7，编号 7 还在，但位置从 0 变成 1。要对某篇笔记做操作，先确定使用的是业务编号还是当前显示位置。程序无需创建 Android 页面。

[Kotlin 基本语法](https://kotlinlang.org/docs/basic-syntax.html)

## 2. 安装以后点开应用，怎样从图标一直找到页面上的收藏按钮？

先确认正在运行哪一份安装包，再从清单查入口。启动图标决定用户如何进入，构建成功只说明指定任务已经完成。

### 顺着笔记工程走一遍

打开 notes-android 的 app/src/main/AndroidManifest.xml，找到启动用的 NotesActivity。在 java/learn/notes 下找到同名 Kotlin 文件，沿 setContent 看页面调用。接着到 Editor.kt 找收藏按钮、传入的状态和点击后的动作。最后在练习模拟器上点一次，确认按钮和对应文字一起变化。

### 追问

若只有本地测试通过，应再区分是否生成 APK、是否装到预期模拟器、能否打开页面。若点开就退出，先看本次启动的错误日志，别把安装与运行失败混在一起。

[SDK Manager](https://developer.android.com/studio/intro/update#sdk-manager) · [创建模拟器](https://developer.android.com/studio/run/managing-avds) · [Android Gradle Plugin 8.11](https://developer.android.com/build/releases/agp-8-11-0-release-notes)

## 3. 运行依赖里有一个类型，为什么调用代码还会编译失败？

编译器要验证调用者能不能使用方法的参数与返回类型。运行时能加载一个库，不表示它一定在调用方的编译类路径上。

### 把失败位置和依赖声明连起来

在 notes-android 的 edges 练习里，screen 调用 catalog 的 start，再读取返回对象的 id。返回类型 NoteKey 在 key 模块中。默认 catalog 以 api 导出这个依赖，运行结果为 7。加上练习开关 -PhideKey，依赖改成 implementation，此时 screen 编译就会失败。

### 追问

分别查 screen 的 compileClasspath 和 runtimeClasspath。若该类型确实属于公共约定，应清楚导出或声明调用方依赖。若它只是内部细节，可以调整公开签名。不要把所有依赖一概改成 api。

[Android 模块化模式](https://developer.android.com/topic/modularization/patterns) · [Gradle 库的依赖可见性](https://docs.gradle.org/current/userguide/java_library_plugin.html)
