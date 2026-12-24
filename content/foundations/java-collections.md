# 从字符串到集合：先理解数据怎样组织

## 一个对象和一组对象

数组把同一组件类型的元素放在有索引、长度固定的序列里。集合提供可增长和不同组织方式的容器。`List` 表达有序序列，允许重复；`Set` 表达不重复元素；`Map` 表达键到值的映射，键不重复。这里的“有序”可能指插入顺序、索引顺序或比较器顺序，需要看具体实现，不能给所有集合套同一种保证。

把这段程序保存为 `Attendance.java`，运行 `javac Attendance.java` 和 `java Attendance`。先预测同一个人连续两次签到，记录条数、独立人数和这个人的签到次数是否相同。

```java
import java.util.*;

public class Attendance {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>();
        names.add("Ada");
        names.add("Ada");
        Set<String> unique = new HashSet<>(names);
        Map<String, Integer> counts = new HashMap<>();
        for (String name : names) counts.merge(name, 1, Integer::sum);
        System.out.println(names.size());
        System.out.println(unique.size());
        System.out.println(counts.get("Ada"));
    }
}
```

输出依次是 2、1、2。在两个 add 之间再加一行 `names.add("Bo");`，输出就会变成 3、2、2。

`<String>` 是泛型实参：告诉编译器容器里元素的类型，减少强制转换错误。`Map<String, Integer>` 有键和值两个类型参数；`int` 通过装箱转换成 `Integer`，泛型不能直接使用基本类型作为类型参数。

## 从三次签到看信息是在哪一步丢掉的

活动签到簿依次写下 Ada、Bo、Ada。主办方想知道第三个进来的人、总共来了几个人、每人进场几次。都可以从原始记录逐行数，但如果只留下最后一张统计表，还能回答第一个问题吗？

先把上例循环中的 `merge` 展开。遍历每一行时，`name` 取这行的名字。`get` 找不到键会返回 `null`，这里约定从不存空值，所以可以把这种情况认作第一次出现。

```java
for (String name : names) {
    Integer old = counts.get(name);
    int next = (old == null) ? 1 : old + 1;
    counts.put(name, next);
}
```

问号前的条件为真就取 1，否则才执行加法。`put` 遇到同一个键会替换旧值。原写法 `merge(name, 1, Integer::sum)` 把这两个分支合在了一次调用里，已有值时才需要把新旧两个数相加。

| 读完 | List 的末尾 | Set 的人数 | Map 中的次数 |
| --- | --- | ---: | --- |
| 第一行 | Ada | 1 | Ada 1 |
| 第二行 | Bo | 2 | Ada 1，Bo 1 |
| 第三行 | Ada | 2 | Ada 2，Bo 1 |

把输入调成 Ada、Ada、Bo，后两列的最终内容完全相同，第三个进来的人却变了。即使用能保持键插入顺序的 Map，两个输入里首次见到的键也都是 Ada、Bo。只存计数已经丢掉了重复出现的位置。若要核对每次进场时间，可以先保留事件列表，再从它计算统计结果。若两个人恰好同名，换用稳定的报名编号做键，否则程序跑得再快也会少算人数。

## 为什么不同实现的性能不同

`ArrayList` 用可增长数组组织元素，按索引定位方便；扩容要复制元素引用，中间插入通常要移动后续元素。`LinkedList` 用节点连接元素，已拿到节点位置时可局部改链接，但按索引查找仍需遍历，节点也有额外开销。不能仅凭“链表插入快”就认为它适合所有插入场景。

哈希表先用键的哈希值缩小搜索位置，再判断相等。在满足散列分布等假设时，常见访问的平均代价较低；这不意味着任何输入和任何操作都恒定耗时。树形映射则利用排序关系组织键，适合有序遍历和范围查找。

## HashMap 为什么同时依赖 equals 和 hashCode

逻辑相等的两个键必须拥有相同哈希码；哈希码相同不代表键相等。放入 Map 后改变参与哈希计算的键字段，可能让后续查找沿着新哈希走到别处，找不到原来的条目。用不可变键能减少这类错误。先理解这个定位过程，再读桶、冲突、扩容和树化，细节才有落点。

可以在纸上模拟四个桶，约定用非负哈希码除以 4 的余数选桶。编号 5 和 9 落进同一桶，拿 9 查询时仍要比较编号。若把已放进去的 5 改成 6，查询会去第二号桶，原条目还留在第一号桶。这个简化规则只演示两步查找，真实 HashMap 还会处理哈希位和容量。

## String 与“不可变”

`String` 对象表示不可变字符序列。`s = s + "!"` 是把变量指向拼接结果，不是改变原字符串对象。字符串的 `length()` 以 UTF-16 代码单元计数，某些字符需要两个代码单元，不能简单等同于用户看到的字符数。频繁构建文本时，`StringBuilder` 提供可变缓冲；共享给多个线程时仍要考虑同步。

## 自检与推演

选择“按用户 ID 查资料”“保留操作次序”“去掉重复标签”各自最直接的容器模型，再说明查找、排序、重复项和更新规则。把自定义对象当键时，列出决定相等的字段，并解释为何它们最好在入表后保持稳定。

## 延伸核对

参考菜鸟教程的 [ArrayList](https://www.runoob.com/java/java-arraylist.html)、[HashMap](https://www.runoob.com/java/java-hashmap.html) 与[泛型](https://www.runoob.com/java/java-generics.html)。

[Java Collections 学习入口](https://dev.java/learn/api/collections-framework/) · [Object.equals 与 hashCode 契约](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html)
