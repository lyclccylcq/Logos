# 协程作用域与 Flow 订阅

## 基本原理

协程是可以挂起并恢复的计算任务。作用域管理一组协程的生命周期，Flow 按顺序发出一系列值供订阅者收集。阻塞会占住线程。协程挂起时可以让出线程，条件满足后再恢复。`suspend` 标记函数可以挂起，实际执行线程由协程上下文和调度器决定。耗时的阻塞调用需要主动移到适合的调度器。

## 启动与取消

`scope.launch { ... }` 启动协程并返回 `Job`。`job.cancel()` 请求取消，`job.join()` 等待结束。取消需要协作，长时间的计算可用 `ensureActive()` 检查状态。处理阻塞式 I/O 可用 `withContext(Dispatchers.IO) { ... }`。

页面状态计算可以放在 `viewModelScope`，与 Fragment 视图绑定的工作放在 `viewLifecycleOwner.lifecycleScope`。这样作用域结束时，相关任务也会收到取消请求。

## 订阅状态

在 Fragment 的 `onViewCreated` 内使用 AndroidX Lifecycle 和 Kotlin 协程扩展。

```kotlin
val state = kotlinx.coroutines.flow.MutableStateFlow("加载中")
viewLifecycleOwner.lifecycleScope.launch {
    viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
        state.collect { text -> println(text) }
    }
}
```

`MutableStateFlow` 需要初始值，可以用 `state.value = "完成"` 更新。进入 `STARTED` 时开始收集，低于该状态时取消收集，再次进入时重新订阅当前值。普通冷 Flow 每次收集都可能重新执行生产逻辑，重复订阅前要确认是否会重复请求。

## 先看一次实际更新

在练习的 NotesModel.kt 中查找 race。先分配两个递增编号，两项工作分别挂起约 3500 和 250 毫秒。delay 挂起时不占住主线程。拿回结果后把编号交给 ResultState.receive。真正的 SQLite 操作在 local 中通过 Dispatchers.IO 运行，不能靠函数前加 suspend 自动换线程。

Editor.kt 中 collectAsStateWithLifecycle 把最新值交给界面。点预览使原页面完全不可见，收集会按生命周期暂停。ViewModel 中的任务仍可能完成。再回来时应显示新状态，无须为了恢复显示再发一对请求。

## 谁失败、谁还在工作

普通 coroutineScope 里的一个子任务抛出未处理的非取消异常，通常会使作用域失败并取消其他子任务。supervisorScope 允许子任务独立失败，但仍要分别处理错误。父作用域被取消时，子任务仍需配合停止。

普通冷 Flow 可让每位订阅者独立开始一次生产。StateFlow 有当前值，适合“现在显示什么”。SharedFlow 适合向多个订阅者分享事件，是否给新订阅者旧值由 replay 等配置影响。重要结果若在无人订阅时也不能丢，要保存状态或持久记录。

[协程异常与监督](https://kotlinlang.org/docs/exception-handling.html)

## 最后一名订阅者离开之后

假设仓库用 stateIn 把冷流共享成状态，选择 `SharingStarted.WhileSubscribed(5000)`。最后一名订阅者在第 0 秒离开。第 3 秒又有人订阅，原上游一般不用为这个间隙重启。改为第 8 秒才回来，上游可能在第 5 秒就被停止，返回时再启动。另一个订阅者一直在时，计时条件甚至没有满足。

停止上游和清空重放缓存是两件事。再次收到的可能先是上次状态。记录生产开始、取消、订阅者数量和收到的第一个值，防止把旧状态误认为新请求已完成。

[WhileSubscribed 参数](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/-sharing-started/-companion/-while-subscribed.html)

## 延伸核对

- [Android 协程实践](https://developer.android.com/kotlin/coroutines/coroutines-best-practices)
- [生命周期感知的协程](https://developer.android.com/topic/libraries/architecture/coroutines)
- [StateFlow 与 SharedFlow](https://developer.android.com/kotlin/flow/stateflow-and-sharedflow)
- [协程上下文与调度器](https://kotlinlang.org/docs/coroutine-context-and-dispatchers.html)
