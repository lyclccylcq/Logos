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

## 把选择过程拆成两次检查

重写要求方法签名相容，可用更具体的引用返回类型。只改返回类型不会构成重载。抽象方法要留给具体子类实现，因此不能同时是 private、static 或 final。接口能继承多个接口。具体类要为尚未实现的抽象方法提供实现，两个冲突的默认实现也要消除歧义。

在 Dog 的方法里写 `getClass()`，由 Puppy 实例调用时得到的仍是运行时类型 Puppy。把方法搬到父类不会使当前实例变回父类。把状态藏在私有字段里体现封装，用 extends 复用父类，再通过 Animal 接口调用不同实现，便能逐个指出封装、继承与多态。

## 一份文件串起继承、接口和抽象类

下载 notes-java，编译 Dispatch.java，运行 `java Dispatch`。先在文件中圈出四个角色。

| 角色 | 在这份代码中做什么 |
| --- | --- |
| Readable 和 Named | 一个给出默认读法，另一个要求实现名字 |
| Entry | 接口用 extends 同时继承两个接口 |
| EntryBase | 抽象类继承普通类 Base，实现 Entry，保存编号，留给子类实现 name |
| Note | 构造时把编号交给父类，提供具体名字 |

第一行输出 page note 7。page 来自默认实现，note 7 使用了子类方法和父类的编号。字段 id 是私有的，只有构造时赋值，外面通过方法读取。尝试改变 id，需要先检查这套约定。

第二行是 Base Note。两个 show 是重载。编译时 ref 的声明是 EntryBase，能传给 show(Base)，不能直接传给 show(Note)。但进入 actualType 后，`super.getClass()` 查询的是同一个运行时对象的类型，所以结果仍是 Note。把 ref 的声明类型改成 Note 重跑，第二行变成 Note Note。

最后恢复 ref 的声明，只把文件第一行改成 `abstract class Dispatch {`。用 JDK 21 重新执行 `javac Dispatch.java` 和 `java Dispatch`。两行输出保持不变。抽象类不能直接创建实例，静态入口 main 却可以直接运行。再试着在 main 中加一句 `new Dispatch();`，这一次编译会被拒绝。删掉这句再继续。

## 看一眼声明能否通过编译

抽象方法声明以分号结束，不能自己带方法体。Java 21 中 abstract 方法不能同时写 private、static、final、native、strictfp 或 synchronized。想让具体实现持锁，可以在子类提供有方法体的同步实现。接口的抽象方法可以留给实现类，默认方法和静态方法从 Java 8 就可以带方法体，Java 9 起接口也可以有用于内部复用的私有方法。

检查一个混合例子时，先数父类和接口，再看还缺哪些方法。普通类只能直接继承一个类，抽象类也一样。接口没有普通实例字段和构造器。两个无关接口给出冲突的默认实现时，具体类需要明确裁决。把一份默认实现删掉，观察是否仍有冲突。

[Java 21 的方法修饰符](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.4.3) · [接口方法](https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html#jls-9.4) · [getClass 的返回值](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html#getClass())

## 延伸核对

参考菜鸟教程的[多态](https://www.runoob.com/java/java-polymorphism.html)、[抽象类](https://www.runoob.com/java/java-abstraction.html)和[方法覆盖实例](https://www.runoob.com/java/method-override.html)。两种选择发生的阶段可查 [Java 方法调用规范](https://docs.oracle.com/javase/specs/jls/se8/html/jls-15.html#jls-15.12)。
