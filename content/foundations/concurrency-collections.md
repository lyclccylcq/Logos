# 共享列表与并发映射的复合操作

## 基本原理

复合操作由多次读取、判断和写入组成。即使每一步单独安全，别的线程仍可能在两步之间插入动作。先写清要维护的条件，再选择合适的并发工具。

## 共享一个列表

ArrayList 与 LinkedList 自身都不为任意并发修改提供同步。Vector 的许多方法带同步，仍需保护“检查后追加”这类组合。Collections.synchronizedList 可以包装已有列表，遍历时按约定在同一个包装对象上同步。只读很多、写入很少时，CopyOnWriteArrayList 用复制数组换得快照式遍历，已有迭代器看不到后来插入的项目。频繁写入要考虑复制成本。

## 一次完成一个键的更新

```java snippet
ConcurrentHashMap<String, Integer> count = new ConcurrentHashMap<>();
count.merge("A", 1, Integer::sum);
count.merge("A", 1, Integer::sum);
System.out.println(count.get("A"));
```

输出 `2`。第一次缺少键时使用 1，第二次用求和函数合并旧值和新值。这里只演示确定的结果，并发保证要读接口约定。ConcurrentHashMap 允许读取与许多更新并行，避免对每个操作都锁住整张表。碰到同一热点键仍可能竞争。不要把旧版本的固定分段写成所有实现的保证。（需导入 `java.util.concurrent.*`）

## 用同一份数据对比两种计数

运行 notes-threads 的 Totals.java。两个任务同时给 A 加一次。先在各自读到默认值 0 后等对方读完，再分别 put，两个 1 覆盖成一个 1。换另一张表，直接用同一个键 merge，第一次写 1，第二次合到 2。最终输出 separate 1 merged 2 updates 2。

最后一项是 LongAdder 的统计。它在争用时可以分散更新，等两项工作都结束再 sum，能得到准确总数。写入尚在进行时，不能把一次 sum 当成同一瞬间的完整快照。给每一笔分配唯一递增编号时，可先考虑 AtomicLong 的一次递增取值，还要限定进程、初值和溢出条件。只有对相同任务实测才能比较开销。

分段保护是把独立更新分给不同的锁。若所有请求都改同一键，仍会集中竞争。OpenJDK 的实现会演进，JDK 21 的 ConcurrentHashMap 不能靠固定数目的 Segment 来概括。用 merge 或 compute 时要看具体映射类对同一键的原子性承诺。

[LongAdder 的合计](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/LongAdder.html#sum()) · [OpenJDK 21u 映射实现](https://github.com/openjdk/jdk21u/blob/master/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java)

## 延伸核对

[ConcurrentHashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html) · [CopyOnWriteArrayList](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CopyOnWriteArrayList.html)
