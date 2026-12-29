# 主线程卡顿、慢帧与 ANR

## 基本原理

主线程处理输入、生命周期回调和许多界面更新。帧未能赶上显示截止时间时可能出现卡顿。ANR 是系统认为应用未及时响应某类事件，具体条件取决于事件类型和系统环境。

## 计算刷新间隔

用 `1000 / 刷新率` 估算每次刷新之间的毫秒数。60 Hz 约为 16.7 毫秒，120 Hz 约为 8.3 毫秒。应用还要与渲染和显示流程配合，可用时间不一定等于整个间隔。少量慢帧也不足以推断发生了 ANR。

## 查看系统跟踪

1. 记录设备、刷新率、构建版本和能复现问题的操作。把触摸输入、主线程处理、渲染和帧提交放到同一条时间线上。
2. 用系统跟踪检查主线程是持续计算、等待调度，还是在等锁、磁盘或 Binder 返回。排队等待也会计入用户感受到的耗时。
3. 遇到 ANR，先看触发类型和相关线程栈，再沿等待关系找持锁者或被调用进程。过晚采集到的空闲栈可能已错过故障现场。
4. 在同一设备和输入下重复验证，比较慢帧比例、长耗时区间和输入响应时间。

## 延伸核对

- [诊断不同类型的 ANR](https://developer.android.com/topic/performance/anrs/diagnose-and-fix-anrs)
- [确认无响应线程](https://developer.android.com/topic/performance/anrs/find-unresponsive-thread)
- [慢帧诊断](https://developer.android.com/topic/performance/vitals/render)
- [系统跟踪](https://developer.android.com/topic/performance/tracing)
- [检查堆转储](https://developer.android.com/studio/profile/memory-profiler)
