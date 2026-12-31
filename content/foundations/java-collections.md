# 集合框架概览

## 基本原理

集合是能把多个元素放在一起管理的容器。Java 集合框架提供创建和操作这些容器的接口与实现。数组创建后长度固定，可变集合可以按需增删元素。接口规定能做哪些操作，实现类决定元素如何存放。`List`、`Set`、`Queue` 都继承 `Collection`，按键存值的 `Map` 是独立接口。

## 初始化

等号左边写接口和元素类型，右边用 `new` 创建实现类对象。

```java snippet
List<String> names = new ArrayList<>();
names.add("A");
System.out.println(names.size());
```

输出 `1`。新列表原本为空，添加一个元素后大小变为 1。把右边换成 `new LinkedList<>()`，仍可以调用 `List` 的方法。（需导入 `java.util.*`）

## 常用容器怎么选

| 需要的操作 | 声明与初始化 | 常用方法 |
| --- | --- | --- |
| 按位置读写，允许重复 | `List<String> a = new ArrayList<>();` | `add`、`get`、`set` |
| 去重、查成员 | `Set<String> s = new HashSet<>();` | `add`、`contains` |
| 按到达顺序取出 | `Queue<String> q = new ArrayDeque<>();` | `offer`、`peek`、`poll` |
| 根据键查询值 | `Map<String, Integer> m = new HashMap<>();` | `put`、`get`、`containsKey` |

这些容器都可以用 `size()` 计数、`isEmpty()` 判空。存整数时把元素类型写成 `Integer`，例如 `List<Integer>`。

## 名字差一个字母时查什么

Collection 是 List、Set 和 Queue 等接口的公共上层，规定添加、删除和遍历等操作。Collections 则是一组工具方法所在的类。例如 `Collections.reverse(names);` 会改变一个支持相应修改的列表的顺序。若想保留输入，先新建副本再操作它。

## 延伸核对

[菜鸟教程 · Java 集合框架](https://www.runoob.com/java/java-collections.html) · [Java 集合框架中的接口](https://docs.oracle.com/javase/tutorial/collections/interfaces/index.html)
