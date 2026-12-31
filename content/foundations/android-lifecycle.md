# Activity 生命周期与任务栈

## 基本原理

Activity 表示一个界面入口。默认启动方式下，新页面通常压到当前任务的返回栈顶，返回时上一个页面重新出现。返回栈记录页面顺序，生命周期回调反映一个实例的可见性和交互状态。

## 先观察工程里的两个页面

启动 notes-android，在 Logcat 里按 NotesLab 过滤。这个例子由 Lifecycle 观察者记录事件，数字是用来区分本次实例的标记。点“预览并返回”打开另一个全屏页面，再按系统返回。记录原页面从 RESUME 到 PAUSE、STOP，再到 START、RESUME。对照实例号，返回时通常不必重新 CREATE。

下方 DetailActivity 是另一种用法示意，工程里真正能点击的目标是 PreviewActivity，参数 text，入口在 NotesActivity.kt。不要直接运行缺少目标类的片段。

## 能看见不一定能交互

半透明页面可能让下面的页面只暂停，仍然可见。被完全覆盖后通常还会停止。窗口焦点、分屏、多恢复和设备版本都会影响具体表现。记录回调、可见性和焦点，别把一次 onPause 当作已经销毁。

系统还会结合承载的组件、可见程度等判断进程重要性。任务栈里留有页面记录，也可能已没有原进程。进程被回收时不要期待一定收到 onDestroy。

## 启动和返回

在当前 Activity 中用显式 Intent 指定目标类。目标 Activity 需要在清单中声明。

```kotlin
val request = Intent(this, DetailActivity::class.java)
request.putExtra("noteId", 7L)
startActivity(request)
```

目标页用 `intent.getLongExtra("noteId", -1L)` 读取编号，未携带参数时返回指定的默认值。用 `finish()` 结束当前 Activity。启动模式和 Intent 标记可能改变默认入栈方式。

## 常用回调

| 回调 | 常见用途 |
| --- | --- |
| `onCreate` | 初始化界面，恢复必要状态 |
| `onStart`、`onResume` | 开始可见，进入前台交互状态 |
| `onPause`、`onStop` | 暂停前台交互，不再可见时停止相应工作 |
| `onRestart` | 已停止的实例再次启动 |
| `onDestroy` | 实例销毁时清理，进程被终止时不保证调用 |

Fragment 的视图可以比 Fragment 本身更早销毁。与视图相关的订阅使用 `viewLifecycleOwner`，在 `onDestroyView` 清理旧视图引用。

## 同一页面下的进程会变化吗

正在交互的 Activity 通常使所属进程处于前台等级。暂停但仍可见的页面可能维持可见等级。一个页面完全不可见后，如果该进程还运行着需要保留的服务，重要性还会受到服务等组件的影响。不再承载活跃工作的进程可能进入缓存状态，需要内存时可能被系统回收。

练习时把进程号也写在每条事件旁。先看被覆盖时的暂停与停止，再从最近任务返回，比较 PID 是否变化。不要只根据卡片缩略图判断页面实例仍在。

[进程重要程度](https://developer.android.com/guide/components/activities/process-lifecycle)

## 延伸核对

- [Activity 生命周期](https://developer.android.com/guide/components/activities/activity-lifecycle)
- [任务与返回栈](https://developer.android.com/guide/components/activities/tasks-and-back-stack)
- [Fragment 生命周期](https://developer.android.com/guide/fragments/lifecycle)
- [Intent 与过滤器](https://developer.android.com/guide/components/intents-filters)
