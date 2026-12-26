# Queue 接口与 ArrayDeque

## 队首、队尾与先进先出

**小案例 · offer 入队**　一个空的 ArrayDeque 作为队列，依次 offer “甲”和“乙”。返回值都为 true，队首仍是甲，第二项排在尾部。

**小案例 · 先进先出**　1 号先到，2 号随后。

```java snippet
Queue<Integer> line = new ArrayDeque<>();
line.offer(1); line.offer(2);
System.out.println(line.poll() + " " + line.poll());
```

输出 `1 2`。这个队列从队尾接收、从队首取走，先到的先出。（需导入 `java.util.*`）

**小案例 · 优先队列**　按整数自然顺序的 PriorityQueue 先放 8，再放 2。第一次 poll 会得到 2，因为这里先看优先顺序，不能从 Queue 接口推断必定先到先出。

**回到打包台**　收银员把三本书依次交给打包台。小票需要保留，打包台却希望每完成一本，就把这本从待办清单里拿掉。任务有先来后到的顺序，下一次只处理队首。这种按顺序等待处理的结构叫队列。

先把 `A17`、`B04` 两本书排好。A17 在队首，B04 在队尾。再送来一本 A17，就排在 B04 后面。即使书号相同，也有两份打包任务。先进入的先取走，这种策略称为先进先出（FIFO）。

`Queue` 约定了入队、查看和取出等操作，具体取出顺序由实现决定。本例用 `ArrayDeque`，它允许操作两端。将它当作普通 Queue 使用时，从尾部加入、从头部取走。若换成按优先级出队的 PriorityQueue，就不能按到达顺序推断队首。

## 查看与取出有什么区别

**小案例 · peek 查看**　只看第一张票。

```java snippet
Queue<Integer> q = new ArrayDeque<>();
q.offer(7);
System.out.println(q.peek() + " " + q.size());
```

输出 `7 1`。看完票还在队列里。（需导入 `java.util.*`）

**小案例 · poll 取出**　真正办完一个号码。

```java snippet
Queue<Integer> q = new ArrayDeque<>();
q.offer(7);
System.out.println(q.poll() + " " + q.size());
```

输出 `7 0`。队首元素已经离开队列。（需导入 `java.util.*`）

**小案例 · 空队列**　对空 ArrayDeque 执行 poll 会得到 null，调用无参 remove 则抛 NoSuchElementException。ArrayDeque 不接收 null 元素，空队列信号不会与合法元素混淆。

**小案例 · 查看与取出对照**　托盘里只有一块糖。

```java snippet
Queue<String> tray = new ArrayDeque<>();
tray.offer("糖");
System.out.println(tray.peek() + " " + tray.poll() + " " + tray.peek());
```

输出 `糖 糖 null`。peek 留下了糖，poll 才把糖拿走，最后看见空队列。（需导入 `java.util.*`）

**回到待办清单**　打包员要先看队首书号，打包完成再移除，避免把尚未处理的书划掉。

保存为 `Packing.java`，运行 `javac Packing.java` 和 `java Packing`。先观察同一本书为什么会被打印两次。

```java
import java.util.ArrayDeque;
import java.util.Queue;

public class Packing {
    public static void main(String[] args) {
        Queue<String> pending = new ArrayDeque<>();
        pending.offer("A17");
        pending.offer("B04");
        pending.offer("A17");
        System.out.println(pending.peek());
        System.out.println(pending.poll());
        System.out.println(pending.size());
        while (!pending.isEmpty()) {
            System.out.println(pending.poll());
        }
        System.out.println(pending.poll());
    }
}
```

| 操作 | 结果 | 未完成任务，从队首到队尾 |
| --- | --- | --- |
| 三次 offer | 依次加入 | A17、B04、A17 |
| peek | 看到 A17 | A17、B04、A17 |
| poll | 取走 A17 | B04、A17 |
| size | 2 | B04、A17 |

循环随后输出 B04 和 A17。结束后再次调用 `poll()`，最后一行打印 `null`，说明队列已空。ArrayDeque 不接受空元素，所以这个信号不会和真正的任务相混淆。若改用无参数的 `remove()`，空队列时会抛出异常。选择哪种方式，取决于当前是否允许暂时没有任务。

## 自检与推演

**把循环里的 poll 换成 peek，循环会结束吗？** 队首一直是 B04，队列的大小也一直是 2，循环无法前进。若只想核对任务清单又不想消耗它，需要另外记录遍历到了哪里。下一课看迭代器如何保存这个位置。

## 延伸核对

[Java 教程 · Queue](https://docs.oracle.com/javase/tutorial/collections/interfaces/queue.html) · [ArrayDeque 的队首与队尾操作](https://docs.oracle.com/javase/8/docs/api/java/util/ArrayDeque.html)
