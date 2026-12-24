# 接口与动态代理

上一节通过反射找到指定的方法，再把调用交给目标对象。现在需要在每次读取价格时留下一条记录。若价格、书名、库存三个方法都要记录，是否必须把相同的打印语句写进三个方法？先用一个方法观察怎样把记录工作放在调用的入口。

## 调用方、代理对象和真实对象

定义 `Price` 接口，只声明 `cents()`。真实对象负责返回 1200。代理对象也实现这个接口，所以收银程序可以照常调用 `cents()`。调用先到达代理，代理把方法和参数交给处理器，处理器决定如何调用真实对象，以及返回前还要做什么。

先在纸上写下调用方向。收银程序调用代理，代理进入处理器，处理器调用真实对象。价格沿相反的方向返回。真实对象只知道自己要给出价格。

## 让一次调用经过处理器

保存为 `PriceProxy.java`，运行 `javac PriceProxy.java` 和 `java PriceProxy`。第一条打印语句直接使用真实对象，第二次才经过代理。

```java
import java.lang.reflect.*;

public class PriceProxy {
    public interface Price { int cents(); }
    static class Book implements Price {
        public int cents() { return 1200; }
    }

    public static void main(String[] args) {
        Price book = new Book();
        System.out.println(book.cents());
        InvocationHandler log = new InvocationHandler() {
            public Object invoke(Object proxy, Method method, Object[] args)
                    throws Throwable {
                System.out.println("before " + method.getName());
                Object result = method.invoke(book, args);
                System.out.println("after " + method.getName());
                return result;
            }
        };
        Price view = (Price) Proxy.newProxyInstance(
                Price.class.getClassLoader(), new Class<?>[]{Price.class}, log);
        System.out.println(view.cents());
    }
}
```

`new InvocationHandler() { ... }` 在创建对象的同时提供接口实现。`newProxyInstance` 接收类加载器、要实现的接口列表和处理器，运行时才创建实现接口的代理，因此称为动态代理。

## 按输出追踪调用路径

第一行直接打印 `1200`。调用 `view.cents()` 时，处理器先打印 `before cents`。`method.invoke(book, args)` 把调用交给 book，取得结果，随后打印 `after cents`。最后将结果交还调用方，才出现第二个 `1200`。

这里把 after 写在 invoke 成功之后。如果被调用的方法抛出异常，它不会执行。想记录所有退出情况就需要用上异常课的 finally。示例只追踪成功调用，省略了应用中对目标异常的解包和转换。

## 自检与推演

**把 `method.invoke(book, args)` 的 book 换成 proxy 为什么不对？** proxy 是刚才拦截这次调用的代理。再次调用它会重新进入同一个处理器，无法到达真正返回价格的 Book。代理只接管经过它的调用，手里的 book 仍可直接使用。

## 延伸核对

[Proxy 的创建与调用](https://docs.oracle.com/javase/8/docs/api/java/lang/reflect/Proxy.html) · [InvocationHandler 的方法参数](https://docs.oracle.com/javase/8/docs/api/java/lang/reflect/InvocationHandler.html)
