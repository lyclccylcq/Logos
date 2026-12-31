# 内部类、静态嵌套类与匿名实现

## 基本原理

嵌套类定义在另一个类型的内部。非静态成员类的实例关联一个外围实例，能直接使用它的实例字段。静态嵌套类没有自动关联的外围实例。先画出对象之间的联系，再判断调用能否成立。

## 从一本书创建页

```java program
class Book {
    private int n = 4;
    class Page { int read() { return n; } }
    static class Label { String text() { return "p"; } }
    public static void main(String[] args) {
        Book b = new Book();
        Page page = b.new Page();
        System.out.println(new Book.Label().text() + page.read());
    }
}
```

输出 `p4`。page 读的是 b 的 n。创建 Label 时没有指定某一本书。Java 16 起内部类也可以声明静态成员，旧语言级别对常量变量有例外。这个版本差异不改变这里两种创建方式。

## 临时补一个实现

`Runnable r = new Runnable() { public void run() { System.out.print("A"); } };` 是一个匿名类实现接口的表达式。写 `r.run();` 才会执行方法，直接调用没有创建新线程。也可用一个已有类作父类来写匿名子类。创建表达式一次只指定一个这样的类型。

若方法里还有局部变量 `int k = 1;`，可在匿名实现中读取它，前提是 k 保持 final 或实际未被重新赋值。换成对象引用时，约束针对引用本身，内部数据仍可能变化。

## 延伸核对

[JLS 21 · 内部类](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.1.3) · [匿名类](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.9.5)
