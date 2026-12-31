# 滚动、属性动画和独立绘制表面

## 基本原理

属性动画可以让一个数值随时间更新。屏幕上的内容移动，还可能来自布局改变、滚动偏移或单纯绘制变换。先找出改变的属性，再检查手指命中和无障碍焦点。

## 移动的是谁

父容器里的按钮左边界为 20。布局把它改放到 60，邻居可能也要重排。若只给按钮 translationX 加 40，视觉位置同样在 60，原布局边界仍是 20。常规视图分发会考虑属性变换，但还要检查父级裁剪和命中范围。传统 View 动画可以只改变画出的画面，交互区域未必随之改变。

反过来让容器执行 `scrollTo(40, 0)`，可见的内容向左偏移 40，容器本身并没有被挪到右边。手势连续滚动还要处理速度、边界和停止后的位置。

## 算一帧再换插值器

ValueAnimator 可以交出随时间变化的值，ObjectAnimator 可按属性更新目标。总时长 200 毫秒，走过 100 毫秒，时间比例为 0.5。线性插值时从 0 到 80 得到 40。若本题插值器将比例平方，进度变为 0.25，得到 20。帧间隔过大时中间值可能没有显示出来。

## 两个落点和两条进度曲线

按 notes-android 的 README 在模拟器运行 OffsetTest。代码给父容器设置 100 像素宽，子项占横向 20 到 40 的范围。固定纵坐标 10，每次只派发按下和取消。先写下三个阶段能命中的横坐标。

| 操作 | 子项的布局左边界 | 在父容器可见区域内，25 和 65 哪个能按中 |
| --- | --- | --- |
| 初始 | 20 | 25 |
| 子项向右平移 40 | 20 | 65 |
| 保持平移，父项向右滚动 40 | 20 | 25 |

最后一次子项自己的 x 仍是 60，减去父项滚动的 40，画面左侧又回到 20。本例没有嵌套变换或父级拦截。另一个测试用 `setCurrentFraction(0.5f)` 直接取动画中点，按线性和平方两种算法读回 40 与 20，不依赖模拟器刚好在某一毫秒绘制。

[动画进度](https://developer.android.com/reference/android/animation/ValueAnimator#setCurrentFraction(float))

## SurfaceView 还有另一条寿命

SurfaceView 给视频等内容提供单独的绘制表面，由系统与其他图层合成。页面对象还在时表面也可能已失效。等 surfaceCreated 再开始使用，尺寸改变时调整输出，在 surfaceDestroyed 返回前保证绘制端已不再访问旧表面。避免让渲染线程和界面线程相互持锁等待。

## 三种动画的输入

逐帧动画按每帧时长换图。三张图分别展示 100、200、100 毫秒，不循环时第 150 毫秒应是第二张。传统补间动画根据时间进度计算平移、透明度等绘制变换。属性动画则计算并更新选定的属性。比较时要问清是哪一帧、哪种进度、最终写回了什么属性，是否需要重新布局。

[帧动画与补间](https://developer.android.com/develop/ui/views/animations/drawable-animation)

## 延伸核对

[属性动画](https://developer.android.com/develop/ui/views/animations/prop-animation) · [View 的滚动和变换](https://developer.android.com/reference/android/view/View) · [SurfaceView](https://developer.android.com/reference/android/view/SurfaceView)
