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

## 延伸核对

- [ViewGroup 触摸分发](https://developer.android.com/develop/ui/views/touch-and-input/gestures/viewgroup)
