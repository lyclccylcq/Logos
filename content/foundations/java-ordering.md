# 自然顺序、比较器与保序去重

## 基本原理

同一组元素可以按插入顺序记，也可以按大小排。实现 Comparable 的类型用 compareTo 定义自然顺序。外部的比较器 Comparator 允许针对任务再定一套规则。比较结果为负、零、正分别代表靠前、同序位和靠后。

## 保留第一次出现的位置

```java snippet
List<String> names = Arrays.asList("B", "A", "B", "a");
Set<String> first = new LinkedHashSet<>(names);
Set<String> sorted = new TreeSet<>(names);
System.out.println(first + " " + sorted + " " + names.size());
```

输出 `[B, A, a] [A, B, a] 4`。第一次构造根据相等规则去重并按首次插入顺序遍历。第二次按 String.compareTo 给出的自然顺序排列。原输入仍有四个元素。要从 Vector 去重也可按同样步骤先构造新集合，再按需要转回列表。（需导入 `java.util.*`）

## 换一套比较规则

把创建 sorted 的那一行改成 `Set<String> sorted = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);`，随后补上 `sorted.addAll(names);`。A 与 a 比较结果为 0，只会留下先加入的一项，结果为 [A, B]。这套规则与 String.equals 不一致，和别的 Set 比较时可能违反通用约定。

TreeSet 需要元素按同一规则相互比较。没有合适的比较器时，把不能相互比较的类型混在一起可能抛出 ClassCastException。按键排序的映射可考虑 TreeMap，常规按键匹配又无排序需求时通常先考虑 HashMap。

## 先确认是谁在执行比较

编译 notes-java 中的 Order.java，再运行 `java Order`。第一份笔记是父类 Note，编号 2。第二份是子类 Star，编号 1，但变量声明仍然写 Note。执行 `next.compareTo(first)` 会由实际接收者 Star 打印 compare as Star 并返回 −1。反过来调用，普通 Note 直接返回 1。子类沿用同一套编号顺序。

不指定外部比较器时，需要保证元素之间可以按自然顺序相互比较，不能死记“父类永远先比较”或“子类永远先比较”。在 Order.java 里找 `ById`，它实现了 Comparator 接口。轮到它比较时，两个参数就是要排序的两份笔记。左边编号 1、右边编号 2，`Integer.compare(1, 2)` 是负数，编号 1 应排在前面。把 `new ById()` 交给 TreeSet 后就按它的规则比较。可以只交换 compare 中的两个编号，预测最后一行从 [1, 2] 变成 [2, 1]，检查插入顺序那一行有没有受影响。

输入顺序 2、1、2。先用 LinkedHashSet 再放回 Vector，保留 [2, 1]。用按编号比较的 TreeSet 得到 [1, 2]。这里 equals、hashCode 和比较器都以编号为准。按键排序的 TreeMap 使用红黑树，查找和更新的典型接口保证是对数时间。普通 HashMap 的单个桶即便用了树，也没有让所有键全局有序。

[TreeSet 的比较规则](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeSet.html) · [TreeMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeMap.html)

## 延伸核对

[Comparator](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Comparator.html) · [TreeSet](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeSet.html)
