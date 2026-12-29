# 接口、继承与多态

## 基本原理

接口声明可以调用哪些方法，具体类用 `implements` 实现它。接口变量能指向不同实现类的对象。执行可重写的实例方法时，实际对象决定运行哪份实现，这就是多态。

## 实现接口与创建实例

```java program
class Sound {
    interface Animal { String speak(); }
    static class Dog implements Animal {
        @Override public String speak() { return "汪"; }
    }
    public static void main(String[] args) {
        Animal a = new Dog();
        System.out.println(a.speak());
    }
}
```

输出 `汪`。`Animal` 决定通过变量 `a` 能调用的接口方法。`new Dog()` 创建对象，`a.speak()` 执行 `Dog` 提供的方法。`@Override` 让编译器核对是否正确重写。

## 继承、重写与重载

- `class Puppy extends Dog` 表示继承。子类可重写 `speak()`，在子类方法中用 `super.speak()` 调用父类实现。
- 同名方法的参数列表不同叫重载。`speak()` 和 `speak(int times)` 在编译时就会根据调用处的参数选定。
- 类只能直接继承一个父类，可以实现多个接口。需要共享实例状态或一段固定流程时，可把它们放在抽象父类中。抽象类不能直接实例化。

## 延伸核对

参考菜鸟教程的[多态](https://www.runoob.com/java/java-polymorphism.html)、[抽象类](https://www.runoob.com/java/java-abstraction.html)和[方法覆盖实例](https://www.runoob.com/java/method-override.html)。两种选择发生的阶段可查 [Java 方法调用规范](https://docs.oracle.com/javase/specs/jls/se8/html/jls-15.html#jls-15.12)。
