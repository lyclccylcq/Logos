# 消息分发、协程与 Flow

## 1. Handler、Looper 和 MessageQueue 各负责什么？post 一定进入 handleMessage 吗？

先确定执行者。一个有消息循环的线程通常用自己的 Looper 取可处理消息，多个 Handler 可以绑定同一个 Looper。生产者能在另一个线程投递。Handler 把关联信息放到消息里，循环取出普通消息后，交由消息的目标 Handler 分发。执行回调的是目标循环所在线程。

以下伪代码省略跟踪与异常处理，表示 Android 15 的普通分发分支。

```text
消息自带 Runnable      → 运行该回调，完成
否则构造时提供了 Callback 且其返回 true → 已消费，完成
其余普通消息           → 调用 Handler.handleMessage
```

因此 post 传入的 Runnable 通常走第一条路径。即使你重写了 handleMessage，也不会因此接到所有 post。没有显式 Looper 的旧构造方式容易绑定错误线程，或在没有循环的工作线程上失败。优先显式指定目标。

### 追问 · 主线程一直在 loop，为什么其他代码还有机会执行？

界面和输入回调中的许多代码正是在这个循环的分发过程中执行。没有可以执行的工作时，队列可等待唤醒。真正拖慢界面的是一次工作霸占线程，或者队列积压使其他响应错过期限。

核对依据　[Android 15 消息分发源码](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/os/Handler.java) · [Handler API](https://developer.android.com/reference/android/os/Handler) · [Looper API](https://developer.android.com/reference/android/os/Looper)

## 2. 延迟消息、同步屏障与页面泄漏分别怎么推演？

普通 postDelayed 使用的是不计深度睡眠时间的 uptime 时间基准。延迟指定最早可调度的时间，不能保证准时。提交成功也只表示消息此刻被接受，循环退出或消息被移除后都可能不再执行。

以经典实现为例，队列可用同步屏障暂缓普通同步消息，让符合条件的异步消息越过屏障。异步在这里改变排队资格，不能让两个回调并行运行。公开业务接口不需要自己操作隐藏的屏障。Android 17 面向目标 SDK 37 及以上应用采用新的无锁队列，旧题的链表指针和锁不是稳定契约。

### 追问 · 使用静态 Handler 后，旧 Activity 为什么仍可能被持有？

画出一条可能的引用链。存活线程关联 Looper，队列持有延时消息，消息中的 Runnable 捕获旧页面里的控件，控件又持有页面环境。改成静态内部类只切断其中一种隐式引用。

```kotlin
private val ui = Handler(Looper.getMainLooper())
private val update = Runnable { refreshTitle() }

override fun onStop() {
    ui.removeCallbacks(update)
    super.onStop()
}
```

这里假定标题刷新只在页面可见时需要。若下一次 onStart 要继续刷新，就重新安排任务。若回调已经开始，移除无法撤销其结果，仍需在交付前检查当前绑定或请求版本。

核对依据　[Handler API](https://developer.android.com/reference/android/os/Handler) · [Android 17 的无锁消息队列](https://developer.android.com/blog/posts/under-the-hood-android-17-lock-free-message-queue) · [MessageQueue API](https://developer.android.com/reference/android/os/MessageQueue) · [堆转储](https://developer.android.com/studio/profile/memory-profiler)

## 3. suspend 会自动切换到后台吗？如何保证主线程可以安全调用？

挂起与线程选择是两个维度。挂起函数可以完全没有实际挂起。假设在主线程调用一个 suspend 函数，它先同步读完整个文件，再解析一大段文本，最后才遇到第一个真正的挂起点。前两步将直接占用主线程。

把阻塞读取和密集计算放到了解其成本的一层，并注入调度器方便测试。下例限定输入为小型配置文件。大文件还要分块、限制内存并处理取消。

```kotlin
class Titles(
    private val io: CoroutineDispatcher,
    private val cpu: CoroutineDispatcher
) {
    suspend fun load(file: File): List<String> {
        val lines = withContext(io) { file.readLines() }
        return withContext(cpu) {
            lines.map { it.trim() }.filter { it.isNotEmpty() }
        }
    }
}
```

调用者在原协程上下文中接收返回值。生产环境可按工作性质提供 Dispatchers.IO 和 Default。若异步库本来就提供可从主线程调用的挂起接口，不必为了形式再套一层 IO。

### 追问 · 把阻塞读取放进 IO 后，取消任务就能立即停下它吗？

线程调度与底层可取消性仍要分开。普通阻塞 API 可能直到返回才响应。优先使用支持取消的接口，或在确认阻塞调用支持中断时采用对应桥接。长计算应定期检查协程是否仍然有效。

核对依据　[Android 协程实践](https://developer.android.com/kotlin/coroutines/coroutines-best-practices) · [协程调度器](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines/-dispatchers/) · [协作式取消](https://kotlinlang.org/docs/cancellation-and-timeouts.html)

## 4. 两个并发子请求，一个失败后另一个该不该停？

先问结果是否必须成对出现。结算页需要商品和价格同时一致，缺一就不能提交。可在 coroutineScope 中用 async 启动两个子任务。一个子任务以普通异常失败，会让该作用域失败并取消兄弟任务。外层统一处理失败，不展示半份可以结算的数据。

个人主页的头像和推荐列表可以独立降级。可以用 supervisorScope 隔离子任务的失败，并在每个任务内部把预期网络错误变成明确的业务结果。下面只演示对 IOException 的降级。

```kotlin
suspend fun <T> optional(load: suspend () -> T): T? =
    try {
        load()
    } catch (e: IOException) {
        null
    }

suspend fun panel() = supervisorScope {
    val avatar = async { optional { fetchAvatar() } }
    val feed = async { optional { fetchFeed() } }
    avatar.await() to feed.await()
}
```

如果空值本来有业务含义，可以改用带原因的结果类型。取消异常不属于普通加载失败，避免用宽泛的异常捕获把它吞掉。

### 追问 · 只把 coroutineScope 换成 supervisorScope 就够吗？

不够。async 的异常仍会从 await 抛出。若监督块本身未经处理就抛出异常，它也会结束并取消未完成的子工作。监督只改变子任务失败向父级传播的规则，不能代替逐个决定错误如何呈现。

核对依据　[coroutineScope](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines/coroutine-scope.html) · [supervisorScope](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines/supervisor-scope.html) · [协程异常传播](https://kotlinlang.org/docs/exception-handling.html)

## 5. 冷 Flow、StateFlow 与 SharedFlow 怎么选？

从订阅者来得晚会发生什么开始。普通 flow 构建的冷流，每次收集会重新执行生产块。StateFlow 保存当前值，新订阅者可获得当下状态，更新按相等性合并。SharedFlow 是可配置重放与缓冲的热流，适合多个接收方共享广播式数据。

| 需求 | 一种选择 | 需要接受的行为 |
| --- | --- | --- |
| 每次显式刷新独立发请求 | 冷 Flow 或单次挂起调用 | 两次收集可能发两次请求 |
| 屏幕恢复后立即展示已有值 | StateFlow | 慢订阅者可能跳过中间状态 |
| 多个正在显示的面板同时接收提示 | 无重放 SharedFlow | 无订阅者时的历史提示不会自动补发 |

例如把 `Loading → Ready → Ready` 交给 StateFlow，两个相等的 Ready 不保证重复通知。若 Ready 内部放了被原地修改的列表，旧新对象相等还可能漏掉真正的界面变化。

### 追问 · 给 SharedFlow 加大缓冲就能保证离线不丢事件吗？

不能。没有订阅者时，只保留配置的重放部分，额外缓冲并不会成为永久邮箱。付款确认、草稿提交等有业务后果的事实应有可恢复状态或持久记录。界面回到前台后从记录推导要显示什么，并设计确认与去重。

核对依据　[StateFlow 与 SharedFlow](https://developer.android.com/kotlin/flow/stateflow-and-sharedflow) · [StateFlow 契约](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/-state-flow/) · [SharedFlow 契约](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/-shared-flow/) · [界面事件](https://developer.android.com/topic/architecture/ui-layer/events)

## 6. 页面停止收集后，为什么上游还在请求？

分清视图订阅、共享协程和实际生产者三层。视图使用 repeatOnLifecycle，会在低于目标状态时取消块内的收集。若上游在 ViewModel 作用域里被 stateIn 共享，生产者的寿命由共享作用域和 SharingStarted 策略共同决定。

```kotlin
val updates: Flow<UiState> = repository.observeNotes()
    .map { rows -> UiState.Ready(rows) }

val state = updates
    .catch { error ->
        if (error is IOException) emit(UiState.Offline) else throw error
    }
    .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), UiState.Loading)
```

这里假定 UiState 是含 Ready、Offline、Loading 的封闭类型。若最后一个订阅者在 t=0 离开，2 秒后旋转完成并重新订阅，通常无需因这次间隙重启上游。若一直没人订阅，约 5 秒后共享协程会停止这次上游收集。默认重放缓存仍可能保留，上游的其他独立任务也可能继续。

### 追问 · 页面同时收集两个无限流，第二个为什么一直不运行？

在同一协程里顺序调用 collect，第一条无限流通常不会结束。可以在生命周期块内为两条独立流分别 launch。若两条值共同决定一个状态，改用 combine 并考虑各自第一次发射之前的等待。测试 WhileSubscribed 时需要真的启动订阅者。

核对依据　[生命周期与协程](https://developer.android.com/topic/libraries/architecture/coroutines) · [WhileSubscribed](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/-sharing-started/-companion/-while-subscribed.html) · [测试数据流](https://developer.android.com/kotlin/flow/test) · [combine](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/combine.html)
