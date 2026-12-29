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

## 延伸核对

- [保存界面状态](https://developer.android.com/topic/libraries/architecture/saving-states)
- [ViewModel 保存状态模块](https://developer.android.com/topic/libraries/architecture/viewmodel/viewmodel-savedstate)
- [ViewModel 的作用域](https://developer.android.com/topic/libraries/architecture/viewmodel)
- [事务大小限制](https://developer.android.com/reference/android/os/TransactionTooLargeException)
