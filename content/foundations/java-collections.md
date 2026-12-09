# 从字符串到集合：先理解数据怎样组织

## 一个对象和一组对象

数组把同一组件类型的元素放在有索引、长度固定的序列里。集合提供可增长和不同组织方式的容器。`List` 表达有序序列，允许重复；`Set` 表达不重复元素；`Map` 表达键到值的映射，键不重复。这里的“有序”可能指插入顺序、索引顺序或比较器顺序，需要看具体实现，不能给所有集合套同一种保证。

```java
List<String> names = new ArrayList<>();
names.add("Ada");
names.add("Ada");
Set<String> unique = new HashSet<>(names);
Map<String, Integer> counts = new HashMap<>();
for (String name : names) counts.merge(name, 1, Integer::sum);
// names 有两个元素，unique 有一个，counts 中 Ada 对应 2
```

`<String>` 是泛型实参：告诉编译器容器里元素的类型，减少强制转换错误。`Map<String, Integer>` 有键和值两个类型参数；`int` 通过装箱转换成 `Integer`，泛型不能直接使用基本类型作为类型参数。

## 为什么不同实现的性能不同

`ArrayList` 用可增长数组组织元素，按索引定位方便；扩容要复制元素引用，中间插入通常要移动后续元素。`LinkedList` 用节点连接元素，已拿到节点位置时可局部改链接，但按索引查找仍需遍历，节点也有额外开销。不能仅凭“链表插入快”就认为它适合所有插入场景。

哈希表先用键的哈希值缩小搜索位置，再判断相等。在满足散列分布等假设时，常见访问的平均代价较低；这不意味着任何输入和任何操作都恒定耗时。树形映射则利用排序关系组织键，适合有序遍历和范围查找。

## HashMap 为什么同时依赖 equals 和 hashCode

逻辑相等的两个键必须拥有相同哈希码；哈希码相同不代表键相等。放入 Map 后改变参与哈希计算的键字段，可能让后续查找沿着新哈希走到别处，找不到原来的条目。用不可变键能减少这类错误。先理解这个定位过程，再读桶、冲突、扩容和树化，细节才有落点。

## String 与“不可变”

`String` 对象表示不可变字符序列。`s = s + "!"` 是把变量指向拼接结果，不是改变原字符串对象。字符串的 `length()` 以 UTF-16 代码单元计数，某些字符需要两个代码单元，不能简单等同于用户看到的字符数。频繁构建文本时，`StringBuilder` 提供可变缓冲；共享给多个线程时仍要考虑同步。

## 自检与推演

选择“按用户 ID 查资料”“保留操作次序”“去掉重复标签”各自最直接的容器模型，再说明查找、排序、重复项和更新规则。把自定义对象当键时，列出决定相等的字段，并解释为何它们最好在入表后保持稳定。

## 延伸核对

[Java Collections 学习入口](https://dev.java/learn/api/collections-framework/) · [Object.equals 与 hashCode 契约](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html)
