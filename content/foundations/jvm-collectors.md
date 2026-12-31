# 暂停、吞吐与收集器选择

## 基本原理

暂停影响某次请求的等待时间，吞吐反映一段时间里完成多少工作。并行是多个回收线程一起工作，并发强调回收与业务有机会同时前进。一个收集器可以在不同阶段采用不同方式。

## 按目标读记录

以 HotSpot 21 为例。Serial 适合作为简单的单线程回收参照，Parallel 用多个线程完成部分回收工作，关注吞吐。G1 把堆分成区域，并发标记后可选择部分区域集中疏散。年轻代暂停和包含部分老年代区域的混合回收要分开看。停顿目标是调度目标，无法保证每次都达标。

ZGC 将大量工作放在并发阶段以控制暂停，仍要给应用分配和并发回收留出处理器与内存余量。JDK 21 提供可选的分代 ZGC。旧文中的 CMS 及收集器组合要先核对版本，不能把不同年代的搭配同时套在当前 JDK 上。

## 给一组可比较的条件

固定同一版本、堆限制、请求回放和预热方式。每组记下每秒完成量、最长暂停、请求耗时从小到大排在 99% 处的值和回收后占用。批处理可更重视完成时间，交互服务需要关注慢请求。先确认慢请求和暂停时间重合，再一次只改一个条件。不能由进程启动时一个参数推断整体效果。

## 把代、区域和暂停分开画

画十六个相同大小的格子代表 G1 的区域。先涂三个作为新对象常进入的 Eden，一个存放部分年轻幸存对象，若干个作为老年代，其余留空。不同角色的区域无需连续，后续各类区域数量也能改变。这只是示意图，不存在适用于 JDK 11 以后所有收集器的统一比例。

年轻代回收暂停中，会把选中区域的活对象疏散到其他区域。仍存活的对象可能留在年轻代或晋升。并发标记帮助估算老年代区域的存活情况。混合回收在年轻区域之外还可选部分老年代区域。卡表和记忆集等信息帮助找到跨区域引用，避免只看到从区域内部出发的引用。存活量高时，复制与预留空间的压力都更大。

Partial 一般指本次只涉及部分堆区域，Full 一般指涉及全堆的回收，具体事件以收集器和日志为准。STW 说的是应用线程暂停，年轻代回收也可能暂停。并发工作和局部短暂停顿可以出现在同一轮里。不能从一次暂停推出发生了 Full GC。

## 在同一份短程序上更换收集器

按 notes-jvm 说明编译 Heap.java。用 `java -XX:+UseSerialGC -Xms32m -Xmx32m -Xlog:gc Heap` 观察第一行。再把 UseSerialGC 换成 UseParallelGC。一次 HotSpot 21 实验里分别出现 Using Serial 和 Using Parallel，最后的数组长度都是 131072。前者倾向用单个回收线程，后者利用并行工作关注吞吐。选择当前收集器时也要核对它对各代实际采取的方案，不要照抄历史组合。

ZGC 让大量标记和移动工作与应用并发。可把带额外状态信息的引用想成附有处理标记的位置记录。读取时，屏障代码可检查引用是否需要修正，让应用在对象移动期间仍能取得正确位置。分代方案还通过写入屏障等机制跟踪跨代引用。减少暂停需要付出处理器、记录与预留空间等成本。

选择支持相应选项的平台，在 JDK 21 运行 `java -XX:+UseZGC -XX:+ZGenerational -Xms64m -Xmx64m -Xlog:gc Heap`。本地一次输出包含 Minor Collection 和 Major Collection。这里堆上限不同，只验证选项和程序结果。并发周期耗时也不能直接当成一次应用暂停来比较。

[G1 的区域与回收阶段](https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html) · [JDK 21 可用收集器](https://docs.oracle.com/en/java/javase/21/gctuning/available-collectors.html) · [分代 ZGC](https://openjdk.org/jeps/439)

## 读旧版搭配时先写版本

读 HotSpot 8 资料时，经常把年轻代的处理方式和老年代的处理方式配成一组。串行方案常写 Serial 与 Serial Old。并行吞吐方案常写 Parallel Scavenge 与 Parallel Old。旧的 CMS 面向老年代并发标记清扫，常与年轻代的 ParNew 配合。年轻代停顿和并发周期中的停顿都可能影响请求。

这张历史对照用于读材料，不用拿来给 JDK 21 选启动参数。CMS 已在 JDK 14 移除。G1 对多个区域统一安排工作，不能把它当成只管某一代、随意与上述另一半配对的插件。优先检查实际版本能选哪些收集器和日志中真正启用的名称。

[JDK 8 收集器](https://docs.oracle.com/javase/8/docs/technotes/guides/vm/gctuning/collectors.html) · [旧版 CMS](https://docs.oracle.com/javase/8/docs/technotes/guides/vm/gctuning/cms.html) · [JDK 14 移除项](https://docs.oracle.com/en/java/javase/14/migrate/index.html)

## 延伸核对

[G1 的阶段与回收集合](https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html) · [JEP 439 · 分代 ZGC](https://openjdk.org/jeps/439)
