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

## 旧值回来了，旧请求还能通过吗

想象借阅登记。甲记下指针指向 A，乙先切到 B，再切回同一个 A。甲拿原来的 A 作比较，当前对象确实相同，普通引用 CAS 就可能通过。若业务要求“从来没有变化过”，只看最终值会漏掉中间两次改动。这叫 ABA 问题。

运行 notes-threads 的 Version.java。用一条线程按顺序重演这个交错，避免靠运气等竞争。第一轮只比对象，第二轮同时比对象和版本号。两次改动过后当前版本是 2。

| 尝试 | 期望 | 结果 |
| --- | --- | --- |
| 普通引用 | A | plain true |
| 带版本，仍拿旧票 | A 与 0 | stale false |
| 带版本，按新状态重新决定 | A 与 2 | fresh true |

这里比较的是同一个对象，内容相等的两个不同对象不能随便替换。版本要在每次有效变更时一起更新，还要考虑编号复用。一条强 compareAndSet 可以返回失败，是否重试看调用代码。忙等重试会占用处理器。不要把发通知等外部动作放到可能重复计算的函数中。

## 需要同时改两项时

一张表单有金额和状态两个字段。两个原子变量各改一次，中途仍可能读到新金额配旧状态。可以把它们装在不再修改的同一份记录中，读方一次取出这份记录，写方创建新记录并用一次引用比较更新。失败时重新读取条件。直接修改旧对象内部的金额，再尝试替换引用，第一步已经让其他持有人看见修改。

[原子引用](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicReference.html) · [带版本的引用](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicStampedReference.html)

## 延伸核对

[Java 并发工具](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html) · [Object.wait 规则](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html#wait())
