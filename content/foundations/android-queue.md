# Handler 发出了消息，为什么还要等？

用户在搜索框输入“并发”。解析数据的工作线程已经拿到结果，屏幕却还没更新。要解释这段时间，先确定谁把工作放进队列，谁有权执行它，当时这个执行者又在做什么。

## 四个角色

主线程要处理输入、页面回调和许多界面工作。它可以在一个任务结束后继续取下一个任务，不需要为每次点击都新建线程。持续取出工作、分派、再取下一项的机制叫 Looper。MessageQueue 管理待处理的消息。Message 可以携带标识、参数或 Runnable。Handler 连接调用方和目标循环，既能安排消息，也参与消息到达后的处理。

```kotlin
val ui = Handler(Looper.getMainLooper())
val update = Runnable { showResults(rows) }
ui.postDelayed(update, 20L)
// 若页面不再需要这个尚未执行的更新
// ui.removeCallbacks(update)
```

此处假定 `rows` 已经是一份不再变化的快照。创建 Handler 时明确指定主线程的循环。工作线程可以调用 postDelayed，之后执行 showResults 的仍是主线程。把耗时的解析过程也塞进同一个 Runnable，反而会让界面承担那段耗时。

## 到期不代表已经执行

下面用 `uptimeMillis` 表示的毫秒数做一个简化模型。主线程只有一条，忽略调度开销、系统休眠和特殊屏障。没有任务可以抢占一个正在运行的回调。

| 工作 | 入队时刻 | 延迟 | 最早可运行 | 耗时 |
| --- | ---: | ---: | ---: | ---: |
| A 显示旧列表 | 0 | 0 | 0 | 35 |
| B 显示新结果 | 2 | 20 | 22 | 4 |
| C 响应点击 | 8 | 0 | 8 | 3 |

先执行 A，到 35 才返回。此时 C 与 B 都已就绪，普通定时顺序下 C 的时间更早，所以先执行 C 至 38，再执行 B 至 42。B 实际等待了 36 毫秒。若 t=15 时另一个线程成功移除了尚未开始的 B，那么 C 之后不会再执行 B。

## 没有消息时循环忙不忙？

队列中没有可处理消息时，目标线程可以等待，新工作或到期条件会让它恢复。持续存在的循环本身不会一直占满 CPU。真正要警惕的是一个回调迟迟无法返回，或大量工作让输入得不到及时处理。

理解公开 API 与内部实现的区别也很重要。传统实现的链表和锁常出现在旧题里。Android 17 对目标 SDK 37 及以上的应用引入无锁 MessageQueue。不要通过反射私有字段判断队列状态。面试推演要先说清版本和可观察的行为。

## 自检与推演

**把 B 延迟改成 0，其余不变，它何时开始？** B 的到期时刻成了 2，早于 C，但仍要等到 35 才能开始。它先执行到 39，C 再执行到 42。

**页面退出时临时新建一个内容相同的 Runnable 去移除 B，有用吗？** 没用。要拿回原来的对象。对于已经开始的任务，还需取消底层工作或在交付前检查页面与请求身份。

## 延伸核对

- [Handler API](https://developer.android.com/reference/android/os/Handler)
- [Looper API](https://developer.android.com/reference/android/os/Looper)
- [Android 15 消息分发源码](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/os/Handler.java)
- [Android 17 的无锁消息队列](https://developer.android.com/blog/posts/under-the-hood-android-17-lock-free-message-queue)
