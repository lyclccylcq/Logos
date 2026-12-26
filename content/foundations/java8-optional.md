# Optional 与缺失值处理

## 缺失值与异常

**小案例 · 找不到昵称**　用户没填昵称时给一个默认称呼。

```java snippet
Optional<String> nick = Optional.empty();
System.out.println(nick.orElse("访客"));
```

输出 `访客`。成功查到资料且昵称为空时可以用默认值。如果连资料都没查到，要先处理查询失败。（需导入 `java.util.*`）

**回到用户查询**　约定编号 1 能查到 Ada，编号 2 没有登记。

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

## of、ofNullable 与 get

**小案例 · 可能为空的输入**　传入 null 会得到什么？

```java snippet
Optional<String> s = Optional.ofNullable(null);
System.out.println(s.isPresent());
```

输出 `false`。ofNullable 把 null 变成空容器。用 of 接收 null 会抛异常，对空容器调用 get 也会抛异常。（需导入 `java.util.*`）

**回到姓名字段**　确定用户 1 的名字为 Ada 时可用 of 包装，可空的查询结果用 ofNullable。

`Optional.of(value)` 要求值非空；`ofNullable` 根据是否为空构造有值或空容器；`empty` 表达缺失。未检查直接 `get()` 仍可能抛异常，因此“换成 Optional”不自动消除错误。根据业务选择默认值、执行替代动作或抛出明确异常，比机械 `isPresent()` 后 `get()` 更能表达意图。

## map 与 flatMap

**小案例 · 别把盒子套两层**　查到的号码已经放进 Optional 时，怎样直接取用？

```java snippet
Optional<String> tag = Optional.of("A");
Function<String, Optional<Integer>> find = s -> Optional.of(7);
System.out.println(tag.map(find) + " " + tag.flatMap(find));
```

输出 `Optional[Optional[7]] Optional[7]`。map 再包一层，flatMap 直接沿用查询返回的容器。（需导入 `java.util.*`、`java.util.function.*`）

**回到用户资料**　user 是用户对象，如果它查询个人资料的方法本身返回 Optional，就让 flatMap 接住结果。

若 `user.profile()` 本身就返回 `Optional<Profile>`，对一个 `Optional<User>` 使用 `map` 会得到嵌套容器。`flatMap` 接收返回 Optional 的转换并展开一层。先写出函数签名，再判断需要 map 还是 flatMap，不要凭感觉增删方法直到编译通过。

## 惰性求值与版本边界

**小案例 · 备用名字用得上吗**　已经有昵称时，观察备用函数会被调用几次。

```java snippet
Supplier<String> backup = () -> { System.out.print("查"); return "乙"; };
Optional<String> nick = Optional.of("甲");
System.out.print(nick.orElse(backup.get()));
System.out.print(nick.orElseGet(backup));
```

输出 `查甲甲`。orElse 的实参先求值，orElseGet 只在容器为空时执行备用函数。（需导入 `java.util.*`、`java.util.function.*`）

**回到姓名查询**　编号 1 已有名字 Ada，生成临时名字还需要一次额外查询。

`orElse(expensive())` 会在调用 `orElse` 前先计算参数，即使已有值；`orElseGet(() -> expensive())` 则把计算交给后续按需调用。区别是执行时机，不只是语法长短。

本课示例仅使用 Java 8 API。`ifPresentOrElse`、`or` 和 `stream` 是后续版本增加的方法，`isEmpty` 也不属于 Java 8。不要从新版本示例直接复制到 JDK 8 项目后，误以为环境或依赖出了问题。Optional 通常适合返回值设计；把它放进字段、参数或序列化模型要结合 API 约束判断。

### 示例 · 备用查询的调用时机

在 OptionalLesson 中约定 `name(1)` 返回 `Optional.of("Ada")`，`name(2)` 返回 `Optional.empty()`。加上下面的备用方法，对两位用户分别尝试两种调用，观察是否打印 lookup。

```java
static String makeFallback() {
    System.out.println("lookup");
    return "guest";
}
```

| 表达式 | 打印 lookup 吗 | 返回值 |
| --- | --- | --- |
| `name(1).orElse(makeFallback())` | 打印 | Ada |
| `name(1).orElseGet(OptionalLesson::makeFallback)` | 不打印 | Ada |
| `name(2).orElse(makeFallback())` | 打印 | guest |
| `name(2).orElseGet(OptionalLesson::makeFallback)` | 打印 | guest |

先把第一行拆成三句。保存 `name(1)` 的结果，再用 `String backup = makeFallback()` 算出备用名字，最后调用 `orElse(backup)`。最后一步才知道这个备用名字用不上，前一步的日志已经写出来了。第二行传入一个稍后可以调用的方法，Optional 发现已有 Ada，就没有理由再调用。只比较两个返回值会完全看漏这个差异。

再给用户名设一条至少四个字符的规则。`name(1).filter(n -> n.length() >= 4)` 和 `name(2)` 最后都为空，一个是找到后不合格，一个是没找到。若页面只需要统一显示访客，这个合并很方便。若希望分别提示“请补全名称”和“用户不存在”，就要在 filter 抹掉差别之前保留原因。连接失败还应通过明确的异常或错误结果传出，不能误导用户去重复注册。

## 自检与推演

把 `name(1).orElseGet(OptionalLesson::makeFallback)` 中的备用调用改为 `orElse(makeFallback())`，在 `makeFallback` 中输出日志，确认已有值时是否仍执行。再设计一个可能找不到资料、也可能连接失败的查询 API，分别说明用什么结果表达这两种情况。

## 延伸核对

参考菜鸟教程的 [Optional](https://www.runoob.com/java/java8-optional-class.html)。

[Java 8 Optional API](https://docs.oracle.com/javase/8/docs/api/java/util/Optional.html) · [Java 8 函数式接口](https://docs.oracle.com/javase/8/docs/api/java/util/function/package-summary.html)
