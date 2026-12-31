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

## 一张文件，三组大小

按练习包 README 运行 BitmapTest。它在内存生成 400 × 300 的纯色 PNG，不读取相册。先用 `inJustDecodeBounds` 只取尺寸，确认宽高后再决定需要多大的像素数据。两次解码用同一份文件和 ARGB_8888。

| 在 API 36 练习模拟器上看的数 | 字节数 | 怎样核对 |
| --- | --- | --- |
| 压缩文件 | 574 | 直接看编码后的字节数组 |
| 原尺寸像素 | 480000 | 400 × 300 × 4 |
| 宽高各缩到四分之一 | 30000 | 100 × 75 × 4 |

两边各除以 4，像素数量就除以 16。把 `inSampleSize` 固定为 1，原来的小图用例会报“期望宽 100，实际宽 400”。在自己的设备查看 NotesLab 中的 PNG、original 和 smaller。压缩文件长度受内容和编码器影响。

实际读 `rowBytes` 看一行占几字节，`byteCount` 反映当前像素存储，`allocationByteCount` 反映为位图分配的内存，复用时后者可能更大。三项都不能代表整个进程消耗的内存。

[位图的两种大小](https://developer.android.com/reference/android/graphics/Bitmap) · [像素格式](https://developer.android.com/reference/android/graphics/Bitmap.Config)

## 三十个键选哪种表

准备同样三十个编号，其中有 2、7、10000。编号不连续，没必要先开一万个位置。先查 7，再在 2 和 7 之间插入 5。

| 容器 | 查找方式 | 多付的代价 |
| --- | --- | --- |
| `HashMap<Integer, Note>` | 散列定位到桶，再核对键 | 整数装箱、桶和条目有空间成本，扩容也有开销 |
| `ArrayMap<Integer, Note>` | 在有序散列值里二分，遇到相同散列再核对键 | 数组紧凑，整数键仍会装箱，插入可能移动元素 |
| `SparseArray<Note>` | 在有序的 int 键中二分 | 插入 5 可能要让后面的项挪位，避免了整数键装箱 |

换成字符串键后，第三种不能原样使用。再用相同的一万次操作，分别让九成是查询、九成是插入与删除。比较耗时、分配和峰值占用，报告设备和键分布。三十条只是测试输入，不能单独决定选型。

[ArrayMap 的实现取舍](https://developer.android.com/reference/android/util/ArrayMap) · [SparseArray 的整数键](https://developer.android.com/reference/android/util/SparseArray)

## 延伸核对

[Android Studio · 查看堆转储](https://developer.android.com/studio/profile/capture-heap-dump) · [Android 内存管理](https://developer.android.com/topic/performance/memory-overview)
