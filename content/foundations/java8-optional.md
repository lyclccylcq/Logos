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

## 用次数定位真正出错的那一步

运行 notes-java 中的 Values.java。backup 每次被调用就把计数加 1。按执行顺序记录。

| 输入与操作 | 可见结果 | 备用函数累计执行 |
| --- | --- | --- |
| 已有 A，传给 orElse 的是 backup() | A | 1 |
| 已有 A，改用 orElseGet 传入方法引用 | A | 1 |
| ofNullable 收到 null，再用 orElseGet | backup | 2 |
| of 收到 null，后面还写着 orElseGet | 在 of 处就报错 | 2 |

若某本笔记可能不存在，先用 ofNullable 包住最外层。依次 map 到每一层的属性，遇到缺失便跳过后续转换。某一步已经返回 Optional 时用 flatMap。查不到值可以约定备用结果或在缺失时用 orElseThrow 给出明确异常。查询过程中真正抛出的错误不会因为套上容器自动变为“没找到”。

[Optional 的构造、转换与取值](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Optional.html)

## 延伸核对

参考菜鸟教程的 [Optional](https://www.runoob.com/java/java8-optional-class.html)。

[Java 8 Optional API](https://docs.oracle.com/javase/8/docs/api/java/util/Optional.html) · [Java 8 函数式接口](https://docs.oracle.com/javase/8/docs/api/java/util/function/package-summary.html)
