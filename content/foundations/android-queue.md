# 主线程、Looper 与 Handler

## 基本原理

消息循环让同一线程依次处理排队的任务。`MessageQueue` 保存待处理的消息。`Looper` 在所属线程取出就绪消息并分发，`Handler` 负责向指定循环投递和处理消息。回调在哪个线程执行，取决于 Handler 绑定的 Looper。

## 初始化

在 Android 代码中导入 `android.os.Handler` 和 `android.os.Looper`，用主线程的 Looper 创建 Handler。

```kotlin
val ui = Handler(Looper.getMainLooper())
val update = Runnable { println("刷新") }
```

## 常用操作

| 调用 | 作用 |
| --- | --- |
| `ui.post(update)` | 将回调放进主线程队列 |
| `ui.postDelayed(update, 20L)` | 延迟 20 毫秒后才具备执行条件 |
| `ui.removeCallbacks(update)` | 移除这个 Handler 上尚未执行的同一回调对象 |

`post` 和 `postDelayed` 返回的布尔值反映是否成功放入队列。取消要保留原来的 `Runnable` 引用，已开始运行的代码不会被移除操作打断。

没有就绪任务时，循环可以等待，新的更早任务可触发唤醒。即使任务已经到期，主线程仍要先完成当前工作。例如回调在第 20 毫秒到期，主线程忙到第 35 毫秒，就只能在第 35 毫秒或之后执行。

## 延伸核对

- [Handler API](https://developer.android.com/reference/android/os/Handler)
- [Looper API](https://developer.android.com/reference/android/os/Looper)
- [Android 15 消息分发源码](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/os/Handler.java)
- [Android 17 的无锁消息队列](https://developer.android.com/blog/posts/under-the-hood-android-17-lock-free-message-queue)
