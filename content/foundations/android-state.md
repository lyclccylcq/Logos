# 同一条草稿，旋转后还在，重开为什么丢了？

编辑第 7 条笔记时，屏幕上有几种性质不同的信息。当前光标在第 12 个字符，正文是用户刚输入的两段话，页面底部还有一组按正文算出来的关联结果。若把它们全部叫作“页面数据”，就很难说清要保存什么。

## 先确定需要活多久

- **光标与展开状态**体积小、只在返回同一次编辑时有意义，可以放进系统支持的界面状态保存机制。
- **标题与正文草稿**是用户的劳动成果。产品若承诺关闭应用仍保留，就要及时写进可靠存储，并告诉用户最后哪次写入成功。
- **关联结果**可以从草稿重新计算。保存必要的查询条件，恢复时再计算，往往比保存整个结果列表更合适。

屏幕旋转会改变配置，默认情况下系统可能销毁旧 Activity 并创建新实例。ViewModel 是与某个拥有者的作用域绑定的状态持有者。在常见的配置变更重建中，它的存储可以交给新的页面继续使用。这解释了为何输入框对应的数据仍在内存中。若整个进程消失，里面的 ViewModel 也一起消失。

## 一个轻量的恢复入口

下面是 AndroidX ViewModel 的片段，假设由支持已保存状态的工厂提供 `SavedStateHandle`。保存编号和光标位置。正文另由草稿仓库维护。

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

这个句柄最终依赖系统的状态保存时机。向句柄写一个值，不等于已经同步写入磁盘。宿主停止后才发生的修改，需要宿主再次开始并停止，才有机会进入下一次保存。用户主动结束任务、清除数据或设备重启时，不该依赖它找回草稿。

## 顺着三条路径演算

1. 旋转。原 Activity 的普通字段失去作用。同一作用域保留的 ViewModel 仍可返回编号 7。新的界面重新订阅它。
2. 切到后台，系统已保存状态，随后回收进程。从最近任务恢复时会创建新 ViewModel。若任务及其保存状态仍可用，就取出编号 7，重新从本地查找草稿。
3. 用户主动退回列表，结束编辑页。下一次从列表点开 7，应按持久数据进入，不能假定上一个 ViewModel 或句柄还能取到。

## 自检与推演

**恢复出光标 12，但最新草稿只有 8 个字符，应该如何定位？** 示例会取 8，避免越界。若内容已被另一端删除，则应展示缺失或冲突提示。不要凭一个编号创建空记录并覆盖同步结果。

**把大图片放入 Bundle 能解决回收问题吗？** 系统传送状态的空间有限，还要和其他状态共享。保存可重新打开的标识并检查访问权限更可靠。

## 延伸核对

- [保存界面状态](https://developer.android.com/topic/libraries/architecture/saving-states)
- [ViewModel 保存状态模块](https://developer.android.com/topic/libraries/architecture/viewmodel/viewmodel-savedstate)
- [ViewModel 的作用域](https://developer.android.com/topic/libraries/architecture/viewmodel)
- [事务大小限制](https://developer.android.com/reference/android/os/TransactionTooLargeException)
