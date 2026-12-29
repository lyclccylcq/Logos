# 泛型、装箱与通配符

## 基本原理

泛型用类型参数表示稍后确定的类型。把 `List<E>` 中的 `E` 指定为 `String` 后，编译器会检查写入的元素，读取时可以直接得到字符串，通常无需手动强制转换。

## 初始化与装箱

```java snippet
List<Integer> nums = new ArrayList<>();
nums.add(7);
int n = nums.get(0);
System.out.println(n);
```

输出 `7`。类型参数使用引用类型。把 `int` 放入 `List<Integer>` 会装箱，赋回 `int` 会拆箱。对 `null` 拆箱会抛出 `NullPointerException`。（需导入 `java.util.*`）

## 泛型方法与通配符

`static <T> T first(List<T> a) { return a.get(0); }` 在返回类型前声明 `T`。传入非空的 `List<String>`，就能得到 `String`。

`List<Integer>` 不能直接赋给 `List<Number>`，否则后者可以向整数列表写入小数。用通配符按读写需求放宽约束。

| 形参 | 可以读取为 | 可以写入 |
| --- | --- | --- |
| `List<?>` | `Object` | 不能添加非空值 |
| `List<? extends Number>` | `Number` | 不能确定具体子类型，不能添加非空值 |
| `List<? super Integer>` | `Object` | 可添加 `Integer` |

写入还要求列表本身支持修改。读取数值常用 `extends`，向容器放整数常用 `super`。

## 延伸核对

参考菜鸟教程的 [ArrayList](https://www.runoob.com/java/java-arraylist.html) 和[泛型](https://www.runoob.com/java/java-generics.html)。通配符的读写限制可对照 [Java 泛型教程](https://docs.oracle.com/javase/tutorial/java/generics/wildcards.html)。
