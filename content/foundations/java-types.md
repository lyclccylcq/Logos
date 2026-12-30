# 先读懂尖括号与装箱

## 基本原理

泛型用类型参数代表一个暂时没定下的类型。`Box<T>` 是一份通用声明。写 `Box<String>` 表示这次用 String 填 T 的位置，编译器就能检查写入并知道读出的类型。大部分这样的约束在编译时检查。

## 只允许一种类型的盒子

```java program
class Boxes {
    static class Box<T> { T value; }
    public static void main(String[] args) {
        Box<Integer> box = new Box<>();
        box.value = 7;
        int n = box.value;
        System.out.println(n);
    }
}
```

输出 `7`。左边已经写明类型，右边的空尖括号让编译器推断它。试着写 `box.value = "7";`，编译阶段就发现文字装不进整数盒子。

## 为什么写 Integer

Java 的普通泛型类型实参要用引用类型，不能直接写 `Box<int>`。写入 7 时，int 自动变成包装类型 Integer，这一步叫装箱。赋给 int n 时再拆箱。包装类型还可能持有空引用，使用前要考虑缺值。

下一课的 `List<String>` 是能放多条字符串的列表。等号左边指定接口和元素类型，右边的 `new ArrayList<>()` 选择具体实现。文件顶部的 `import java.util.List;` 和 `import java.util.ArrayList;` 让这两个名字可以直接使用。

## 延伸核对

[Java 泛型类型](https://docs.oracle.com/javase/tutorial/java/generics/types.html) · [装箱与拆箱](https://docs.oracle.com/javase/tutorial/java/data/autoboxing.html)
