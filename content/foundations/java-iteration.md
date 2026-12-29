# Iterator 迭代器与遍历

## 基本原理

**遍历**就是把一组元素逐个访问一遍。**迭代器**是一个能记住这次遍历读到哪里、每次给你下一个元素的对象。集合负责保存元素，迭代器负责记录读取进度。

Java 用 `Iterator<E>` 接口规定这套操作，`E` 是读出的元素类型。有了迭代器，带下标的 `List` 和没有下标的 `Set` 都可以用同一种写法逐个读取。读取本身不会从集合中删除元素。

## 获取迭代器

导入 `java.util.Iterator`。已有一个字符串列表 `list` 时，写 `Iterator<String> it = list.iterator();`。左边的 `Iterator<String>` 是接口类型，右边的 `iterator()` 向列表取得一个新迭代器。刚取得时还没读第一项。

## 常用操作

| 调用 | 作用 | 注意事项 |
| --- | --- | --- |
| `it.hasNext()` | 判断是否还有下一项 | 返回布尔值，不移动位置 |
| `it.next()` | 返回下一项并向前移动 | 没有下一项时抛出 `NoSuchElementException` |
| `it.remove()` | 从集合删除刚刚读到的元素 | 需要迭代器支持删除，每次 `next()` 后最多删除一次 |

## 逐个读取

```java snippet
List<String> list = Arrays.asList("A", "B");
Iterator<String> it = list.iterator();
while (it.hasNext()) {
    System.out.print(it.next());
}
System.out.println(" " + list);
```

输出 `AB [A, B]`。两次 `next()` 依次读到 A、B，随后 `hasNext()` 返回 `false`。列表里的元素都还在。想再从头读一遍，重新调用 `list.iterator()` 即可。（需导入 `java.util.*`）

只读时也可以用增强 `for`。边读边删时，使用可删除元素的列表（如 `ArrayList`），在 `it.next()` 后调用 `it.remove()`。上面的 `Arrays.asList` 返回固定长度的列表，不支持删除。遍历时直接通过列表增删可能引发 `ConcurrentModificationException`。

## 延伸核对

[菜鸟教程 · Iterator](https://www.runoob.com/java/java-iterator.html) · [Iterator 的操作约定](https://docs.oracle.com/javase/8/docs/api/java/util/Iterator.html)
