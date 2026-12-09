# Optional：把可能缺失的值变成明确分支

## 缺失是什么，和异常有什么区别

查询用户可能找不到，这是正常业务结果；数据库无法连接则是失败。Optional 主要用于明确表达“可能存在一个非空结果”，不能把所有异常吞掉再返回 empty，否则调用方分不清不存在和读取失败。它是一个容器契约，不是替代全部 `null` 和错误处理的万能方案。

```java
import java.util.Optional;

public class OptionalLesson {
    static Optional<String> name(int id) {
        return id == 1 ? Optional.of("Ada") : Optional.empty();
    }
    public static void main(String[] args) {
        System.out.println(name(1).map(String::toUpperCase).orElse("unknown"));
        System.out.println(name(2).filter(n -> n.length() > 2).orElse("unknown"));
        String result = name(1).orElseGet(() -> {
            System.out.println("creating fallback");
            return "guest";
        });
        System.out.println(result);
    }
}
```

输出是 `ADA`、`unknown`、`Ada`，不会打印 `creating fallback`。`map` 只对有值情况转换，`filter` 在不满足条件时变为空容器，`orElseGet` 只在缺失时调用 Supplier。目标是让“没有结果怎么办”出现在类型和分支中。

## of、ofNullable、get 的不同约束

`Optional.of(value)` 要求值非空；`ofNullable` 根据是否为空构造有值或空容器；`empty` 表达缺失。未检查直接 `get()` 仍可能抛异常，因此“换成 Optional”不自动消除错误。根据业务选择默认值、执行替代动作或抛出明确异常，比机械 `isPresent()` 后 `get()` 更能表达意图。

## map 和 flatMap 为什么都需要

若 `user.profile()` 本身就返回 `Optional<Profile>`，对一个 `Optional<User>` 使用 `map` 会得到嵌套容器。`flatMap` 接收返回 Optional 的转换并展开一层。先写出函数签名，再判断需要 map 还是 flatMap，不要凭感觉增删方法直到编译通过。

## 惰性求值与版本边界

`orElse(expensive())` 会在调用 `orElse` 前先计算参数，即使已有值；`orElseGet(() -> expensive())` 则把计算交给后续按需调用。区别是执行时机，不只是语法长短。

本课示例仅使用 Java 8 API。`ifPresentOrElse`、`or` 和 `stream` 是后续版本增加的方法，`isEmpty` 也不属于 Java 8。不要从新版本示例直接复制到 JDK 8 项目后，误以为环境或依赖出了问题。Optional 通常适合返回值设计；把它放进字段、参数或序列化模型要结合 API 约束判断。

## 自检与推演

把上例 `orElseGet` 改为 `orElse(makeFallback())`，在 `makeFallback` 中输出日志，确认已有值时是否仍执行。再设计一个可能找不到资料、也可能连接失败的查询 API，分别说明用什么结果表达这两种情况。

## 延伸核对

[Java 8 Optional API](https://docs.oracle.com/javase/8/docs/api/java/util/Optional.html) · [Java 8 函数式接口](https://docs.oracle.com/javase/8/docs/api/java/util/function/package-summary.html)
