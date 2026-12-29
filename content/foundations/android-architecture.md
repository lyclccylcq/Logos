# 应用分层与 ViewModel

## 基本原理

单向数据流让状态传给界面，让用户事件回到状态持有者。Repository 统一访问本地和远端数据，复杂或复用的业务规则可以提取成用例。ViewModel 把数据整理成界面可以直接显示的状态。

## 创建界面状态

通过构造参数传入仓库，测试时可以替换数据来源。把合并规则写成只依赖输入的函数，便于检查输出。这里以记录 ID 和已收藏的 ID 集合为输入。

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

输出 `[false, false]` 和 `[true, false]`。是否收藏取决于记录 ID，即使条目位置改变也能对应正确的状态。

## 合并和观察数据流

用 `combine` 合并两条 Flow 时，先等两边各产生一个值，随后任一边更新都可用双方最新值重新计算。空集合是已加载的有效结果，要和仍在等待区分开。

ViewModel 可以通过 `StateFlow` 暴露加载中、成功和失败状态。界面订阅状态，把用户操作交给 ViewModel，再由仓库更新数据，避免多处各自维护一份结果。

## 延伸核对

- [应用架构指南](https://developer.android.com/topic/architecture)
- [界面状态的产生](https://developer.android.com/topic/architecture/ui-layer/state-production)
- [离线优先架构](https://developer.android.com/topic/architecture/data-layer/offline-first)
- [测试 Kotlin Flow](https://developer.android.com/kotlin/flow/test)
