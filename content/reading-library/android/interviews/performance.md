# ANR、慢帧、启动与内存排查

## 1. ANR 的主线程栈停在 nativePollOnce，下一步查什么？

先读系统记录的原因和发生时间，再看抓栈时间与进程标识。nativePollOnce 经常意味着采样当下循环在等待消息。应用可能已恢复，也可能系统在等另一个线程的工作。仅凭这一个栈顶，既不能把等待函数判为根因，也不能断言故障不存在。

若是输入分发超时，先确认是否有可接收输入的焦点窗口，再对齐主线程处理输入、窗口建立和调度的时间线。若是广播超时，检查接收进程是否经历冷启动、onReceive 在哪条线程执行、goAsync 后续工作是否排队或忘记 finish。主线程空闲和后台接收任务没结束可以同时成立。

| 证据 | 可进一步检查 |
| --- | --- |
| 主线程正在执行一段长计算 | 方法追踪、数据规模与调用次数 |
| 处于锁等待 | 锁拥有者及其等待的资源 |
| 停在同步 Binder 调用 | 对端进程、线程池和事务耗时 |
| 处于就绪状态却很少执行 | CPU 竞争、系统负载与调度 |

### 追问 · 线上只有一份延迟栈，怎么给出结论？

把已知和未知明确分开。能确认的是系统报告的类型和取样时状态。缺少故障时段的证据，就先按相同设备、版本和操作寻找同类报告，再在隔离环境补时间线。不要把一次猜测写成已修复的故障。

核对依据　[ANR 诊断](https://developer.android.com/topic/performance/anrs/diagnose-and-fix-anrs) · [查找无响应线程](https://developer.android.com/topic/performance/anrs/find-unresponsive-thread) · [系统跟踪](https://developer.android.com/topic/performance/tracing)

## 2. 工作线程持锁读文件导致主线程等待，如何修复并证明没有引入竞态？

把持锁区的目标重新写成“在一致的版本上提交结果”。如果锁内既读文件又解析又更新集合，主线程即便只想取一个计数也要等待整段 I/O。直接删除锁则可能让读者看到一半旧数据一半新数据。

一种方式是先持锁取不可变输入与当前版本，放锁后读取和解析，最后持锁检查版本。如果期间用户已经切换账号或产生新编辑，就丢弃旧结果或按业务规则合并。以下展示提交边界。调用方在锁外完成了昂贵工作，且所有写入都使用同一把锁和版本规则。

```kotlin
data class Snapshot(val revision: Long, val rows: List<String>)

class Cache {
    private var current = Snapshot(0, emptyList())

    @Synchronized fun read() = current

    @Synchronized fun publish(base: Long, next: List<String>): Boolean {
        if (current.revision != base) return false
        current = Snapshot(base + 1, next)
        return true
    }
}
```

这里要求 next 交付后不可变且没有外部修改。若无法保证，就在锁外构造独立快照，并保证读取方不会通过可变别名修改它。

### 追问 · 怎么验证修复？

用可控的阻塞点停住旧读取，先提交新结果，再放行旧读取。断言 UI 读当前快照不必等待文件，旧版本提交返回 false。用实际设备跟踪持锁区长度、主线程等待和相同操作的高分位响应时间。若冲突频繁，还要定义有界重试或重新合并方式。

核对依据　[ANR 诊断](https://developer.android.com/topic/performance/anrs/diagnose-and-fix-anrs) · [系统跟踪](https://developer.android.com/topic/performance/tracing) · [进程与线程](https://developer.android.com/guide/components/processes-and-threads)

## 3. 列表滑动卡顿，主线程每次绑定只花 2 毫秒，问题可能在哪？

先问同一帧里有多少次绑定。教学例子中，6 个新项各用 2 毫秒，合计已有 12 毫秒。若还需 5 毫秒测量布局，在 60 Hz 下单看串行工作就已超过约 16.67 毫秒的显示间隔。不同阶段可能流水执行，最终仍要看实际帧截止时间。平均一次耗时不能代替一帧的总成本。

用固定设备、固定数据和可重复的滑动操作采集系统跟踪。标出慢帧，区分主线程布局或绑定、RenderThread、GPU 工作以及等待调度的时间。图片解码若发生在后台，还要检查完成回调是否同时涌向主线程、纹理上传是否集中、短期分配是否造成回收压力。

### 追问 · 加大缓存和关闭动画哪个更有效？

取决于证据。大量新建 holder 时可以检查视图类型和复用池。频繁全量刷新时先检查数据差分。动画提交过多时再隔离动画成本。每次只改变一项，用相同操作比较帧超期分布、内存峰值和滚动后的内容正确性。缓存换来的流畅度若伴随内存压力，应把代价一起报告。

核对依据　[慢帧诊断](https://developer.android.com/topic/performance/vitals/render) · [系统跟踪](https://developer.android.com/topic/performance/tracing) · [Macrobenchmark 指标](https://developer.android.com/topic/performance/benchmarking/macrobenchmark-metrics) · [RecyclerView API](https://developer.android.com/reference/androidx/recyclerview/widget/RecyclerView)

## 4. 冷启动更快了，为什么用户仍然觉得慢？

先区分首次显示时间 TTID 和完全显示时间 TTFD。前者强调应用第一帧出现，后者还取决于应用何时报告主要内容已经可用。闪屏或骨架屏可能很早出现，列表仍在等待数据。若没有在合理位置报告完成，就不能从一个好看的首帧数字推断业务体验。

例如旧版本首帧 600 毫秒，列表可交互 950 毫秒。新版本首帧 390 毫秒，列表可交互 1200 毫秒。首帧提前 210 毫秒，真正可用却晚了 250 毫秒。检查是否把原来可并行的初始化串到首帧之后，或把大量回调安排到第一次触摸前。

### 追问 · 怎么设计启动基准？

定义可交互的具体条件，例如本地最近笔记已展示，用户可打开第一条。把 reportFullyDrawn 或相应报告机制接到该状态。用接近发布配置的产物跑 Macrobenchmark，固定设备、数据、编译状态和网络条件，分开冷、温、热启动。多次重复并保留分布与跟踪。对比基准配置文件时也保持业务代码和操作一致，确认没有把首次使用与已预热混在一起。

核对依据　[启动时间](https://developer.android.com/topic/performance/vitals/launch-time) · [Macrobenchmark](https://developer.android.com/topic/performance/benchmarking/macrobenchmark-overview) · [基准配置文件](https://developer.android.com/topic/performance/baselineprofiles/overview) · [Macrobenchmark 指标](https://developer.android.com/topic/performance/benchmarking/macrobenchmark-metrics)

## 5. 一张 4000 × 3000 的照片为什么能让小列表内存陡升？

先分清压缩文件大小和解码后的像素存储。假设解码后宽 4000、高 3000，每像素 4 字节，忽略行对齐、额外缓冲和颜色转换，那么像素数据约为 48,000,000 字节，即 45.8 MiB。列表里同时保留四张类似原图，光这部分就接近 183 MiB。磁盘上 JPEG 只有几百 KB 不能说明解码后也很小。

如果缩略图实际需要 400 × 300 像素，按照相同像素格式理想占用约为 480,000 字节。先读取尺寸或让加载库知道目标大小，再按合适采样和变换解码。若先完整解码再缩放，高峰时可能同时保留原图和新图。

### 追问 · 磁盘缓存命中，为什么还会卡顿和 OOM？

磁盘缓存可能保存的是原始压缩数据，命中仍可能需要解码、变换与上传。缓存键是否包含目标尺寸和变换也会影响复用。检查并发解码数量、可见与预取范围、已回收视图的旧请求，以及内存缓存和活跃资源。真实占用还受像素格式、复用分配和硬件资源影响，应配合实际内存工具验证。

核对依据　[大图采样](https://developer.android.com/topic/performance/graphics/load-bitmap) · [Glide 4 缓存](https://bumptech.github.io/glide/doc/caching.html) · [内存管理](https://developer.android.com/topic/performance/memory)

## 6. 内存抖动、泄漏和合理缓存怎样区分？

连续进出编辑页，内存曲线先上升再波动。先固定数据、图片大小和操作次数，分开统计短时间分配量、回收后的近似存活基线、旧页面实例数和缓存项数量。锯齿形状本身无法证明存在泄漏。

频繁生成临时字符串、位图或中间列表可能使分配很高，回收后基线却大致稳定。缓存预热也会提高基线，但达到容量后应趋于稳定，有可以说明的淘汰策略。若每次退出都额外保留一棵旧视图，重点检查本应结束的对象为什么仍能从存活根对象到达。

一条典型路径是应用单例持有监听器集合，监听器闭包捕获 Fragment 的旧 binding，binding 又指向整个旧视图树。修复动作应落在负责注册的所有者上，配对注销并清除引用。仅仅把某一个字段改成弱引用并不能切断其他强引用路径。

### 追问 · 堆里还有一个旧 Activity，就能判泄漏吗？

先看动画、排队任务和测试工具是否临时持有它。等合理的生命周期收尾完成，重复同一操作并对照引用路径与数量。有些内存分配位于原生层或图形资源中，Java 堆稳定也不能直接排除其他增长。

核对依据　[内存管理](https://developer.android.com/topic/performance/memory) · [堆转储](https://developer.android.com/studio/profile/memory-profiler) · [Glide 目标与取消](https://bumptech.github.io/glide/doc/targets.html) · [生命周期与协程](https://developer.android.com/topic/libraries/architecture/coroutines)

## 7. 只有几十条数据，应该用 HashMap、ArrayMap 还是 SparseArray？

把键的类型、记录数量、读写比例和生命周期写下来。假设记录有 40 个，键是离散的整数 ID，页面频繁打开，绑定时查询很多次，更新却很少。直接分配“最大 ID 加一”个元素可能极其浪费，因为 ID 之间可以相隔很远。

SparseArray 用整数键定位对象，避免把整数键逐个装箱。它按有序键做二分查找，插入可能移动数组。删除会留下延迟清理的空间，压缩时机也会影响观测。ArrayMap 支持对象键，用连续数组保存哈希值和键值对，找到相同哈希的范围后还要判断实际键是否相等。两者都能在一些小集合场景减少额外分配。

HashMap 在哈希分布合理时通常能提供平均常数时间的查找和插入，代价包含桶、条目和可能的装箱。对频繁插入的大集合，节约一点常驻内存未必抵得过数组移动的时间。容器选择也不能解决并发写入的正确性问题。

### 追问 · 怎么做一个不会偏袒某种实现的比较？

用同一组键和值生成三份数据，覆盖命中、缺失、顺序插入、乱序增删、删除后再遍历。分别用几十条和数千条测量。在同一设备、相同构建和预热条件下，比较分配量、峰值内存和操作时间分布，并验证查询结果完全相同。若值本身是大图，先测容器开销占总内存多少，别把图像缓存问题误判成映射结构问题。

核对依据　[SparseArray](https://developer.android.com/reference/android/util/SparseArray) · [ArrayMap](https://developer.android.com/reference/android/util/ArrayMap) · [HashMap](https://developer.android.com/reference/java/util/HashMap) · [基准测试](https://developer.android.com/topic/performance/benchmarking/macrobenchmark-overview)
