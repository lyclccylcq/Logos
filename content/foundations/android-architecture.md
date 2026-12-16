# 一页新闻怎样由两条数据流组成？

想象一个订阅页。数据源 A 给出最新新闻的编号和标题，数据源 B 给出用户已收藏的编号。设计要求是新闻列表里显示收藏图标，在详情页取消收藏后列表也要跟着变化。

## 给每一层一个可回答的问题

数据层回答“目前知道哪些新闻和收藏”。仓库负责协调本地读写、远端同步和错误。它可以把数据库行转换成供其他层使用的对象，避免界面依赖表字段名称。

如果多个页面都需要“给新闻加上当前用户的标记”，可以在领域层提取用例，把这条规则集中实现。若只是一个屏幕的一行简单映射，可以先留在 ViewModel，等有明确的复用或复杂度再提取。

界面层回答“用户此刻应该看见什么”。ViewModel 观察业务输入，生成加载中、可展示或失败等状态。界面按状态绘制，点击事件再交还给上层处理。这样可以用同一份状态重建页面，不需要逐个命令控件补做历史动作。

## 用具体值理解 combine

Kotlin Flow 的 combine 会等各路至少各发出一次，然后使用每路最近的值计算结果。假定每行发射都在上一行处理完之后发生，输入都是不可变快照。

| 时刻 | 新闻流 | 收藏流 | 可得结果 |
| --- | --- | --- | --- |
| t0 | 还未发射 | 还未发射 | 加载中 |
| t1 | [7, 9] | 还未发射 | 仍在等待 |
| t2 | 未变化 | 空集合 | 7 和 9 均未收藏 |
| t3 | 未变化 | {9} | 第 9 条点亮 |
| t4 | [9, 12] | 未变化 | 第 9 条点亮，12 未收藏 |

空集合是一个真实输入。若向收藏流人为塞进空集合，只为了让页面早点显示，就可能把“还没读到账号资料”误显示为“从未收藏”。应该由产品确定是否允许先展示标记未知的新闻。

## 把规则单独跑一遍

这个 Kotlin/JVM 程序不需要设备。它模拟两路数据都已就绪后的纯计算，方便测试规则。它没有模拟 Flow 的并发调度。

```kotlin
data class Row(val id: Int, val saved: Boolean)

fun rows(ids: List<Int>, saved: Set<Int>) =
    ids.map { Row(it, it in saved) }

fun main() {
    val before = rows(listOf(7, 9), emptySet())
    val after = rows(listOf(9, 12), setOf(9))
    println(before.map { it.saved })
    println(after.map { it.saved })
}
```

输出依次为 `[false, false]` 和 `[true, false]`。把读取输入的仓库作为参数提供给状态持有者，测试就可以替换成按指定顺序发射的假仓库。这是一种依赖注入。

## 自检与推演

若 t2 后新闻同步失败，是否应该把列表清空？要看是否已有可展示的本地数据。可以继续显示旧内容，另加刷新失败和重试入口。首次加载失败且没有任何结果则是另一种界面状态。画出这两条路径，才能判断一个布尔值 loading 是否足够。

## 延伸核对

- [应用架构指南](https://developer.android.com/topic/architecture)
- [界面状态的产生](https://developer.android.com/topic/architecture/ui-layer/state-production)
- [离线优先架构](https://developer.android.com/topic/architecture/data-layer/offline-first)
- [测试 Kotlin Flow](https://developer.android.com/kotlin/flow/test)
