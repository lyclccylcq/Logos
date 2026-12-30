# 请求结束以后，线程还记得什么

## 基本原理

线程局部值是与当前线程关联的一份数据。普通 ThreadLocal 在 OpenJDK 21 中按需创建映射，首次获取可能进行初始化。工作线程可以比一笔请求活得久，前一项工作留下的值就可能被后一项误用。

## 两次任务用同一条线程

```java snippet
ExecutorService pool = Executors.newSingleThreadExecutor();
ThreadLocal<String> who = new ThreadLocal<>();
try {
    pool.submit(() -> {
        try { who.set("A"); }
        finally { who.remove(); }
    }).get();
    System.out.println(pool.submit(who::get).get());
} finally {
    pool.shutdown();
}
```

输出 `null`。先用 get() 确认第一项正常完成，再读第二项。把 `who.remove();` 暂时改成空语句再跑，预期打印 A。实验结束后恢复清理。（需导入 `java.util.concurrent.*`）

## 画一条保留路径

普通实现中可画成“工作线程 → 映射 → 条目 → 请求值”。指向 ThreadLocal 键的引用较弱并不意味着值同时消失。即使失去键，没有及时清理的条目也可能继续保留值。把 remove 放在同一工作线程的 finally 中，让正常路径和异常路径都覆盖。可继承线程局部值是另一个机制。

## 设空与删除分开测

在 notes-threads 的 LocalValues.java 中，初始化函数每次执行就生成一个新编号。程序始终复用同一工作线程，任务逐个等待结果。

| 操作 | 观察 |
| --- | --- |
| 首次取值 | new1 |
| 设为 null 再取 | null，原来已有绑定 |
| 删除再取 | new2，触发重新初始化 |
| 上个任务留下 A | 下个任务读出 A |
| 设 B 后抛异常，仍在 finally 移除 | 看见 rejected，后一次取值得到 new3 |

只去掉 finally 里的移除，最后读到 B。演示全部使用短字符串，无须靠占满内存判断请求污染。若在已有上下文里临时替换一个值，还要根据所有权在退出时恢复原来的绑定。

## 什么时候才有机会回收

先在纸上沿强引用走。只要从仍在运行的线程能沿强引用走到请求值，就不能假定它会因键消失而立刻收回。弱引用不会单独保住对象。软引用可因内存压力而被清理。虚引用不能通过 get 重新取回对象，可以配合引用队列观察通知。这些规则都不承诺在指定毫秒内完成清理。

[引用的强弱与通知](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/package-summary.html) · [ThreadLocal 初值](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ThreadLocal.html#initialValue())

## 延伸核对

[ThreadLocal](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ThreadLocal.html) · [OpenJDK 21u 实现](https://github.com/openjdk/jdk21u/blob/master/src/java.base/share/classes/java/lang/ThreadLocal.java)
