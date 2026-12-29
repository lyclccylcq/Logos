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

## 延伸核对

- [Compose 思维方式](https://developer.android.com/develop/ui/compose/mental-model)
- [状态与状态提升](https://developer.android.com/develop/ui/compose/state)
- [Compose 的三个阶段](https://developer.android.com/develop/ui/compose/phases)
- [副作用 API](https://developer.android.com/develop/ui/compose/side-effects)
