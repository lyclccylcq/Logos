# 协程在哪里暂停，页面离开后谁来取消？

一个搜索页收到输入后，先查本地，再向服务器刷新。用户输入第二个词时，第一个词的结果还没回来。我们需要同时回答三个问题。哪段代码可以暂停，谁决定它在哪条线程上跑，谁有权结束它？

## 挂起和阻塞的区别

执行 `Thread.sleep` 的线程要等时间过去，不能顺便处理这条线程上的另一个回调。协程执行 `delay` 时可以把后续工作及所需局部状态留待以后恢复，当前线程能去执行别的任务。恢复时由上下文中的调度器决定在哪里继续。

Kotlin 的 `suspend` 表示函数可以调用挂起操作。一个挂起函数完全可以在挂起前做两秒钟的普通计算，甚至一直没有挂起点。若它是在主线程开始运行的，那段计算仍会拖住界面。需要让提供耗时操作的一层负责把阻塞 I/O 切到合适的调度器，把密集计算安排到适合计算的线程池。已有异步支持的库则先核对库的契约。

## 用作用域表达工作属于谁

把屏幕请求放在与 ViewModel 绑定的作用域，配置变更时可以复用同一份进行中的工作。只为一个视图存在而启动的订阅，应随该视图结束。下面是 Fragment 中的片段，在 onViewCreated 建立订阅。假设 `model.state` 会给出当前界面状态。

```kotlin
viewLifecycleOwner.lifecycleScope.launch {
    viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
        model.state.collect { state -> render(state) }
    }
}
```

视图到达 STARTED 时开始收集。退到该状态以下，块内的收集任务被取消。重新进入时开启新的一次收集。视图销毁后，外层任务也随之取消。上游是否仍工作，要看它自己的作用域和共享策略。

## 区分生产和订阅

普通 `flow { ... }` 是冷流，每次收集会重新执行生产逻辑。假设块里直接调用一次网络请求，屏幕两次进入 STARTED 就可能发起两次请求。StateFlow 是保存当前值的热流，新订阅者会先收到当前状态。两个屏幕观察同一个 StateFlow，不代表自动把任意两个网络请求合成一个。

取消也有边界。子协程通常随父任务取消。长计算需要检查取消，阻塞库可能需要显式取消调用。捕获异常时保留协程取消语义。即使本地取消成功，已经到达服务器的操作也可能完成。

## 自检与推演

用户搜索 A 后立即输入 B。B 先回来，A 随后回来。只在界面检查“页面还在”够吗？

不够。两个请求都属于同一页。可将最新输入转换为新任务并取消旧任务，在更新状态时再核对稳定的请求编号。若旧任务还会写入数据库，数据库写入也要按查询键或版本隔离。这样重建后重新订阅才不会读到被旧任务覆盖的状态。

## 延伸核对

- [Android 协程实践](https://developer.android.com/kotlin/coroutines/coroutines-best-practices)
- [生命周期感知的协程](https://developer.android.com/topic/libraries/architecture/coroutines)
- [StateFlow 与 SharedFlow](https://developer.android.com/kotlin/flow/stateflow-and-sharedflow)
- [协程上下文与调度器](https://kotlinlang.org/docs/coroutine-context-and-dispatchers.html)
