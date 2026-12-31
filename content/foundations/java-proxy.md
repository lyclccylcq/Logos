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

假设目标对象收到编号 2 就返回 note 2。调用方仍发出同一请求，改变的只有接收者。直接调用没有额外前缀，手写代理加上 fixed，动态代理的处理器加上 dynamic。

| 接收者 | 经过哪里 | 输出 |
| --- | --- | --- |
| target | 直接执行目标操作 | note 2 |
| new Fixed(target) | 手写的实现类先加前缀，再转交 | fixed note 2 |
| dynamic | 运行时生成的接口实现交给处理器 | dynamic note 2 |

静态代理类的转发代码提前写好，接口方法增加时可能需要补上实现。JDK 动态代理可以让多个方法共用一份处理器，但要核对参数、返回类型和异常。处理器也要考虑 equals、hashCode、toString 等方法。反射调用把目标异常装进 InvocationTargetException 时，处理器可以取出原始原因。若在处理器里又调用同一代理的同一个业务方法，就有反复进入处理器的风险。

面试追问常把前缀换成耗时统计。若直接调用目标对象，代理看不到请求。若目标方法失败也要记时，结束记录就应放在一定会经过的清理路径中。

[JDK 代理的调用分派](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/reflect/Proxy.html)

## 延伸核对

[Proxy 的创建与调用](https://docs.oracle.com/javase/8/docs/api/java/lang/reflect/Proxy.html) · [InvocationHandler 的方法参数](https://docs.oracle.com/javase/8/docs/api/java/lang/reflect/InvocationHandler.html)
