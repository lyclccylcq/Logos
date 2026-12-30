# Android 页面引用与内存泄漏

## 基本原理

内存泄漏是已经用不到的对象仍被引用，因而无法释放内存。页面销毁以后，若长期存活的对象仍通过强引用持有页面，垃圾回收器就不能释放它。短时间创建大量对象、保留有上限的缓存、持续保留无用对象，三者的内存表现可能不同。

## 查找保留路径

在相同环境下多次进入并退出页面，等相关任务结束，比较回收后的旧页面实例数。用堆快照查看对象到 GC Roots 的强引用路径。

例如 `单例 → 监听器列表 → 回调 → 旧 Activity`。单例仍在使用，回调又捕获页面，所以即使用户已经离开，旧页面仍然可达。

## 解除引用并验证

- 注册监听器时保留引用，在对应的生命周期结束时用同一个监听器解除注册。
- Fragment 在 `onDestroyView` 清除旧视图绑定。需要跟随视图停止的协程绑定到视图生命周期。
- 用 `Handler.removeCallbacks` 撤销不再需要的待执行回调。运行中的工作要按其取消机制处理。

重复相同的进出操作，检查原保留路径是否消失、旧实例数量是否趋于稳定。若仍持续增加，继续查看其他引用路径。进程占用没有立刻下降并不能单独证明泄漏。

## 一张照片需要多少空间

假定解码为没有额外行填充的 ARGB_8888，每像素 4 字节。4000 × 3000 × 4 等于 48000000 字节，约 45.8 MiB。目标若只要 1000 × 750，按需采样后理论像素内存约 2.86 MiB。文件压缩后只有几百 KB 也不能据此推断解码内存。

用 Runtime.maxMemory 等了解托管堆的上界，再对照实际堆占用、原生分配和图形资源。ActivityManager 给出的内存等级是参考，不能承诺某次分配成功。反复创建短命对象会增加回收压力。缓存应有容量上限和淘汰策略，稳定保留与持续增长要区别分析。

小规模整数键映射可比较 SparseArray 与需要装箱的 HashMap，通用小表也可测 ArrayMap。节省对象开销有时会换来插入和移动成本。拿真实规模、读写比例和设备测耗时与内存，再选。

[按尺寸加载图片](https://developer.android.com/topic/performance/graphics/load-bitmap) · [内存概览](https://developer.android.com/topic/performance/memory-overview)

## 延伸核对

[Android Studio · 查看堆转储](https://developer.android.com/studio/profile/capture-heap-dump) · [Android 内存管理](https://developer.android.com/topic/performance/memory-overview)
