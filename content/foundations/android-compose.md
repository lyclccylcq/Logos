# Compose 状态与重组

## 基本原理

Compose 是 Android 的声明式界面工具。开发者用函数描述给定状态下要显示什么。Compose 根据当前输入描述界面。首次执行可组合函数建立组合，观察到的状态发生变化时，相关部分可以重新执行，这叫重组。布局负责尺寸和位置，绘制负责最终外观。

## 初始化与更新状态

以下代码使用 Compose Runtime、`rememberSaveable`、状态委托扩展及 Material 的 `Button` 和 `Text`。

```kotlin
@Composable
fun StarButton(starred: Boolean, onChange: (Boolean) -> Unit) {
    Button(onClick = { onChange(!starred) }) {
        Text(if (starred) "取消收藏" else "收藏")
    }
}

@Composable
fun PreviewNote() {
    var selected by rememberSaveable { mutableStateOf(false) }
    StarButton(selected) { next -> selected = next }
}
```

初始值为 `false`，按钮显示“收藏”。点击时子组件发出新值，父组件更新 `selected`，按钮文字随之变化。把值放在共同的父级，再把状态和事件回调传给子组件，叫状态提升。

## 常用状态 API

- `remember` 在同一组合位置和相同键下复用对象，离开组合后一般会被遗忘。
- `mutableStateOf` 创建可观察的值，读取它的界面可在值变化时更新。
- `rememberSaveable` 可通过保存状态机制恢复适合保存的小值，重要业务数据仍需持久化。
- `LaunchedEffect(key)` 用于绑定组合生命周期的协程工作，键变化时会取消旧任务并重新启动。避免在组件函数体内直接重复发起请求。

## 去哪里运行按钮

打开 notes-android 工程里的 Editor.kt。这里已经写好了导入、Material 3 依赖和 StarButton。上面的 PreviewNote 是组件片段，工程中由 Editor 承担相同的父级职责。点一次收藏，同时观察标题和按钮。转屏再看，轻量的收藏状态通过 rememberSaveable 恢复。数据库表只保存正文，不承诺持久收藏。

先圈出谁读取了收藏值。标题和按钮都用它，两个地方都要拿到新值，所以让它们共同的父级保存一份。再画一个只显示固定说明的子组件。若它没有读这个值，输入也没变，就有机会跳过。不能由一次点击推断整个页面每个函数都执行了一遍。还要看读取发生在哪个阶段，只在绘制时读取的颜色变化可能只需重绘。[按阶段追踪状态读取](https://developer.android.com/develop/ui/compose/phases)

## 重组时别把工作做两遍

在组合函数正文里直接发请求，每次重组都可能重发。根据稳定输入缓存纯计算，按需要用 LaunchedEffect 随键启动和取消协程，DisposableEffect 注册并在离开时解除监听。SideEffect 可在成功重组后把当前值发布给非 Compose 对象。业务写入应由明确事件触发并处理去重。

例如，当前三条笔记编号是 3、1、2，旁边有独立的点击计数。若父组件每次读取计数后都执行排序，计数从 0 到 1 和从 1 到 2 就可能各多排一次。若 notes 为整数编号列表，试用 `remember(notes, ascending) { if (ascending) notes.sorted() else notes.sortedDescending() }`。让 notes 是每次内容变化都替换的新快照。只点计数可复用 1、2、3，改成降序才需要算出 3、2、1。遗漏方向键会看到旧顺序，原地改同一个普通列表也可能漏更新。[缓存纯计算时怎么选键](https://developer.android.com/develop/ui/compose/performance/bestpractices)

在列表头插入一条记录时，如果行内状态仅靠原位置识别，星标可能跑到别的记录。给项目提供稳定、唯一、适合保存的键，例如记录编号。逐步迁移老页面可以先嵌入一个 ComposeView，把组合的销毁时机绑定到正确视图寿命，只保留一处可信状态，再逐块替换。

[副作用类型](https://developer.android.com/develop/ui/compose/side-effects) · [在传统页面使用 Compose](https://developer.android.com/develop/ui/compose/migrate/interoperability-apis/compose-in-views)

## 点击才启动的任务

希望用户每次点按钮才启动一次与当前组合一起结束的工作，可以用 rememberCoroutineScope 取得作用域，再在点击回调里 launch。需要随输入键变化自动重跑的工作可放在 LaunchedEffect。监听器需要与解除注册成对出现时用 DisposableEffect。离开组合还要可靠完成的上传则另行安排。

迁移 Fragment 中的部分视图时，给 ComposeView 选择符合视图树生命周期的释放策略，例如 DisposeOnViewTreeLifecycleDestroyed。将导航请求作为事件交给现有宿主，确保只有一处维护返回栈。切换同一页两次，检查旧视图的订阅没有继续收到事件。

## 延伸核对

- [Compose 思维方式](https://developer.android.com/develop/ui/compose/mental-model)
- [状态与状态提升](https://developer.android.com/develop/ui/compose/state)
- [Compose 的三个阶段](https://developer.android.com/develop/ui/compose/phases)
- [副作用 API](https://developer.android.com/develop/ui/compose/side-effects)
