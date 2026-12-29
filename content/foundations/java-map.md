# Map 接口与 HashMap

## 基本原理

映射是用一个值查找另一个值的容器。用来查找的叫键，对应的数据叫值。`Map<K, V>` 是 Java 的映射接口，`K` 和 `V` 分别指定键和值的类型。一个键最多对应一个当前值，不同键可以对应相同的值。`HashMap` 允许用键直接查值，不保证遍历顺序。

## 初始化

导入 `java.util.Map` 和 `java.util.HashMap`。这里用字符串作键，整数作值。

```java
Map<String, Integer> map = new HashMap<>();
```

类型参数要写引用类型，所以整数用 `Integer`。写入时可以直接传 `int`，Java 会自动装箱。

## 常用操作

`put` 写入并返回旧值，`get` 读取，`containsKey` 判断键是否存在。按顺序执行下表。

| 调用 | 返回值 | 执行后的映射 |
| --- | --- | --- |
| `map.put("A", 1)` | `null` | `{A=1}` |
| `map.put("A", 2)` | `1` | `{A=2}` |
| `map.get("A")` | `2` | `{A=2}` |
| `map.get("B")` | `null` | `{A=2}` |
| `map.getOrDefault("B", 0)` | `0` | `{A=2}` |
| `map.containsKey("B")` | `false` | `{A=2}` |
| `map.size()` | `1` | `{A=2}` |
| `map.remove("A")` | `2` | `{}` |
| `map.isEmpty()` | `true` | `{}` |

`size()` 统计键值对数。`remove(key)` 删除映射并返回旧值。`clear()` 清空整张表。遍历键用 `keySet()`，同时要键和值时用 `entrySet()`。

## 缺失键与默认值

`getOrDefault` 只在键不存在时返回默认值，查询不会写入。若值都为非空整数，用 `map.put("A", map.getOrDefault("A", 0) + 1)` 可以累计次数。

`HashMap` 允许显式写入 `null`。此时 `get` 返回 `null`，`containsKey` 仍为 `true`，`getOrDefault` 也会返回 `null`。

## 延伸核对

[菜鸟教程 · HashMap](https://www.runoob.com/java/java-hashmap.html) · [Map 的查询与更新](https://docs.oracle.com/javase/8/docs/api/java/util/Map.html)
