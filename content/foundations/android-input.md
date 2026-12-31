# 触摸事件分发与滑动拦截

## 基本原理

触摸事件记录触点的位置和动作。Android 用 MotionEvent 表示事件，再沿界面层级分发给能处理它的视图。一次单指手势从 `ACTION_DOWN` 开始，中间可以有多次 `ACTION_MOVE`，最后以 `ACTION_UP` 或 `ACTION_CANCEL` 收尾。能接住按下事件的子 View 才有机会成为后续事件的触摸目标。

## 分发与拦截

- `dispatchTouchEvent` 负责分发事件。容器的 `onInterceptTouchEvent` 决定是否由父级接管。
- `onTouchEvent` 处理交给当前控件的事件。按下时记录 `event.x` 和 `event.y` 作为起点。
- 移动时用 `ViewConfiguration.get(context).scaledTouchSlop` 获取滑动阈值。水平滑动可同时检查横向位移是否超过阈值、是否大于纵向位移。

## 结束或取消手势

若起点 x 为 10，随后依次移动到 14、20，累计偏移为 10 像素。阈值为 8 时已经越过阈值。只比较最后两次位置会误以为移动了 6 像素。

父容器中途拦截时，原来的子目标会收到 `ACTION_CANCEL`。此时清除按压、拖动和长按计时状态。只有正常抬起且仍满足点击条件时才调用 `performClick()`。

## 再加一个纵向父容器

在竖向列表里放一个横向滑块。从 (0, 0) 移到 (9, 3)，阈值为 8，横向意图较明确，允许子项继续。改为 (3, 9)，父容器可以接管纵向滑动，原子项收到取消。横向滑动时子项可按需请求父级暂不拦截，结束或取消时重置判断。嵌套滚动还要约定谁消费剩余距离。

按钮防抖只能减少短时间触发次数，不能保证最后一次加载最先返回。把防抖间隔设为 300 毫秒，甲在 0 发出，乙在 500 发出，乙先完成。两次都允许发出，最后显示仍需最新请求编号校验。

## 输入又改回来，还用搜索吗

把搜索框想成三张小纸条，分别记现在显示的字、正在等的字、上次已经交付给搜索逻辑的字。连续输入时每次改动都把等待重新计时，安静满 300 毫秒才选出候选值，这叫防抖。候选值还要和上次交付的值比较，连续相同就跳过。这里假设输入流仍开启。

1. 运行 notes-android 根目录下的 `gradle :app:testDebugUnitTest --tests "*InputTest"`。打开 app/src/test/java/learn/notes 中的 InputTest.kt 和 FlowExamples.kt。测试用虚拟时间，不操作输入框。advanceTimeBy 推进时钟，runCurrent 执行正好排到当前时刻的任务。
2. 0 毫秒输入 A，200 毫秒改成 AB。到 499 毫秒仍然空，500 毫秒收到 AB。把 debounce(300) 改成 debounce(100)，第一项测试就会失败。恢复后再做下一步。
3. 已交付过 A，输入 AB，100 毫秒后又改回 A。新候选仍是 A，输出应为空。若没有任何值交付过，同样操作要交付一次 A。空字符串也可以是有效输入，示例用 null 单独表示从未交付。
4. searchTerms 先等输入安静。如果已有旧值，就先把旧值交给去重步骤，随后丢掉这条用来比较的旧记录。调整计时不能撤回已发出的请求。对已经出发的请求，另看取消或按编号忽略过期结果。

真实输入框还要处理初始值、页面解绑和监听器移除。这里的测试只检验输入选择逻辑。有限流结束时 debounce 还会交付待发的最后一个值，别把本例的等待结论直接搬到正在关闭的流上。

[Kotlin 的防抖规则](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/debounce.html) · [虚拟时间](https://developer.android.com/kotlin/coroutines/test)

## 把两次移动分别交给父子控件

按练习包 README 在专用模拟器运行 GestureTest。它在主线程上创建真实的父容器和一个子 View，从 (20, 20) 开始合成一次单指输入。两次移动后再抬手。这里固定用 8 像素做教学比较，实际界面要考虑设备的滑动阈值。

- 每步横移 9、纵移 3，子项接受按下。子项收到按下、移动、移动、抬起。
- 每步横移 3、纵移 9，父容器在第一次移动时拦截。子项收到按下和取消。接下来的移动与抬起交给父容器。
- 回到横向手势，但子项拒绝按下。它只收到按下。父容器接下这个按下，并继续收到两次移动与抬起。

把纵向判断里的 `dy > 8` 改成 `dy > 80`。原来的第二组会收到两次移动和抬起，缺了取消。先判断哪个控件拿到了最后一个事件，再决定按压状态由谁清除。这里不处理多指和嵌套滚动。

[父容器中途拦截](https://developer.android.com/develop/ui/views/touch-and-input/gestures/viewgroup)

## 延伸核对

- [ViewGroup 触摸分发](https://developer.android.com/develop/ui/views/touch-and-input/gestures/viewgroup)
