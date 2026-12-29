# Activity 生命周期与任务栈

## 基本原理

Activity 表示一个界面入口。默认启动方式下，新页面通常压到当前任务的返回栈顶，返回时上一个页面重新出现。返回栈记录页面顺序，生命周期回调反映一个实例的可见性和交互状态。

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

## 延伸核对

- [Activity 生命周期](https://developer.android.com/guide/components/activities/activity-lifecycle)
- [任务与返回栈](https://developer.android.com/guide/components/activities/tasks-and-back-stack)
- [Fragment 生命周期](https://developer.android.com/guide/fragments/lifecycle)
- [Intent 与过滤器](https://developer.android.com/guide/components/intents-filters)
