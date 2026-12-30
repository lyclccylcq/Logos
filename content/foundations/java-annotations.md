# 注解、保留期与生效时机

## 基本原理

注解给程序元素附上额外信息。编译器可以用它检查声明，框架也可以读取它再决定如何创建对象。元注解描述一类注解能写在哪里、能保留多久。标记本身没有执行业务代码的能力。

## 让编译器替你检查

`@Override` 表示打算重写或实现方法。如果把 Animal 的 speak 误写成 speek，编译器会指出标记对应不上已有方法。`@Deprecated` 告知使用者这个声明已不推荐使用。`@Target` 则用来限制自定义注解可以放到类、方法还是字段等位置。

## 让程序读取标记

```java program
class Marks {
    @Retention(RetentionPolicy.RUNTIME)
    @Target(ElementType.TYPE)
    @interface Reviewed {}
    @Reviewed static class Note {}
    public static void main(String[] args) {
        System.out.println(Note.class.isAnnotationPresent(Reviewed.class));
    }
}
```

输出 `true`。`Note.class` 是描述 Note 这个类型的对象，这里只问它有没有 Reviewed 标记。保留策略 SOURCE 到编译阶段为止，CLASS 存在类文件中，RUNTIME 允许这里通过反射取得。未显式写 Retention 时为 CLASS。（需导入 `java.lang.annotation.*`）

## 标记代码与标记注解本身

给重写方法加 Override，签名写错就能在编译时发现。Deprecated 告诉使用者某个接口已经不建议继续用。SuppressWarnings 可局部抑制指定类别的警告，先弄清风险再决定是否使用。FunctionalInterface 让编译器帮忙检查接口能否作为函数式接口。

回到 Reviewed 的定义。Target 决定它能写在哪里，Retention 决定保留到哪个阶段，这两者修饰的是注解类型本身。把保留期从 RUNTIME 改为 CLASS 后再次运行，运行时查询会得到 false。只查源码有没有标记解释不了这个变化。

[元注解所在包](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/annotation/package-summary.html)

## 标签由谁执行

在纸上给一个方法贴“记录耗时”的标签。只在方法体返回 7，没人读取标签时，调用通常只得到 7，不会凭空打印耗时。有些标记由编译器检查，有些交给编译阶段的处理器，还有些由运行时工具读取。运行时自动在前后插入处理，还需要确实装配相应机制并经它调用。

`@Inherited` 只影响类声明上某些注解沿父类链的查询。把标记写在接口上，不能由此推断实现类自动拥有该标记。子类重写父类的方法时，也不能假设新的方法声明会自动得到旧方法的标记。

[Inherited 的适用范围](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/annotation/Inherited.html)

## 延伸核对

[JLS · 注解与元注解](https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html#jls-9.6)
