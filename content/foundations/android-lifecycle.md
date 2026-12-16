# 打开详情再返回，列表页去了哪里？

笔记列表叫 A，详情页叫 B。先假设两者都是同一应用的普通 Activity，使用默认启动模式，B 是不透明全屏页面，期间没有转屏或回收。拿纸画两列，左侧记录任务栈，右侧记录对象回调。两列回答的是不同问题。

## 任务栈记录用户走过的路径

`[A, B]` 表示 B 在栈顶。系统知道用户此时返回通常应该回到 A。栈里有一条记录，不代表内存中始终留着那个页面对象。一次任务甚至可以经过其他应用的页面。

`Intent` 是交给系统的请求。显式 Intent 指定目标组件。下面的片段运行在列表 Activity 中，把笔记编号作为额外参数交给详情页。

```kotlin
val request = Intent(this, DetailActivity::class.java)
request.putExtra("noteId", 7L)
startActivity(request)
```

`this` 指当前页面实例。`7L` 是长整数，详情页可用 `getLongExtra` 读取。把“要看哪条记录”放进请求，就不必把整页数据塞进去。真正的笔记可以从数据源重新读取。

## 回调是系统交给应用的机会

| 动作 | 栈顶变化 | 典型回调 |
| --- | --- | --- |
| 第一次打开列表 | 空 → A | A 创建、开始可见、恢复交互 |
| 点击第 7 条 | A → B | A 暂停，B 创建、开始、恢复，A 停止 |
| 默认返回 | B → A | B 暂停，A 重新开始、开始、恢复，B 停止并销毁 |

对应方法分别为 `onCreate`、`onStart`、`onResume`、`onPause`、`onStop`、`onDestroy`。停止后再次进入可见状态时还会经过 `onRestart`。上表用于推演典型顺序。动画、多窗口、透明页面、进程回收都会改变观察结果。比如 B 只覆盖小块区域，A 仍然可见，就可能只有暂停而没有停止。

让资源跟着需求走。列表需要在可见时接收数据，可以按开始和停止配对。只有交互时才需要的独占资源应在失去相应条件时放开。回调通常在主线程执行，不能把耗时处理塞进暂停过程，迫使下一页等待。

## 同一页面里的 Fragment

若 A 和 B 其实是同一个 Activity 管理的两个 Fragment，Activity 可能始终保持恢复状态。Fragment 可以在返回栈上保留实例，同时释放旧视图。重新返回时，会创建新的视图。把旧按钮保存在 Fragment 字段中，就有可能把本该销毁的那棵树一起保留下来。

## 自检与推演

**在 B 按 Home 与按返回有什么区别？** 典型情况下，Home 让任务转入后台，B 仍是任务栈顶。返回则完成 B 并回到 A。两种操作都可能出现暂停、停止，不能只看一次 onStop 就判断用户放弃了编辑。

**若给 A 添加日志，在返回时没有新的 onCreate，说明什么？** 这一次复用了原实例。不能据此断言所有返回都会复用。

## 延伸核对

- [Activity 生命周期](https://developer.android.com/guide/components/activities/activity-lifecycle)
- [任务与返回栈](https://developer.android.com/guide/components/activities/tasks-and-back-stack)
- [Fragment 生命周期](https://developer.android.com/guide/fragments/lifecycle)
- [Intent 与过滤器](https://developer.android.com/guide/components/intents-filters)
