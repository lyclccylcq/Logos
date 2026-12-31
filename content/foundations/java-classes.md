# 类、字段与构造方法

## 基本原理

类定义对象保存哪些数据、支持哪些操作。按类创建的具体对象叫实例，记录对象数据的变量叫字段。用 `new` 创建对象时会调用构造方法完成初始化。实例字段由各个对象各自保存，静态字段（`static`）由同一个类的所有实例共享。局部变量只在所属代码块中可用。

## 定义字段和构造方法

```java program
class Counter {
    private int value;
    Counter(int value) { this.value = value; }
    void increment() { value++; }
    int get() { return value; }

    public static void main(String[] args) {
        Counter a = new Counter(2);
        a.increment();
        System.out.println(a.get());
    }
}
```

输出 `3`。构造方法与类同名，不写返回类型。`this` 指向当前对象，`this.value = value` 把参数值存进它的字段。`private` 限制外部直接访问字段，类可以通过方法控制修改方式。

## 实例化与调用

1. `Counter a = new Counter(2);` 创建对象并把初始值设为 2。
2. `a.increment();` 修改这个对象，`a.get()` 读取当前值。
3. 再写 `Counter b = new Counter(0);` 会得到独立的计数器，`a` 的值不变。

普通类没有声明任何构造方法时，编译器才会提供默认构造方法。这里已经声明了带参构造方法，要使用 `new Counter()` 还得自己声明无参构造方法。

## 判断有没有当前实例

把 `a.increment();` 改为 `increment();`，在静态 main 中编译会失败。因为实例方法需要一个对象，main 没有隐含的 this。恢复到指定接收者 a 的写法就能运行。把值作为 static 字段会让同一个类的不同实例共用一份值，不能靠这个修改来修复实例调用。

构造器不被子类继承，因而不能被子类重写。子类构造器可用 `super(2);` 调用父类的带参构造器。在 Java 21 普通写法中，这条显式调用放在构造器开头。

## 延伸核对

参考菜鸟教程的[对象和类](https://www.runoob.com/java/java-object-classes.html)、[构造方法](https://www.runoob.com/java/java-constructor.html)与[封装](https://www.runoob.com/java/java-encapsulation.html)。核对 [Java 构造方法规范](https://docs.oracle.com/javase/specs/jls/se8/html/jls-8.html#jls-8.8)。
