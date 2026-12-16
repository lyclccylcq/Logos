# 状态变化后，Compose 应该重新执行哪部分？

给每条笔记加一个收藏按钮。传统写法可能在点击时改图标，再在数据刷新时更新一次图标，失败时还要记得改回来。使用声明式界面，可以先约定一条规则。当前是否收藏决定按钮显示，用户点击只提出改变状态的请求。

## 先写一个接收值的组件

下面是使用 Compose Material 3 的界面片段，省略导入和主题。`@Composable` 标记参与描述界面的函数。子组件只需要一个布尔值和一个回调。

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

初次执行时 selected 为 false，用户看到“收藏”。点击调用 onChange(true)，父级写入新的值。组合阶段读取了可观察状态的相关作用域会失效，运行时可以重新执行所需的组合逻辑，使按钮显示“取消收藏”。状态由父级拥有，子组件通过参数与事件参与，这就是状态提升。

## 记住一个对象与观察它的变化

`remember` 可以让对象在相同组合位置的后续重组中复用。`mutableStateOf` 为值提供可观察的读写。只 remember 一个普通的可变列表，然后直接往里面添加元素，并不必然触发界面更新。可以用可观察集合，或者产生新的不可变列表并替换被观察的状态。

示例为了练习只保留一个布尔值。rememberSaveable 借助可保存状态机制处理合适的小数据，能覆盖一些重建场景。真正的收藏是业务记录，多处界面需要共享，应由数据层持久保存，页面观察结果。否则退出后列表页和详情页可能各自认为自己正确。

## 组合、布局、绘制

组合决定有哪些界面元素。布局确定大小与位置。绘制产生要显示的像素。读取状态发生在哪个阶段，会影响变化后需要重新做哪些工作。只有绘制函数读取的颜色更新时，可能只需重新绘制。把“写入一次值”机械换算成“整屏重建一次”无法预测性能。

组合逻辑也可能被跳过、重新执行或取消。若直接在函数体里提交网络收藏请求，同一次状态刷新就可能多提交一次。应把用户操作放在事件回调里，确实依赖进入组合的工作再选择带合适键的副作用 API。

## 自检与推演

把 StarButton 调用改成 `StarButton(false) { }` 后点击，图标会自动保持收藏吗？不会。按钮只上报了新值，外面仍然传 false。若列表和详情都要同步，先找到能同时服务两者的状态所有者，再把新值传回来。

## 延伸核对

- [Compose 思维方式](https://developer.android.com/develop/ui/compose/mental-model)
- [状态与状态提升](https://developer.android.com/develop/ui/compose/state)
- [Compose 的三个阶段](https://developer.android.com/develop/ui/compose/phases)
- [副作用 API](https://developer.android.com/develop/ui/compose/side-effects)
