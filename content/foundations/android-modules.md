# 读懂模块依赖，亲手制造一次编译失败

## 基本原理

用户点“详情”，列表只需要知道该打开哪条记录。把“记录编号”放在一个小模块里，列表就不必为了传一个 7 认识整张详情页。每条依赖都要回答谁需要谁，以及需要看到哪些类型。

## 先把箭头译成人话

把 `列表 → 详情入口` 读成“列表编译时需要知道入口的约定”。模块图里的箭头描述依赖方向。它没有说“用户只能前进”或“数据只能从左向右流”。读英文架构说明时先圈出这四类词。

| 原词 | 在笔记应用里做什么 | 一个容易放错的东西 |
| --- | --- | --- |
| app | 组装入口和各个页面 | 不必在入口里写每条查询 |
| feature | 实现具体功能，如列表或详情 | 某页的颜色不用变成全局业务规则 |
| core | 放共享约定、数据访问等 | 只有一页用的弹窗一般留在功能里 |
| testing 或其他辅助模块 | 提供测试替身或构建工具 | 测试数据不用随正式界面发布 |

一个功能可以把约定放进名为 api 的模块，把界面实现放进 impl。列表引用详情的约定，上层组装真实详情实现。若两个实现互相依赖，先问是否只要一个双方都认识的小约定。小应用可以保留一个模块，先用包和函数分清职责。

## 一次可重复的编译失败

下载 notes-android。解压后留在根目录，使用 JDK 17 或 21 和 Gradle 8.13。`-p edges` 让 Gradle 只看包里的独立练习。这个工程用三个很短的 Java 文件展示基本规则，无需启动模拟器。

1. 打开 edges/settings.gradle.kts。screen 调用 catalog，catalog 使用 key。Screen.java 里 `Catalog.start().id()` 是先拿到编号对象，再取出整数。运行 `gradle -p edges :screen:run`，输出 7。
2. 看 edges/catalog/build.gradle.kts。默认通过 `api(project(":key"))` 让使用者也能看到 key 里的类型。加上实验开关，运行 `gradle -p edges -PhideKey :screen:run`，脚本改用 implementation。预期 screen 编译失败，找不到 NoteKey。
3. 为什么报错在 screen？Catalog.start 的公开返回类型就是 NoteKey。调用方得先知道这个类型有哪些方法，才能验证 id 的调用。调用方连类型都找不到，程序还没运行。
4. 分两次执行下面的命令。第一份清单只有 catalog，第二份在它下面还有 key。程序运行时会用到的东西，编译这个调用点时未必能直接看到。去掉开关重跑第一步，又会打印 7。

```text
gradle -p edges -PhideKey :screen:dependencies --configuration compileClasspath
gradle -p edges -PhideKey :screen:dependencies --configuration runtimeClasspath
```

这里的 api 是 Gradle 配置。名字相同不代表一个模块叫 api 就会替你选择这个配置。若 screen 自己明确依赖 key，结果也会变化。

## 什么时候值得继续拆

同一段格式化只在一屏使用，先改函数。若两屏都要依赖稳定、可单测的编号约定，再考虑提取。对同一构建变体先构建一次，分别修改内部文案和对外类型，记录哪些任务实际执行、哪些复用结果。新模块也需要配置和维护，文件夹变多本身没有证明编译变快。

## 延伸核对

[Android 模块化模式](https://developer.android.com/topic/modularization/patterns) · [Gradle 库的依赖可见性](https://docs.gradle.org/current/userguide/java_library_plugin.html) · [示例项目的模块图](https://github.com/android/nowinandroid/blob/main/docs/ModularizationLearningJourney.md)
