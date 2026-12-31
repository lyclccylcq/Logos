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

## 给一份可以判读的现场

以下为刻意简化的练习记录，数字是同一时间轴的毫秒。屏幕为 120 Hz，理想刷新间隔约 8.33 毫秒。

| 区间 | 线程 | 观测 |
| --- | --- | --- |
| 0 到 3 | 主线程 | 处理滚动 |
| 3 到 15 | 主线程 | 绑定 6 个条目，每个约 2 毫秒 |
| 15 到 31 | 主线程 | 等待仓库锁 |
| 13 到 31 | 工作线程 | 持有该锁并等待磁盘 |
| 31 到 34 | 主线程 | 准备绘制 |

一次绑定只用 2 毫秒，六次累计就有 12。锁等待和工作线程持锁时间发生重叠，不可再相加。先减少主线程重复工作，把慢磁盘操作移出临界区，再对比慢帧分布与结果正确性。这段记录提示卡顿风险，单凭它不能诊断 ANR。

输入分发无响应的栈里若只看到 `nativePollOnce`，抓取时主线程可能已在等下一条消息。设跟踪里 12 时 00 分 06 秒已经解锁，08 秒才抓栈。后来的空闲解释不了先前谁在等谁，不能据此判定轮询导致超时。先核对事件类型、超时窗口、采样时刻，再查同一窗口的锁持有者、Binder 对端与线程调度。若没有现场信息，保留未知，按相同步骤重新跟踪。[不同 ANR 的取证方法](https://developer.android.com/topic/performance/anrs/diagnose-and-fix-anrs)

启动优化还要一起记录首帧、真正可用时间、错误和无响应率，别把重工作挪到用户第一次操作时。

[无响应问题](https://developer.android.com/topic/performance/issues/anr) · [慢帧](https://developer.android.com/topic/performance/issues/render)

## 延伸核对

- [诊断不同类型的 ANR](https://developer.android.com/topic/performance/anrs/diagnose-and-fix-anrs)
- [确认无响应线程](https://developer.android.com/topic/performance/anrs/find-unresponsive-thread)
- [慢帧诊断](https://developer.android.com/topic/performance/vitals/render)
- [系统跟踪](https://developer.android.com/topic/performance/tracing)
- [检查堆转储](https://developer.android.com/studio/profile/memory-profiler)
