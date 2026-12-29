# 互斥锁与 CAS

## 基本原理

临界区是一段需要协调访问的代码。互斥锁让持有同一把锁的线程轮流执行临界区。CAS（比较并交换）把比较当前值和按条件更新合成一个原子操作。

## 给临界区加锁

在共享对象上定义 `private final Object lock = new Object();`。用 `synchronized (lock) { count++; }` 保护更新。所有参与读写的线程必须遵守同一套加锁规则。离开同步块时会自动释放监视器。

使用 `java.util.concurrent.locks.ReentrantLock` 时，先创建一把共享锁。调用 `lock.lock()` 后把临界区放入 `try`，并在 `finally` 中调用 `lock.unlock()`。需要尝试获取而不一直等待时可以用 `tryLock()`，只有成功获取才释放。

## 比较并交换

```java snippet
AtomicInteger n = new AtomicInteger(2);
boolean first = n.compareAndSet(2, 3);
boolean second = n.compareAndSet(2, 4);
System.out.println(first + " " + second + " " + n.get());
```

输出 `true false 3`。第一次期望值匹配，第二次仍期望 2，实际已是 3，所以更新失败。（需导入 `java.util.concurrent.atomic.*`）

重试时先重新读取当前值，再重新计算新值。单个计数器直接用 `incrementAndGet()` 即可。多个字段必须一起检查和更新时，用同一把锁覆盖整个过程。

## 延伸核对

[Java 并发工具](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html) · [Object.wait 规则](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html#wait())
