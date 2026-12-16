# 从布局约束到滚动列表

## 1. 自定义 View 的 wrap_content 为什么占满父布局？

父级传来的 AT_MOST 给出上限。某些默认测量实现可能直接采用这个上限。如果子项希望包裹内容，就要计算自己的期望尺寸，再结合父级约束决定结果。把包含模式的原始 MeasureSpec 当成像素值传出去，会把两种信息混在一起。

以下是一个固定行数徽标的局部实现。textWidth 和 textHeight 已根据当前字体测量并向上取整。若文本可换行，应先求可用宽度再确定高度。

```kotlin
override fun onMeasure(widthSpec: Int, heightSpec: Int) {
    val wantW = maxOf(suggestedMinimumWidth, textWidth + paddingLeft + paddingRight)
    val wantH = maxOf(suggestedMinimumHeight, textHeight + paddingTop + paddingBottom)
    setMeasuredDimension(
        resolveSizeAndState(wantW, widthSpec, 0),
        resolveSizeAndState(wantH, heightSpec, 0)
    )
}
```

父容器可能多次测量同一个子项，所以不要在 onMeasure 发请求或创建持续运行的任务。字体、语言和文字变化时，记得更新缓存的测量值。

### 追问 · 改数字颜色和改数字长度分别该调用什么？

仅视觉内容变化通常调用 invalidate。文本可能改变期望尺寸时请求 requestLayout，并确保绘制也更新。两者都是请求，当前方法返回时不保证已得到新边界。若要读取本轮布局结果，应使用布局完成的回调。

核对依据　[自定义绘制](https://developer.android.com/develop/ui/views/layout/custom-views/custom-drawing) · [View API](https://developer.android.com/reference/android/view/View) · [视图绘制](https://developer.android.com/guide/topics/ui/how-android-draws)

## 2. 父布局要纵向滑，子项要横向滑，如何决定事件归属？

把同一串 DOWN、MOVE、UP 或 CANCEL 看成整体。父级在 DOWN 记住起点和当前活动指针，先让可点击子项尝试消费。移动距离没有超过触摸阈值时不急着接管。达到阈值后比较水平和垂直位移，并检查相应方向是否仍能滚动。

假定父级只负责纵向。起点 (100, 200)，第一次到 (102, 197)，变化可能只是手抖。第二次到 (104, 168)，纵向位移明显更大，可以由父级接管。原触摸目标随后会收到 CANCEL，子项需要撤销按下态、长按定时器和临时拖动效果。不能同时执行点击。

若横向变化占优，子项可以请求父级在这轮手势中不要拦截。嵌套滚动中的一部分位移需要共同处理时，可通过嵌套滑动协议分配消耗量与剩余量，简单地永久禁止父级拦截会破坏边界行为。

### 追问 · 多指加入以后，为什么位置突然跳动？

指针在当前事件中的数组下标可能变化。记录稳定 pointerId，按当前事件重新查下标。活动指针抬起时选择合适的接替者并重设基准。用慢拖、斜拖、快速甩动、触边、抬起一根手指和被系统取消分别验证。

核对依据　[ViewGroup 触摸分发](https://developer.android.com/develop/ui/views/touch-and-input/gestures/viewgroup) · [View API](https://developer.android.com/reference/android/view/View)

## 3. 动画看起来移走了，为什么布局位置和点击区域可能还在原地？

先区分布局边界、绘制变换和真实内容。传统 View 补间动画可以只改变绘制时的变换，控件的布局位置没有改变。把显示效果停留在最后一帧也不会自动重排旁边的控件。读取 left 和 top 可能仍得到原值。

属性动画可以在每一时刻写入 translationX 等属性，View 系统能够根据变换处理对应的命中坐标。布局中的 left 仍可以不变，因此“能随图像点击”和“相邻控件被重新排列”是两个不同目标。若确实要给旁边的控件让出空间，应考虑修改布局参数或使用布局过渡，同时评估重新测量的代价。

例如从 0 移到 100，时间走过一半，线性插值进度为 0.5，数值估值结果为 50。非线性插值器可能先把进度映射为 0.25，再由估值器给出 25。理解这两个步骤比背方法名更能解释自定义动画。

### 追问 · 连续播放视频，换成 SurfaceView 就自动不卡了吗？

SurfaceView 给出了独立绘图表面，可能交由解码器或专门的绘图逻辑生产画面。线程、缓冲、分辨率、解码速度和表面生命周期仍需正确管理。先定位慢在解码、界面布局还是合成，再决定是否更换渲染路径。

核对依据　[属性动画](https://developer.android.com/develop/ui/views/animations/prop-animation) · [View API](https://developer.android.com/reference/android/view/View) · [SurfaceView API](https://developer.android.com/reference/android/view/SurfaceView)

## 4. RecyclerView 复用的是哪一部分？绑定函数为什么要能重复执行？

Adapter 描述数据如何变成列表项，ViewHolder 保留一组控件引用，LayoutManager 决定哪些项应该布局。复用通常节省创建视图和查找子控件的成本。能拿到已有 holder，不意味着它已是这条数据此刻应显示的内容。

设某个 holder 之前显示一条未读、带图片的笔记。新记录已经读过，且没有图片。如果绑定函数只在“未读”时显示红点、只在有图片时发加载请求，旧红点和旧图片都会残留。完整绑定应写入正反两种状态，取消或替换旧加载，并把空值也渲染出来。

不同缓存路径可能让部分匹配的 holder 直接复用，也可能需要重新绑定。复用池主要按视图类型组织。多个列表共享池时，同一个类型编号必须有兼容的 holder 和布局契约。不要把某一版私有字段的查找次序当成公开保证。

### 追问 · 点击监听为什么不应长期保存绑定时的 position？

头部插入、删除和局部刷新后，原下标可能对应别的数据。业务动作尽量绑定稳定的记录编号。确实需要位置时，在点击发生时读取绑定适配器的当前位置，并对 NO_POSITION 放弃操作。组合适配器还要明确需要的是局部位置还是绝对位置。

核对依据　[列表复用](https://developer.android.com/develop/ui/views/layout/recyclerview) · [Adapter 绑定与回收](https://developer.android.com/reference/androidx/recyclerview/widget/RecyclerView.Adapter) · [ViewHolder 位置](https://developer.android.com/reference/androidx/recyclerview/widget/RecyclerView.ViewHolder)

## 5. DiffUtil 判断相同的两次比较，顺序为什么重要？

先问两个对象是否代表同一条业务记录，再问它们的展示内容是否等价。ID 相等而标题改变，应该复用该条目的身份并更新内容。标题相同而 ID 不同，仍可能是两个独立条目。若按标题判断身份，重命名会变成删除和插入，选中状态与动画也可能跟错。

```kotlin
data class NoteRow(val id: Long, val title: String, val starred: Boolean)

object NoteDiff : DiffUtil.ItemCallback<NoteRow>() {
    override fun areItemsTheSame(old: NoteRow, new: NoteRow) =
        old.id == new.id
    override fun areContentsTheSame(old: NoteRow, new: NoteRow) =
        old == new
}
```

本例的数据类构造参数覆盖全部要展示的内容。提交给 ListAdapter 后，不再原地改动旧列表或其中的对象。切换收藏时可以生成新的 NoteRow，再生成新列表。大列表计算差分本身也有成本，应复用不可变元素并在合适的线程计算。

### 追问 · 使用 payload 局部更新后，还需要完整绑定吗？

需要。视图可能未附着，局部变更载荷未必能交付。完整绑定始终要从一条当前数据重建正确显示。测试先滚出该项，改变收藏，再滚回，核对没有依赖之前可见时的更新。

核对依据　[DiffUtil API](https://developer.android.com/reference/androidx/recyclerview/widget/DiffUtil) · [Adapter 绑定与回收](https://developer.android.com/reference/androidx/recyclerview/widget/RecyclerView.Adapter) · [RecyclerView API](https://developer.android.com/reference/androidx/recyclerview/widget/RecyclerView)

## 6. 搜索框做了防抖，为什么旧结果仍会覆盖新结果？

防抖把一段密集输入合成最后一次候选值。它作用在请求发出之前，无法单独解决请求发出之后的时序。

假设 t=0 输入 A，300 毫秒后发出请求一。t=350 输入 B，650 毫秒后发出请求二。请求二先返回，界面显示 B。随后请求一才完成，若交付处无条件覆盖，用户又看见 A。把防抖时间加长只能改变复现概率。

可把每次生效的输入和单调递增的编号关联，在同一条串行状态更新路径上核对当前编号。新输入出现时取消旧工作并使旧编号失效。若要求输入框刚变就不再展示旧数据，失效必须在等待防抖之前发生。

### 追问 · 用户输入 111，改成 1111，又立刻改回 111，要再搜吗？

先确认产品规则。若以最后一次已交付文本为准，且旧结果仍有效，可以在防抖后去重。若用户点了显式重试，即使文本相同也可能要重新发请求。还要把账号、筛选条件和数据刷新版本纳入身份判断。使用假时钟控制输入时间，再让请求逆序返回，比反复手点更容易验收。

核对依据　[Handler API](https://developer.android.com/reference/android/os/Handler) · [Android 协程实践](https://developer.android.com/kotlin/coroutines/coroutines-best-practices) · [测试数据流](https://developer.android.com/kotlin/flow/test)
