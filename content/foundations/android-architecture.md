# 应用分层与 ViewModel

## 基本原理

单向数据流让状态传给界面，让用户事件回到状态持有者。Repository 统一访问本地和远端数据，复杂或复用的业务规则可以提取成用例。ViewModel 把数据整理成界面可以直接显示的状态。

第一遍把笔记编号写在两张纸条上，给收藏的编号画星。交换纸条后，星还跟原来的编号吗？看完「合并和观察数据流」，能分清「还没收到收藏数据」和「已经收到，收藏为空」就先停。第二遍跟着一次点击走到 FeedTest。旧工具留到遇到对应面试题时再查。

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

## 把一次点击画成往返

读作“按钮点击 → ViewModel 接收意图 → 仓库执行操作 → 结果状态 → 界面重新显示”。反过来看，界面不应自己另存一份和状态源竞争的真相。示例的星标是局部状态提升，数据库读写才交给 NotesModel。扩成多页面时可再抽出仓库接口，按构造参数提供真实实现或测试替身。

界面依赖接口，存储和网络模块实现接口，由上层完成组装。单页面状态随页面作用域保存，跨页面的共享数据要有明确所有者，退出账号时清理对应缓存和操作。应用级对象不应长期持有页面。用真实变化验证设计选择，例如换本地仓库为固定返回的测试仓库，页面不改也能重现错误。

## 订阅、刷新和一次性提示

订阅只负责接收数据，主动刷新还会发出一次加载请求。用“加载中、已有内容、空结果、失败”描述不同状态，再单独表示正在刷新已有内容。别让一个 false 同时代表三种原因。事件总线跨很多模块时难追来源，响应式订阅也要管理取消、错误和背压。

保存成功属于业务事实，可在状态里带操作编号。若需要提示一次，显示后记录已处理编号，防止重建时反复弹出。若提示允许错过，可选不重放的事件方式。先说清离开页面时事件要保留还是丢弃。

## 线程模式和取消由谁决定

维护旧 EventBus 代码时，先看发布线程和订阅者的 ThreadMode。POSTING 直接在发布线程执行。MAIN 把界面工作交给主线程，在主线程发布时可以直接执行。MAIN_ORDERED 总是安排入队。BACKGROUND 在非主线程发布时可能直接执行，ASYNC 则交给异步工作线程。耗时回调不能挤占主线程。

响应式数据流也要分别追生产、切换和观察的线程。将取消绑定到使用者，检查重复订阅和异常终止。把“打开页面”与“重新获取数据”写成两个独立事件，记录两次打开究竟创建了几个订阅和几次请求。

[EventBus 投递线程](https://greenrobot.org/eventbus/documentation/delivery-threads-threadmode/)

## 用三项可失败的测试解释模式

在 notes-android 根目录运行 `gradle :app:testDebugUnitTest --tests "*ChangesTest"`。Changes.kt 只模拟三个对象间的调用。先画变化，再给它起名。

- 原来每个调用点把标题直接交给 send。现在先 validate，空白就返回，合法才由 mark 附上版本 v2，随后交给同一个 send。沿链条决定是否向后传，接近责任链。把顺序画出来，测试中三次发起只有两次进入接收列表。
- 笔记有编号和封面，行控件却需要文字、图片和点击动作。用 bind 把前者转成后者，承担适配职责。将显示 7 的行换成没有封面的 9。试把赋图片改成“非空才赋”，测试会发现旧图残留，点击还必须打开 9。
- 把收藏状态集中在 Star。通过 observe 注册后先收到当前值，stop 取消后旧观察者不应再收到变化。新观察者仍要拿到最新值。移除取消逻辑后对照两份记录，这是观察者关系。

三个练习各自隔离了一种变化。只用一次、不会再变的调用，增加中间层可能更难查错。这里没有实际 HTTP、RecyclerView 或自动生命周期管理。解释项目时要说清自己跑了什么、哪一处由真实框架负责。普通继承也不能证明使用了抽象工厂，后者要有创建一族相关对象的统一接口。

## 从英文案例追一次收藏

把英文里的 repository 读成“负责协调数据来源的仓库”，data source 是“具体从哪里读写”，use case 是“能复用的一条业务规则”，UI state 是“这一刻页面能直接画出的内容”。暂时不需要记住每个类名。

1. 同步工作拿到远端数据，写进本地。另一路订阅早就可以开始，它先看到本地旧内容，写入完成后再看到新内容。网络成功、本地写入成功、界面显示是三个观察点。
2. 页面还要画收藏标记。文章列表给出 7 和 9，收藏集合给出 7，合成后应为“7 已收藏、9 未收藏”。用户取消收藏后，事件向下交给负责写入的对象，变化再随数据回到页面。只有一屏需要的文字放在页面状态转换中，多处复用的筛选规则才考虑单独抽成用例。
3. 在 notes-android 根目录执行 `gradle :app:testDebugUnitTest --tests "*FeedTest"`。到 app/src/test/java/learn/notes 看 FeedTest.kt 和 FlowExamples.kt。三项测试分别改变“有没有收到过值”“哪个值最新”“顺序是否改变”。用 runCurrent 在每个指定点处理已排队的工作。
4. 一边先送空列表，另一边没有发过值，此时还没有合成结果。另一边发出空集合后，结果才是一个有效的空列表。两条同名记录换位，收藏仍跟着编号。把 `it.id in savedIds` 改成 `savedIds.isNotEmpty()`，测试会发现两条都被点亮。试完恢复。

这里用真实 Flow 验证合并，用手动发值代替仓库。没有下载新闻，也没有运行后台同步。区分“能证明合并规则”和“还要验证断网、写库失败、重新订阅”是回答这道架构题的一部分。

[示例应用的架构路径](https://github.com/android/nowinandroid/blob/main/docs/ArchitectureLearningJourney.md) · [合并最新值](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/combine.html)

## 旧题本里只留名字的四个工具

假设从笔记列表进入详情，再返回十次。图片显示越来越慢，内存也涨了。先把几个现象拆开，工具名才能对上你想找的证据。

| 想验证什么 | 旧项目会遇到的名字 | 要带回哪份证据 |
| --- | --- | --- |
| 已经离开的页面为什么还在 | LeakCanary | 应该释放的对象、通向它的引用路径、清理后再进出的结果 |
| 界面线程在哪一段被拖住 | BlockCanary | 阻塞窗口、当时在执行的工作。可结合系统跟踪复核 |
| 图片仓库由谁创建、多少页面共用 | Dagger 2 | 依赖由哪里提供、组件和作用域、实际生成的装配关系 |
| 封面从哪里来、过期请求怎样替换 | Picasso | 加载、缓存、目标视图与取消关系。该库已标记弃用，阅读旧项目时再查具体版本 |

例如事件总线的订阅者忘了解除，可能让旧页面继续存活。即便修好这条引用路径，也不能据此证明所有慢帧都消失了。重新测同一段滚动，确认主线程上有没有残留的耗时计算。Dagger 能帮忙组织依赖，无法自动决定一个订阅该活多久。

[保留对象](https://square.github.io/leakcanary/fundamentals-how-leakcanary-works/) · [历史阻塞监测工具](https://github.com/markzhai/AndroidPerformanceMonitor) · [Dagger](https://dagger.dev/dev-guide/) · [Picasso 项目状态](https://github.com/square/picasso)

## 延伸核对

- [应用架构指南](https://developer.android.com/topic/architecture)
- [界面状态的产生](https://developer.android.com/topic/architecture/ui-layer/state-production)
- [离线优先架构](https://developer.android.com/topic/architecture/data-layer/offline-first)
- [测试 Kotlin Flow](https://developer.android.com/kotlin/flow/test)
