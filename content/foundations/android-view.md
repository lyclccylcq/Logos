# View 测量、布局与绘制

## 基本原理

`View` 是一个界面元素，`ViewGroup` 可以测量和摆放子元素。测量决定需要多大，布局决定放在哪里，绘制决定在这些边界内显示什么。尺寸计算通常用像素，`dp × density` 可换算成像素。

## 读取测量约束

父容器结合可用空间和子项布局参数生成 `MeasureSpec`。用 `MeasureSpec.getMode(spec)` 读取模式，用 `getSize(spec)` 读取尺寸。

| 模式 | 怎么确定尺寸 |
| --- | --- |
| `EXACTLY` | 使用父容器指定的尺寸 |
| `AT_MOST` | 期望尺寸不能超过给定上限 |
| `UNSPECIFIED` | 这一方向没有由该约束给出的上限 |

自定义 View 在 `onMeasure` 中计算包含内边距的期望尺寸，可以用 `resolveSize` 处理约束，再用 `setMeasuredDimension` 提交测量结果。

## 布局与刷新

父容器通过 `layout(left, top, right, bottom)` 摆放子项。若左右边界为 10 和 70，宽度就是 60。子项在 `onDraw(canvas)` 中通常以自身左上角为局部原点。

只改变颜色等绘制内容时调用 `invalidate()`。期望宽高、内边距等发生变化时请求 `requestLayout()`，必要时也请求重绘。

## 延伸核对

- [视图绘制](https://developer.android.com/guide/topics/ui/how-android-draws)
- [自定义绘制](https://developer.android.com/develop/ui/views/layout/custom-views/custom-drawing)
- [View API](https://developer.android.com/reference/android/view/View)
