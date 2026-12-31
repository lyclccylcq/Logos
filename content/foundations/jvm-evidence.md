# 运行一次回收实验并定位慢线程

## 基本原理

回收后占用反映一次回收刚结束时有多少堆空间仍在使用。它不等于一定无法回收的对象总量。把相同负载的多轮低点、暂停和请求耗时放到一条时间线上，才能判断下一步该查内存还是线程。

## 在练习目录运行

程序只保留最新分配的数组。volatile 让对这个字段的写入可被其他线程观察。使用完整文件先编译，单独执行 `java -XX:+UseG1GC -Xms32m -Xmx32m -Xlog:gc Observation` 观察回收。

```java program
class Observation {
    static volatile byte[] latest;
    public static void main(String[] args) {
        for (int i = 0; i < 400; i++) latest = new byte[131072];
        System.out.println(latest.length);
    }
}
```

输出 `131072`。加日志参数时还会看到虚拟机输出。总分配超过 32 MiB，绝大多数旧数组已经没有强引用。同一时刻只需保留很少一部分。

## 读一条真实的记录

本地 Temurin 21.0.11 运行的一行如下。不同机器的时间和次数会变。

```text
[0.014s][info][gc] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 16M->1M(32M) 0.222ms
```

GC(0) 是事件编号。这里年轻代回收一次，堆占用约从 16M 降到 1M，当时堆容量 32M，暂停约 0.222 毫秒。随后两次在本机都是约 19M 降到 1M。仅凭这三行看不出低点持续抬高。把循环次数减到 4 再跑，可能只看到启动记录。

## 如果是计算占满了核心

只在自己可控的练习进程中用 `jcmd -l` 看编号，再用 `jcmd 进程号 VM.flags` 查参数、`jcmd 进程号 GC.heap_info` 查堆、`jcmd 进程号 Thread.print` 查线程。短程序可能在采集前就已结束。模拟三次快照中 worker-1 都在 parse 第 18 行运行，worker-2 一直等队列。先把系统侧高占用线程与快照的线程标识对上，再检查 parse 的循环是否前进。单次 RUNNABLE 状态不足以证明它在耗费大量 CPU。

## 总字节相同，单个数组变大

编译 notes-jvm 的 Heap.java，按 README 运行两条指定 G1 的命令，区域大小固定为 1 MiB，堆大小固定为 32 MiB。第一组分配 768 份 128 KiB 数组，第二组分配 128 份 768 KiB 数组。乘开后两组累计有效载荷都是 96 MiB，即 100663296 字节，未计对象头和对齐。

G1 对大对象有单独的分配路径。这里第二种数组明显超过了半个区域。在同一台机器的 JDK 21 中，第一组首个年轻代暂停为 Normal，第二组出现下面这条日志。

> `[0.014s][info][gc] GC(0) Pause Young (Concurrent Start) (G1 Humongous Allocation) 14M->2M(32M) 0.239ms`

方括号依次是本次运行的时间、日志级别和标签。GC(0) 标识事件。年轻代暂停发起并发周期相关工作，括号里还标注了大对象分配这个原因。堆占用从约 14M 到约 2M，当时容量约 32M，暂停约 0.239 毫秒。接下来的并发工作要看其他行，不能把这个时间当成所有工作的总时长。

## 核对等待与占用处理器

用 notes-jvm 的 Observe 及第二个终端做一次。按 README 只连接脚本自己打印的练习进程号。VM.flags 确认可用参数，GC.heap_info 查看当前内存，Thread.print 查看线程和调用位置。一次记录里 notes-reader 正在 Observe.calculate 内部等待。它会做少量计算再休眠，因此抓到正在等待完全正常。

若要判断高占用，先从系统指标确认进程、时间段与最忙的线程。按平台对应线程标识，在同一时段多次检查线程快照和热点方法，另查回收线程、锁等待与外部响应时间。保留修改前后的同一批请求，检查吞吐、慢请求比例、处理器占用和回收后占用。新方案若损害其他指标，应有退回原配置的办法。

[观察诊断输出](https://docs.oracle.com/en/java/javase/21/docs/specs/man/jcmd.html) · [G1 大对象](https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html)

大对象占用的区域和剩余空间还要结合分配与回收时机判断。只改变单个数组大小时，应同时记录总分配量和存活量，避免用一次触发原因推断泄漏。

## 延伸核对

[JDK 21 · jcmd 命令与采集代价](https://docs.oracle.com/en/java/javase/21/docs/specs/man/jcmd.html)
