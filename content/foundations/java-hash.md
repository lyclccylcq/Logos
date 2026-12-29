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

## 延伸核对

[Object 中 equals 和 hashCode 的约定](https://docs.oracle.com/javase/8/docs/api/java/lang/Object.html#hashCode--) · [HashMap 的键与性能](https://docs.oracle.com/javase/8/docs/api/java/util/HashMap.html)
