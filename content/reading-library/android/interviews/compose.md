# Compose 状态、重组与副作用

## 1. Compose 如何决定重组范围，状态应该提升到哪里？

可组合函数根据输入描述界面。运行时会跟踪对可观察状态的读取。组合阶段读取的状态变化时，相关的可重启作用域可能需要重新执行。实际重组范围受读取位置、编译器生成的作用域和跳过条件影响，不能按源码函数的数量直接推算。

以有标题栏计数和收藏按钮的列表为例。若每个按钮都 remember 一个独立收藏标志，标题栏不知道哪个按钮更新过，另一页也无法读取相同事实。让能协调这些读写的最近共同所有者持有状态。涉及持久业务时再交给屏幕状态持有者和数据层。

```kotlin
@Composable
fun BookmarkRow(title: String, saved: Boolean, change: (Boolean) -> Unit) {
    Row {
        Text(title)
        Checkbox(checked = saved, onCheckedChange = change)
    }
}
```

子组件只接收当前值和变更请求。父级可以立即乐观更新，也可以等待确认，另行表示保存中和失败。无论选择哪一种，同一条记录的来源都应该明确。

### 追问 · 把所有状态都放到 ViewModel 是否更简单？

仅某个组件需要的展开或手势状态，留在合适的局部所有者通常更容易管理。多个读取方需要同步、业务规则需要参与，或者需要跨配置变化保留时，才逐步上移。提升的依据是所有权和寿命。

核对依据　[状态与状态提升](https://developer.android.com/develop/ui/compose/state) · [状态的所有权](https://developer.android.com/develop/ui/compose/state-hoisting) · [Compose 阶段](https://developer.android.com/develop/ui/compose/phases)

## 2. remember、rememberSaveable 和 ViewModel 在哪些边界失效？

remember 在组合中按位置和键关联值。当前位置仍存在、键没变时，重组可以取回同一对象。条件分支消失后再出现，原来对应的位置可能已经离开组合。即使 Activity 没有销毁，这份局部状态也可能丢失。

rememberSaveable 结合保存机制，在可用的恢复场景保留小型状态。它要求值能被保存，或提供 Saver。界面被有意移除且没有外层保存机制时，不能笼统保证下一次插入还原原值。ViewModel 的边界由所有者决定，例如某个导航返回栈条目。条目出栈并清除后，作用域也随之结束。

| 编辑页信息 | 建议存放 | 依据 |
| --- | --- | --- |
| 一次按压的视觉反馈 | 局部组合状态 | 交互结束即失效 |
| 已选标签编号 | rememberSaveable 或保存状态句柄 | 数据小，便于恢复 |
| 当前屏幕聚合结果 | ViewModel | 可重建或继续订阅 |
| 用户未提交的长草稿 | 本地持久存储 | 需要跨任务保留 |

### 追问 · 自定义 Saver 可以保存整页大列表吗？

即便能够编码，大小、复制开销和系统保存时机仍有限制。保存筛选条件、选中 ID、滚动锚点等足够重建的输入。最新数据少于原来的列表时，对位置做范围检查，并为锚点已删除设计降级方案。

核对依据　[Compose 状态保存](https://developer.android.com/develop/ui/compose/state-saving) · [保存界面状态](https://developer.android.com/topic/libraries/architecture/saving-states) · [ViewModel 作用域](https://developer.android.com/topic/libraries/architecture/viewmodel)

## 3. 为什么只改了计数器，页面却重复做昂贵计算？

组件函数可以被重新执行。把排序、分组或对象构建直接写在频繁执行的位置，这些工作也会重复。先确认耗时在哪里，再决定是否缓存或改变读取边界。

```kotlin
@Composable
fun Results(rows: List<ResultRow>, reverse: Boolean) {
    val ordered = remember(rows, reverse) {
        if (reverse) rows.sortedByDescending { it.title }
        else rows.sortedBy { it.title }
    }
    LazyColumn {
        items(ordered, key = { it.id }) { row -> Text(row.title) }
    }
}
```

假设传入的是不会被原地修改的列表。只改变外部计数时，排序输入仍然相等，可以复用结果。排序方向也是输入，漏掉它会展示旧顺序。若列表很大，即使只在变化时执行，组合期间排序也可能错过帧期限，应该考虑提前在合适的线程准备界面数据。

### 追问 · 开启强跳过模式后，可否随意原地改对象？

不能。强跳过模式扩大了可跳过的范围，比较不稳定参数时可能按照实例身份判断。把同一个可变对象改掉再交回，未必触发所需更新。将变化表达为可观察写入或不可变快照。对只需要显示滚动偏移的场景，还可以把读取延迟到布局或绘制阶段，减少组合工作。

核对依据　[强跳过模式](https://developer.android.com/develop/ui/compose/performance/stability/strongskipping) · [Compose 阶段](https://developer.android.com/develop/ui/compose/phases) · [稳定性与性能](https://developer.android.com/develop/ui/compose/performance/stability/fix)

## 4. LaunchedEffect、DisposableEffect 与 rememberCoroutineScope 怎么分工？

把工作的触发原因写出来。进入某个页面并开始观察一条记录，适合按记录 ID 驱动 LaunchedEffect。为外部对象注册监听并在离开时解除，适合 DisposableEffect。用户点击后才执行一次界面动画，可以从事件回调使用 rememberCoroutineScope 返回的作用域启动。

下面的示例要求记录 ID 改变时重新开始 2 秒等待。若只是上层更新了回调实现，则继续原来的等待，并在到期时调用最新实现。

```kotlin
@Composable
fun ReadMarker(noteId: Long, mark: (Long) -> Unit) {
    val currentMark by rememberUpdatedState(mark)
    LaunchedEffect(noteId) {
        delay(2_000)
        currentMark(noteId)
    }
}
```

进入组合后启动，键改变时旧任务取消并开始新任务，离开组合时对应工作也会取消。等待期间的挂起点能够响应取消。对外部监听器使用 DisposableEffect 时，在 onDispose 中解除同一个实例，键应覆盖决定注册对象的输入。

### 追问 · 这能证明用户真的阅读了两秒吗？

不能。处于组合中不等同于可见或处于前台。后台、遮挡及预组合都可能影响判断。真实阅读统计还要明确可见条件、时间累计规则与去重策略。这个例子只演示副作用的生命周期。

核对依据　[副作用 API](https://developer.android.com/develop/ui/compose/side-effects) · [可组合项的生命周期](https://developer.android.com/develop/ui/compose/lifecycle) · [生命周期与协程](https://developer.android.com/topic/libraries/architecture/coroutines)

## 5. LazyColumn 插入一条记录，展开状态为什么跟错了行？

未提供稳定键时，列表项的组合身份通常和位置关联。原来第 0 行是笔记 7，用户展开了它。在顶部插入笔记 9 后，位置 0 改成了 9。若展开值只跟位置关联，新的记录可能继承之前的界面状态。

```kotlin
LazyColumn {
    items(notes, key = { note -> note.id }) { note ->
        var expanded by rememberSaveable { mutableStateOf(false) }
        Text(
            text = if (expanded) note.body else note.title,
            modifier = Modifier.clickable { expanded = !expanded }
        )
    }
}
```

这里假设 note.id 唯一稳定且可以保存。若列表来自多个账号或分区，同一数字 ID 可能冲突，需要提供有作用域的稳定键。不要用每次重组生成的随机值，也不要用经常修改的标题。

### 追问 · 给出 key 后能保证滚动时不重组吗？

不能。键表达身份，能帮助保留正确的状态与副作用归属。内容、环境或读取的状态发生改变，仍有必要更新。对必须跨屏共享的展开或选择结果，优先用外部状态按实际记录编号保存。验证时覆盖插入、排序、删除再添加、滚远后返回和配置变更。

核对依据　[列表与键](https://developer.android.com/develop/ui/compose/lists) · [可组合项的生命周期](https://developer.android.com/develop/ui/compose/lifecycle) · [Compose 状态保存](https://developer.android.com/develop/ui/compose/state-saving)

## 6. 已有 Fragment 页面逐步引入 Compose，谁负责释放组合和处理导航？

先给屏幕指定唯一的导航所有者和状态入口。传统 Fragment 宿主可以先保留自己的导航与 ViewModel，把局部界面交给 ComposeView。在 Fragment 里，组合的生命周期应跟随这次视图树的生命，而不是无条件跟随可能更长寿的 Fragment 实例。

```kotlin
binding.content.setViewCompositionStrategy(
    ViewCompositionStrategy.DisposeOnViewTreeLifecycleDestroyed
)
binding.content.setContent {
    val ui by model.state.collectAsStateWithLifecycle()
    NotesScreen(state = ui, open = { id -> openDetail(id) })
}
```

这是视图创建后的片段，假设 model 和路由函数由宿主提供。子组件接收数据和点击事件，测试时可传入假回调。界面迁移时，不要让旧 XML 观察者和新组合各自发一次网络请求或处理同一个跳转。

### 追问 · 进入详情后返回，为什么埋点触发了两次？

检查旧组合是否已释放、监听器是否配对移除、以及新订阅者是否重放了上一次事件。区分合理的再次曝光和同一次动作的重复提交。传给目标页的参数尽量只含稳定 ID，让目标按账号和数据源重新读取，避免把整份业务对象冻结在导航参数里。

核对依据　[在 View 中使用 Compose](https://developer.android.com/develop/ui/compose/migrate/interoperability-apis/compose-in-views) · [Compose 导航](https://developer.android.com/develop/ui/compose/navigation) · [界面事件](https://developer.android.com/topic/architecture/ui-layer/events)
