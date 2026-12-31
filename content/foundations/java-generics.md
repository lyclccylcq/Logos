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

## 把两个问号分别换成具体类型

先只看实际列表。numbers 装整数，output 能装各种数。再看 showAndAppend 的声明，它只需要从左边读出一种数值，并把整数 7 放到右边。

```java program
class WildcardDemo {
    static void showAndAppend(List<? extends Number> input, List<? super Integer> output) {
        Number first = input.get(0);
        output.add(7);
        System.out.println(first + " " + output.get(0));
    }
    public static void main(String[] args) {
        List<Integer> numbers = new ArrayList<>();
        numbers.add(3);
        showAndAppend(numbers, new ArrayList<Number>());
    }
}
```

输出 `3 7`。这里约定输入不空、输出初始为空且能修改。把 numbers 的类型改为 `List<Double>`，并将 3 改成 3.5，输出会变成 3.5 7。方法体不需要改变。（需导入 `java.util.*`）

恢复后在方法体里单独试两次，每次只加一行，编译没通过就撤回这一行。

1. 在 `output.add(7);` 前加 `input.add(7);`。若实际传入的是小数列表，写入整数就破坏了约定。编译器会挡住这行，即使这次调用传入的是整数列表。
2. 在 `output.add(7);` 后加 `Integer item = output.get(0);`。实际的输出列表也可以是 `List<Object>`，其第一个元素未必是整数。对方法声明而言，只能保证读到 Object。把接收类型改成 Object 再编译。

## 延伸核对

参考菜鸟教程的 [ArrayList](https://www.runoob.com/java/java-arraylist.html) 和[泛型](https://www.runoob.com/java/java-generics.html)。通配符的读写限制可对照 [Java 泛型教程](https://docs.oracle.com/javase/tutorial/java/generics/wildcards.html)。
