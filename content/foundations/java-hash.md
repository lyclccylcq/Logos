# HashMap 的键查找与 equals、hashCode

## 基本原理

哈希表把键值对分组存放，每一组叫一个桶。`hashCode()` 返回一个整数，叫哈希码。`HashMap` 根据哈希码计算桶的位置，再用对象身份或 `equals()` 判断桶里的键是否与要找的键相等。两个对象按 `equals` 相等，必须有相同的 `hashCode`。反过来，相同的哈希码也可能来自不同的键，这叫哈希碰撞。

## 用相等的键查询

```java snippet
Map<String, Integer> m = new HashMap<>();
m.put("Aa", 1);
m.put("BB", 2);
boolean collision = "Aa".hashCode() == "BB".hashCode();
System.out.println(collision + " " + m.size() + " " + m.get(new String("Aa")));
```

输出 `true 2 1`。两个字符串哈希码相同，但内容不同，表里有两项。用 `m.get(new String("Aa"))` 仍能查到 1，因为字符串按内容判等。（需导入 `java.util.*`）

## 自定义键

重写 `equals()` 时也要重写 `hashCode()`，两者使用相同的判等字段。若只按编号 `id` 判等，就比较两个编号，并用 `Integer.hashCode(id)` 计算哈希码。键存入表后保持这些字段稳定，否则查询可能找错桶。

## 同一桶里挤进很多键

把 a、b、c 三把不同的键画在同一个桶内。若逐个比较，找最后一个或找不到时要看三次。OpenJDK 8 引入了在一定条件下把过长桶结构改为平衡树的实现，降低严重碰撞的成本。小表也可能先扩容，触发阈值属于具体实现。换成有序的 TreeMap 又是另一件事，后者要按键顺序遍历整个映射。

HashMap 支持一个 null 键和空值，没有自动为并发修改提供同步。早期的 Hashtable 同步多个常用方法且不允许空键和空值。无论哪种，跨多次调用的“先查再写”都要单独确认原子性。

[JEP 180 · 哈希桶碰撞](https://openjdk.org/jeps/180)

## 先定位，再处理冲突

用一张四格的数组做纸面模型。假定映射规则把 1、5、9 都送到 1 号格。数组按格子能快速定位，但一个格子可能对应多条记录。冲突少时，把记录连成很短的链就够用。冲突多时，逐个检查的最长路径会变长。扩容能分开部分键，适合的长链还能改用红黑树控制树高。建树和维护也有成本。

这张纸故意简化了索引计算。实际 Java 要看具体版本的散列混合、表容量和键的可比较性，不能保证每种碰撞查找都是对数时间。自定义类型若直接沿用 Object.equals，默认按对象身份判断。要按内容判断时，还需要与之相容的哈希码。

[HashMap 的桶和结点实现](https://github.com/openjdk/jdk/blob/jdk-21%2B35/src/java.base/share/classes/java/util/HashMap.java)

## 延伸核对

[Object 中 equals 和 hashCode 的约定](https://docs.oracle.com/javase/8/docs/api/java/lang/Object.html#hashCode--) · [HashMap 的键与性能](https://docs.oracle.com/javase/8/docs/api/java/util/HashMap.html)
