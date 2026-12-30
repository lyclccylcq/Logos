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

## 延伸核对

[ThreadLocal](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ThreadLocal.html) · [OpenJDK 21u 实现](https://github.com/openjdk/jdk21u/blob/master/src/java.base/share/classes/java/lang/ThreadLocal.java)
