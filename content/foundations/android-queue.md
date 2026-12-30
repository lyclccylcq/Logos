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

## 一条消息为什么越过了另一条

Looper 从所属线程的队列取消息，交给对应 Handler 进行分发。普通消息按到期和队列条件等待，已在执行的耗时操作不会被普通新消息抢走。同步屏障可以暂时挡住同步消息，让符合条件的异步消息先通过。异步消息也仍可能在同一主线程执行。

如果队列中的延迟回调捕获旧页面，可能形成“线程 → 队列 → 消息 → 回调 → 页面”的保留路径。页面结束时移除无需继续的回调，准备显示时再检验页面是否仍有效。只把某个成员改成弱引用未必切断其他路径。

## 结束专用线程

HandlerThread 启动后提供带消息循环的线程。先停止接收新任务，按需取消旧工作，再调用 quitSafely 处理已经到期的消息并退出，未来才到期的任务可能不执行。不要在界面上长时间等它结束。

旧项目里 AsyncTask 可能分为后台工作和主线程结果两个阶段，默认调度行为还随历史版本变化。它从 API 30 起已弃用。取消也需要工作代码协作，先检查取消状态，再决定是否发布结果。新代码可按寿命选择协程或执行器。

[HandlerThread](https://developer.android.com/reference/android/os/HandlerThread) · [AsyncTask 的历史与取消](https://developer.android.com/reference/android/os/AsyncTask)

## post 一定进入哪个方法

把 Handler 想成和指定的 Looper 绑定的投递者。一个线程通常最多准备一个 Looper，多个 Handler 可以共用它的队列。目标视图通常应由创建和管理它的界面线程更新，耗时工作交给后台，结果回到界面线程显示。

沿 Handler.dispatchMessage 看分支。消息自带 Runnable 时执行它，例如 post 的任务。否则先给构造时传入的 Handler.Callback 处理，如果没有消费，才会继续交给 handleMessage。只在覆盖的方法里打断点，因此可能看不到 post 的工作。

[框架的消息分发实现](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/core/java/android/os/Handler.java)

## 读旧代码时把下载拆成四个时刻

旧 AsyncTask 的三个类型参数分别表示输入、进度和最终结果。设输入一个文件编号，进度按百分比，最后给出保存位置。先在主线程创建并执行任务，onPreExecute 在界面线程准备提示。doInBackground 在工作线程做短时工作。途中通过 publishProgress 请求界面线程调用 onProgressUpdate。正常结束由 onPostExecute 在界面线程交付结果。

把例子改成读完第 2 块就成功发起取消。cancel(true) 可尝试中断工作，任务应主动检查 isCancelled 并处理底层阻塞和资源释放。正常结果交付改走 onCancelled。若循环完全不检查取消，CPU 仍可能继续忙。不能在结果回调里盲目更新已销毁的页面。同一个任务实例也不能 execute 两次。

还要问旧程序在哪个系统、用什么执行器。历史上默认执行从单线程变为 Android 1.6 起可并行的线程池，Android 3.0 起默认又按串行路径安排。显式 executeOnExecutor 时需看传入的执行器。API 30 起弃用。新项目先决定任务要活到何时，再选有相应作用域的协程或执行器。

[AsyncTask 的生命周期、取消与历史默认值](https://developer.android.com/reference/android/os/AsyncTask)

## 延伸核对

- [Handler API](https://developer.android.com/reference/android/os/Handler)
- [Looper API](https://developer.android.com/reference/android/os/Looper)
- [Android 15 消息分发源码](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/os/Handler.java)
- [Android 17 的无锁消息队列](https://developer.android.com/blog/posts/under-the-hood-android-17-lock-free-message-queue)
