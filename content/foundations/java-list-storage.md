# ArrayList 与 LinkedList 的存储方式

## 基本原理

**列表**是一组按位置排列的元素。`ArrayList` 和 `LinkedList` 都是 Java 的列表实现，区别在于它们怎样保存元素的先后顺序。

**动态数组**用连续编号的位置保存元素。`ArrayList` 在内部数组中按下标存放元素引用，容量不足时会换用更大的数组。

**链表**把一个个节点连接起来。每个**节点**保存一个元素，以及指向相邻节点的引用。第一个叫头节点，最后一个叫尾节点。节点在内存中无需连续存放。

- 单向链表的节点只记录下一个节点，从头向后走。
- 双向链表的节点同时记录上一个和下一个节点。Java 的 `LinkedList` 是双向链表，列表对象保存着头、尾节点的引用。

`A ⇄ B ⇄ C` 表示三个节点。从 B 沿 `prev` 能找到 A，沿 `next` 能找到 C。在 A 和 B 之间插入节点，只需把相邻引用接到新节点上。数组则要把 B 及后续元素往后移。

## 初始化

导入 `java.util.LinkedList`，创建一条空链表。Java 会在添加元素时创建节点。

```java
LinkedList<Integer> list = new LinkedList<>();
```

只需要按下标操作的列表时，也可用 `ArrayList<Integer> list = new ArrayList<>();`，导入 `java.util.ArrayList`。

## 常用操作

两种列表都支持 `add(x)` 追加、`get(i)` 读取、`set(i, x)` 替换和 `remove(i)` 按下标删除。`LinkedList` 还提供专门操作两端的方法。下表左边是链表头部。

| 调用 | 返回值 | 执行后的链表 |
| --- | --- | --- |
| `list.addLast(2)` | 无 | `[2]` |
| `list.addFirst(1)` | 无 | `[1, 2]` |
| `list.size()` | `2` | `[1, 2]` |
| `list.peekFirst()` | `1` | `[1, 2]` |
| `list.peekLast()` | `2` | `[1, 2]` |
| `list.pollFirst()` | `1` | `[2]` |
| `list.pollLast()` | `2` | `[]` |
| `list.isEmpty()` | `true` | `[]` |

`First` 指头部，`Last` 指尾部。`peek` 只查看，`poll` 取出并删除，空链表上这两组方法都返回 `null`。

## 怎么选

经常按下标读取时，`ArrayList` 可以直接定位。末尾追加通常只写一个位置，偶尔扩容需要复制已有元素。把扩容开销分到多次追加上，每次追加的均摊代价是常数。`LinkedList` 要从较近的一端沿节点逐个查找，适合直接在两端增删。按下标在中间插入时，链表也要先找到位置。遍历链表用增强 `for` 或迭代器，避免反复从两端查找。

## 旧代码中的 Vector

Vector 和 ArrayList 都能按下标直接读写，底层都使用可增长的数组。Vector 的许多方法带同步，ArrayList 默认不带。比较扩容时既要看实现和配置，也要考虑扩容会复制哪些元素，避免把某个版本的倍数当成接口保证。

两条线程同时看到列表里没有 A，再各加一次 A。即使每次调用都单独同步，合起来仍可能有两个 A。需要让“检查和添加”使用同一把锁保护，或者改用能一次完成目标的并发容器。单线程顺序编辑时，这些同步也并不会让中间插入省掉搬移。

[Vector](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Vector.html) · [ArrayList](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayList.html)

## 延伸核对

[菜鸟教程 · LinkedList](https://www.runoob.com/java/java-linkedlist.html) · [ArrayList 的操作代价](https://docs.oracle.com/javase/8/docs/api/java/util/ArrayList.html) · [LinkedList 的定位方式](https://docs.oracle.com/javase/8/docs/api/java/util/LinkedList.html)
