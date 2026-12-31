# 接口与动态代理

## 基本原理

代理是替其他对象接收调用的对象。JDK 动态代理会在运行时创建一个实现指定接口的对象。通过代理调用接口方法时，调用先进入调用处理器 `InvocationHandler`。处理器可以在转发前后加操作，也可以自行计算返回值。

## 创建与调用代理

用 `Runnable` 作为接口。目标对象在运行时打印 B，处理器先打印 A。

```java snippet
Runnable target = new Runnable() {
    public void run() { System.out.print("B"); }
};
InvocationHandler handler = (proxy, method, params) -> {
    System.out.print("A");
    return method.invoke(target, params);
};
Runnable wrapped = (Runnable) Proxy.newProxyInstance(
    target.getClass().getClassLoader(), new Class<?>[]{Runnable.class}, handler);
wrapped.run();
```

输出 `AB`。`newProxyInstance` 依次接收类加载器、接口数组和处理器。返回值要转换成调用方使用的接口类型。（需导入 `java.lang.reflect.*`）

## 转发方法和结果

`(proxy, method, params) -> { ... }` 是处理器的简写。三个参数分别是代理对象、被调用的方法和实参数组。无参调用的 `params` 可以为 `null`。

`method.invoke(target, params)` 把调用交给真实对象，返回值再交给调用方。把接收者写成 `proxy` 会再次进入处理器。直接调用 `target.run()` 则只打印 B。若目标方法抛出异常，可捕获 `InvocationTargetException` 后用 `getCause()` 获取原异常。

## 对照三条实际调用路径

编译 notes-java 中的 Relay.java，运行 `java Relay`。在 main 底部按接收者分别追踪三次调用。

| 接收者 | 经过哪里 | 输出 |
| --- | --- | --- |
| target | 直接执行目标操作 | note 2 |
| new Fixed(target) | 手写的实现类先加前缀，再转交 | fixed note 2 |
| dynamic | 运行时生成的接口实现交给处理器 | dynamic note 2 |

静态代理类的转发代码提前写好，接口方法增加时可能需要补上实现。JDK 动态代理可以让多个方法共用一份处理器，但要核对参数、返回类型和异常。这里单独处理 equals、hashCode、toString。反射调用把目标异常装进 InvocationTargetException 时，示例取出原始原因。若在处理器里又调用同一代理的同一个业务方法，就有反复进入处理器的风险。

换成耗时记录时，要先说清哪些调用经过代理、失败是否也有结束记录。这个本地实验可以作为学习经历，不应假装成生产案例。

[JDK 代理的调用分派](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/reflect/Proxy.html)

## 延伸核对

[Proxy 的创建与调用](https://docs.oracle.com/javase/8/docs/api/java/lang/reflect/Proxy.html) · [InvocationHandler 的方法参数](https://docs.oracle.com/javase/8/docs/api/java/lang/reflect/InvocationHandler.html)
