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

## 算出一次测量结果

这次文字需要 100 像素，左右内边距各 10，希望占 120。父容器传 AT_MOST 90 时选 90，剩下内容可用宽度只有 70，要约定换行或截断。若传 EXACTLY 150 则按 150。自定义控件需要把内容、内边距和最小尺寸算进期望值，再按父约束解析后设置测量结果。

如果把父容器给出的上限直接当作期望值，按内容大小布局的控件也可能撑满。父级还可能为权重、剩余空间等再次测量子项。检查同一帧内的测量次数与每次成本，再判断是否需要减少嵌套。只改变颜色通常请求重绘即可，改变影响尺寸的内容还要请求重新布局。

## 把上限改为 200 再测

notes-android 的 MeasureTest 用一个真实的自定义 View。它不画文字，把内容宽度固定为 100 像素，左右各加 10。先算期望，再用父约束决定实际宽度。最后从布局的右边减左边核对。按练习包 README 的设备测试步骤运行。

| 输入约束 | 最小宽度 | 预期宽度 |
| --- | --- | --- |
| AT_MOST 90 | 0 | 90 |
| AT_MOST 200 | 0 | 120 |
| AT_MOST 200 | 140 | 140 |
| EXACTLY 150 | 0 | 150 |
| UNSPECIFIED | 0 | 120 |

只测 90 会漏掉一个常见错误。把 AT_MOST 的可用上限直接当成结果，第一行碰巧正确，第二行会出现“期望 120，实际 200”。所以测试要覆盖空间充足和不足两种情况。

## 延伸核对

- [视图绘制](https://developer.android.com/guide/topics/ui/how-android-draws)
- [自定义绘制](https://developer.android.com/develop/ui/views/layout/custom-views/custom-drawing)
- [View API](https://developer.android.com/reference/android/view/View)
