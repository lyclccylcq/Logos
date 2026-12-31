# 类加载、链接与初始化

## 基本原理

类加载是 JVM 把编译得到的字节码读入内存并建立运行时类型的过程。负责查找和定义类的对象叫类加载器。普通类的运行时身份由二进制类名和定义它的加载器共同决定。常见的父级委派机制会先请求父加载器查找类，再尝试自己加载。

## 什么时候初始化

1. **加载**取得字节码并定义类型。用 `SomeType.class` 获取类型对象不要求执行该类的静态初始化。
2. **链接**包括校验字节码、为静态字段准备空间，以及把符号引用解析为可用的引用。解析可按需进行。
3. **初始化**执行静态字段初始化表达式和静态代码块。首次 `new`、调用该类声明的静态方法或读取该类声明的非常量静态字段通常会触发初始化。编译期常量可能已被内联。

`Class.forName(name)` 默认请求初始化。只想加载，可用 `Class.forName(name, false, loader)`。同一个类成功初始化一次后，再创建实例只需执行实例初始化逻辑。

## 根据错误定位

- `ClassNotFoundException` 先检查类名、类路径和当前加载器的可见范围。
- `UnsupportedClassVersionError` 对照编译目标版本和运行时版本。
- `NoSuchMethodError` 核对编译和运行时依赖是否提供相同的方法签名。
- 同名类无法相互转换时，比较两个 `Class` 对象的 `getClassLoader()`。

## 让初始化打印一次

```java program
class BootTrace {
    static class Entry {
        static { System.out.print("I"); }
        Entry() { System.out.print("N"); }
    }
    public static void main(String[] args) {
        Class<?> type = Entry.class;
        System.out.print("A");
        new Entry();
        new Entry();
    }
}
```

输出 `AINN`。取类型字面量时还没有 I，第一次创建实例前完成一次静态初始化，两次构造各记录 N。把第一个 new 移到 A 之前，结果变为 INAN。

## 延伸核对

[JVMS：加载、链接与初始化](https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-5.html) · [ClassLoader API](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ClassLoader.html)
