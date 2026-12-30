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

## 延伸核对

- [ViewGroup 触摸分发](https://developer.android.com/develop/ui/views/touch-and-input/gestures/viewgroup)
