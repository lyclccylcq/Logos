# JVM 内存故障排查

## 基本原理

内存不足表示某次分配无法满足，内存泄漏表示已经无用的对象仍被持有。一次内存峰值不能证明泄漏。排查时要先分清 JVM 栈、Java 堆和堆外内存。

## 从报错确定范围

| 现象 | 优先检查 |
| --- | --- |
| `StackOverflowError` | 栈里是否有大量重复的方法，递归能否退出 |
| `OutOfMemoryError: Java heap space` | 堆上限、单次分配大小、回收后存活量 |
| `OutOfMemoryError: Metaspace` | 加载的类和仍存活的类加载器 |
| 进程内存增长，堆比较稳定 | 直接缓冲区、线程数与栈空间、本地库分配 |

## 追踪存活对象

用相同输入重复操作，记录每轮回收后的堆占用。若持续增长，在可控环境中比较两份堆快照的对象数量和保留大小，沿引用追溯到 GC Roots。

例如 `静态集合 → 监听器 → 已关闭页面` 表明集合仍保留页面。解除注册后，重复相同操作，检查旧对象数量是否趋于稳定。保留复现步骤、JDK 版本、堆配置和观测时间，方便复查。

## 延伸核对

[Java 故障排查：内存泄漏](https://docs.oracle.com/en/java/javase/25/troubleshoot/troubleshooting-memory-leaks.html) · [jcmd 工具](https://docs.oracle.com/en/java/javase/25/docs/specs/man/jcmd.html)
