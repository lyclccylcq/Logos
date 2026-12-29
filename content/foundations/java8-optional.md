# Optional 与缺失值处理

## 基本原理

`Optional<T>` 表示有一个非空结果，或者没有结果。查询成功但没有匹配项时可以返回空容器。查询本身失败时应保留错误信息，让调用者知道请求没有完成。

## 初始化

导入 `java.util.Optional`。确定有值用 `Optional.of("A")`，参数为 `null` 时它会抛出异常。允许传入空引用用 `Optional.ofNullable(value)`，明确没有结果用 `Optional.empty()`。

```java snippet
Optional<String> name = Optional.ofNullable("Ada");
int length = name.map(String::length).orElse(0);
System.out.println(length);
```

输出 `3`。把输入改成 `null`，转换会跳过，最终得到 0。（需导入 `java.util.*`）

## 常用操作

| 调用 | 作用 |
| --- | --- |
| `isPresent()` | 是否有值 |
| `ifPresent(action)` | 有值时执行动作 |
| `filter(test)` | 条件不满足时返回空容器 |
| `map(f)` | 转换已有值，转换结果为 null 时返回空容器 |
| `flatMap(f)` | 当 f 已返回 Optional 时，避免嵌套 |
| `orElse(x)` | 缺失时返回 x，调用前已对 x 求值 |
| `orElseGet(supplier)` | 仅在缺失时调用 supplier |
| `get()` | 直接取值，缺失时抛出 NoSuchElementException |

默认值需要执行计算时，`name.orElseGet(() -> loadName())` 只在没有名字时才调用 `loadName()`。写成 `name.orElse(loadName())` 时即使已有名字也会调用。

## 延伸核对

参考菜鸟教程的 [Optional](https://www.runoob.com/java/java8-optional-class.html)。

[Java 8 Optional API](https://docs.oracle.com/javase/8/docs/api/java/util/Optional.html) · [Java 8 函数式接口](https://docs.oracle.com/javase/8/docs/api/java/util/function/package-summary.html)
