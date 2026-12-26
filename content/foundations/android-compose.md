# Compose 状态与重组

## 组件输入与事件

**小案例 · 声明式输入**　一个标签接收 `selected`。约定 true 显示“已选”，false 显示“未选”。只给出输入 true，就能推断标签上的文字。

**小案例 · 事件回调**　开关当前为关。用户点击时子组件调用 `onChange(true)`，父组件就收到打开请求，是否接受由状态持有者决定。

**小案例 · 状态提升**　两个控件都展示“是否静音”。让共同的父组件只存一个布尔值，任一个控件请求静音并获接受后，两个位置一起显示静音。

**小案例 · 输入和事件的方向**　父组件给开关传入 false，用户点击后组件发出 true。若父组件拒绝更新，重新绘制的开关仍然是关。事件表达意图，显示由输入决定。

**回到收藏按钮**　给每条笔记加一个收藏按钮。传统写法可能在点击时改图标，再在数据刷新时更新一次图标，失败时还要记得改回来。使用声明式界面，可以先约定一条规则。当前是否收藏决定按钮显示，用户点击只提出改变状态的请求。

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

## 记忆与状态观察

**小案例 · remember**　把一个对象放在 `remember { Any() }` 里。同一组合位置再次执行时取到原对象，退出组合再进入时才需要重新创建。

**小案例 · mutableStateOf**　创建 `val count = mutableStateOf(0)`，文字读取 `count.value`。把值改成 1 后，读取它的组合范围会被安排更新，文字可以变为 1。

**小案例 · rememberSaveable**　搜索框用 `rememberSaveable { mutableStateOf("") }` 保存短查询。输入“花”后若页面重建且系统成功恢复保存状态，框内仍可显示“花”。

**小案例 · 记忆与观察的区别**　计数器用 `remember { mutableStateOf(0) }`，文字读取它的 value。点击后把 value 改为 1，读过它的界面就能收到变化。只把普通可变列表记住再往里加元素，未必能触发这种通知。

**回到收藏状态**　同一条笔记在两个位置都显示收藏图标。一个位置点亮后，另一个也要能看见更新。

`remember` 可以让对象在相同组合位置的后续重组中复用。`mutableStateOf` 为值提供可观察的读写。只 remember 一个普通的可变列表，然后直接往里面添加元素，并不必然触发界面更新。可以用可观察集合，或者产生新的不可变列表并替换被观察的状态。

示例为了练习只保留一个布尔值。rememberSaveable 借助可保存状态机制处理合适的小数据，能覆盖一些重建场景。真正的收藏是业务记录，多处界面需要共享，应由数据层持久保存，页面观察结果。否则退出后列表页和详情页可能各自认为自己正确。

## 组合、布局和绘制

**小案例 · 组合**　页面状态从“加载中”变成“成功”，界面描述里移除进度条，加入结果列表。有哪些元素由组合决定。

**小案例 · 重组**　标题区域读取收藏数 2。状态更新为 3 后，读取它的区域可以重新执行并描述新标题，不依赖这个数的内容有机会跳过。

**小案例 · 布局**　父容器宽 200 像素，子按钮宽 60。若水平居中放置，按钮左边距为 (200−60)÷2 = 70 像素。

**小案例 · 绘制**　一个圆半径和位置都不变。若颜色只在绘制阶段读取，蓝色改成绿色时可以只重画像素。

**小案例 · 副作用**　计数文本因状态更新重新组合两次。如果直接在函数体提交订单，就有重复提交风险。把下单放进点击回调，单纯的重组就不会下单。

**小案例 · 绘制与尺寸变化对照**　把圆点从蓝改成红，若颜色只在绘制时读取，可以只更新绘制。若把圆点半径从 4 改成 40，且它决定控件尺寸，就需要重新确定布局。

**回到图标刷新**　收藏按钮需要确定显示什么、放在哪里以及用什么颜色画。

组合决定有哪些界面元素。布局确定大小与位置。绘制产生要显示的像素。读取状态发生在哪个阶段，会影响变化后需要重新做哪些工作。只有绘制函数读取的颜色更新时，可能只需重新绘制。把“写入一次值”机械换算成“整屏重建一次”无法预测性能。

组合逻辑也可能被跳过、重新执行或取消。若直接在函数体里提交网络收藏请求，同一次状态刷新就可能多提交一次。应把用户操作放在事件回调里，确实依赖进入组合的工作再选择带合适键的副作用 API。

### 示例 · 两个按钮共享收藏状态

假设列表顶部和底部都要显示第 7 条笔记的收藏按钮。如果各自用 `remember { mutableStateOf(false) }` 保存收藏状态，两处就各有一份独立的状态。点击顶部按钮只会把顶部那份值改为 true，底部依然显示“收藏”。

把布尔值挪到共同的调用者，再把两个事件接到同一处。这里的 StarButton 接收当前收藏状态，点击时把取反后的值传给回调。使用 Material 3，Column 让两个按钮上下排列。

```kotlin
@Composable
fun StarButton(starred: Boolean, onChange: (Boolean) -> Unit) {
    Button(onClick = { onChange(!starred) }) {
        Text(if (starred) "取消收藏" else "收藏")
    }
}

@Composable
fun NoteActions(noteId: Long) {
    var saved by rememberSaveable(noteId) { mutableStateOf(false) }
    Column {
        StarButton(saved) { saved = it }
        StarButton(saved) { saved = it }
    }
}
```

第一次执行时，两处都收到 false，因此文字都是“收藏”。点击第一处，回调收到取反后的 true，写入 saved。读取这个状态的组合范围会被安排更新。下一次用新值描述按钮时，两处都得到 true，于是都显示“取消收藏”。第二处再点一次，传回的是 false，两处一起恢复。这里检验的是两个位置最后读到了什么，不需要规定函数必须执行几次。

这段代码只做本地演示。切换笔记时它会用新的输入初始化，仍然不会主动去读数据库。要让详情和列表跨页面保持一致，应该观察同一条笔记记录，把写入意图交给持有它的一层。如果把上传直接写在组合函数体里，界面因为其他状态重新执行时就可能多发一次。下一课看一次点击怎样写进本地表。

## 自检与推演

把 StarButton 调用改成 `StarButton(false) { }` 后点击，图标会自动保持收藏吗？不会。按钮只上报了新值，外面仍然传 false。若列表和详情都要同步，先找到能同时服务两者的状态所有者，再把新值传回来。

## 延伸核对

- [Compose 思维方式](https://developer.android.com/develop/ui/compose/mental-model)
- [状态与状态提升](https://developer.android.com/develop/ui/compose/state)
- [Compose 的三个阶段](https://developer.android.com/develop/ui/compose/phases)
- [副作用 API](https://developer.android.com/develop/ui/compose/side-effects)
