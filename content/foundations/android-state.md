# 页面状态保存与恢复

## 基本原理

页面状态是决定当前界面显示内容的数据，例如选中项和输入框内容。屏幕旋转等配置变化可能让系统重建 Activity。旧实例的普通字段随之失去作用。保存状态时，先区分只供当前页面使用的临时值、重建页面需要的少量信息和必须长期保留的内容。

## 选择保存位置

| 需要保存的内容 | 常用方式 | 边界 |
| --- | --- | --- |
| 当前页面正在使用的列表 | `ViewModel` | 同一作用域内可跨配置重建，不能独自应对进程死亡 |
| 当前记录 ID、查询词、光标 | `SavedStateHandle` 或保存实例状态 | 系统保存并恢复对应状态时可取回，容量有限 |
| 草稿、用户编辑结果 | 数据库或文件 | 写入成功后可以跨进程重新读取 |

## 保存和恢复

使用 AndroidX 提供的 ViewModel 和 SavedStateHandle，在支持保存状态的作用域内获取实例。

```kotlin
class EditorModel(private val saved: SavedStateHandle) : ViewModel() {
    fun select(id: Long, cursor: Int) {
        saved["noteId"] = id
        saved["cursor"] = cursor
    }
    fun selected(): Long? = saved["noteId"]
    fun cursorFor(text: String): Int =
        (saved.get<Int>("cursor") ?: 0).coerceIn(0, text.length)
}
```

`select` 写入两个值。重建后先用 `selected()` 获取编号，再从存储读取最新正文。若原光标为 12、新文本长度为 8，`coerceIn` 会把位置限制到 8。无法恢复的记录要明确提示。图片和长正文适合保存标识后重新加载。

## 把三种保存位置放到一次转屏里

1. 启动 notes-android，输入 A 并收藏。点“模拟新旧请求”，三秒内旋转一次。观察 Logcat 里 NotesLab 的旧页面 ON_PAUSE、ON_STOP、ON_DESTROY 与新页面的 ON_CREATE、ON_START、ON_RESUME。实际顺序与是否重建还取决于配置和设备。
2. 等四秒，A 和收藏仍在，结果为“新结果 · 忽略 1 次”。转屏更换了页面实例，原作用域的 NotesModel 仍可接收返回。它用请求编号挡住迟到的旧值。
3. 保存 A 到本机，再把输入改成 AC，不保存，点读取。屏幕上同时有草稿 AC 和本机记录 A。读取不会偷偷覆盖正在编辑的内容。

只看屏幕转过去了，还不能断定页面重建过。以 API 36 手机上一次同时改变方向与可用尺寸的旋转为例，先查清单里对应的 `<activity>`，再核对日志。

- 默认由系统重建时，新实例可以重新选择横屏布局。比较旧实例的销毁与新实例的创建。
- 若用 `android:configChanges` 接管本次涉及的全部变化，例如 `orientation`、`screenSize` 和 `screenLayout`，原实例可以收到 `onConfigurationChanged()`。只写方向可能漏掉尺寸变化。传统视图要检查旧布局、图片和尺寸是否需要重载。Compose 里读取了配置的地方可以重组，嵌入的旧视图还要单独检查。
- 画一条分界线，左边是“页面还在，资源要换”，右边是“进程已换，数据要取回”。接管配置变化解决不了右边的问题。实例状态由系统在合适时机保存，不保证每次编辑都立即落盘。

不同版本对不同配置项的默认处理有差别。例如 API 37 起部分键盘变化默认走回调，不能从一次旋转推出所有配置变化的行为。[配置变化与回调](https://developer.android.com/guide/topics/resources/runtime-changes) · [清单配置项](https://developer.android.com/guide/topics/manifest/activity-element#config)

## 同一个任务和一张新页面

仅在独立练习模拟器上，让应用退到后台。记下 Logcat 中的进程号，等页面停止，在只连接这一台模拟器的环境按 `adb shell am kill learn.notes.practice` 结束可回收的练习进程。从最近任务选回原卡片，确认进程号真的变化，避免把普通切换当作重建。不要用强制停止、划走任务或“不要保留活动”代替这一步。

这套工程在 API 36 模拟器实测中，回到原任务后，SavedStateHandle 中的短文和 rememberSaveable 中的收藏仍在。仅在 ViewModel 里的请求结果变回“还没请求”。点读取仍能看到数据库里的 A。若另建一张新页面，输入框可以是空的，按返回才看到下面的草稿。先查任务和实例，再判断数据是否真的丢失。

[状态保存的适用范围](https://developer.android.com/topic/libraries/architecture/saving-states) · [adb 的应用管理命令](https://developer.android.com/tools/adb)

## 什么时候能拿到旧状态

用 Bundle 保存少量可重建信息时，系统需要保存状态的过程中会调用 onSaveInstanceState。适用 API 28 及以上目标行为时，它发生在 onStop 后，较早目标行为在停止前，和 onPause 的顺序没有固定保证。显式结束页面时不能依赖这次保存。不要在该回调里才做重要数据的唯一写入。

有状态可恢复时，onCreate 的参数可读取它，onRestoreInstanceState 也可以在 onStart 之后处理。给视图稳定 ID，决定谁负责恢复，避免刚取回旧值就被默认值覆盖。SavedStateHandle 随系统保存对应状态，不能把已经停到后台后更晚的每次修改都视为已保存。

[Activity 保存和恢复](https://developer.android.com/reference/android/app/Activity#onSaveInstanceState(android.os.Bundle))

## 延伸核对

- [保存界面状态](https://developer.android.com/topic/libraries/architecture/saving-states)
- [ViewModel 保存状态模块](https://developer.android.com/topic/libraries/architecture/viewmodel/viewmodel-savedstate)
- [ViewModel 的作用域](https://developer.android.com/topic/libraries/architecture/viewmodel)
- [事务大小限制](https://developer.android.com/reference/android/os/TransactionTooLargeException)
