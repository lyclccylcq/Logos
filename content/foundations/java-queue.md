# Queue 接口与 ArrayDeque

## 基本原理

队列用来保存一组等待处理的元素。下一项要取出的元素在队首。Java 用 `Queue` 接口规定入队、查看和出队的操作。用 `ArrayDeque` 做普通队列时，元素从队尾加入，从队首取出，遵循先进先出（FIFO）的顺序。其他实现可以有不同的出队规则，例如 `PriorityQueue` 按优先级选择队首。

## 初始化

先导入 `java.util.Queue` 和 `java.util.ArrayDeque`，在方法里创建空队列。

```java
Queue<Integer> q = new ArrayDeque<>();
```

左边的 `Queue<Integer>` 限定队列存放整数。右边的 `new ArrayDeque<>()` 创建具体对象，编译器会推断元素类型。接口本身不能直接 `new`。

## 常用操作

`offer(x)` 把 x 放到队尾，成功时返回 `true`。**`peek()` 只看队首，`poll()` 取出并移除队首。** 按表中顺序调用，队列最左边是队首。

| 调用 | 返回值 | 执行后的队列 |
| --- | --- | --- |
| `q.offer(10)` | `true` | `[10]` |
| `q.offer(20)` | `true` | `[10, 20]` |
| `q.peek()` | `10` | `[10, 20]` |
| `q.poll()` | `10` | `[20]` |
| `q.size()` | `1` | `[20]` |
| `q.poll()` | `20` | `[]` |
| `q.isEmpty()` | `true` | `[]` |
| `q.peek()` | `null` | `[]` |
| `q.poll()` | `null` | `[]` |

`size()` 返回元素个数，`isEmpty()` 判断队列是否为空。

## 空队列怎么处理

队列为空时，`peek()` 和 `poll()` 都返回 `null`。`ArrayDeque` 不允许放入 `null`，所以可以用这个返回值判断队列已空。用 `Integer` 接收结果，判空后再转成 `int`。

如果队列为空就应当报错，查看用 `element()`，取出用 `remove()`，两者都会抛出 `NoSuchElementException`。

## 延伸核对

[Java 教程 · Queue](https://docs.oracle.com/javase/tutorial/collections/interfaces/queue.html) · [ArrayDeque 的队首与队尾操作](https://docs.oracle.com/javase/8/docs/api/java/util/ArrayDeque.html)
