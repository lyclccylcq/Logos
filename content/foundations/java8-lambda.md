# Lambda 表达式与方法引用

## 函数式接口与匿名类

**小案例 · 函数式接口**　Java 的 Runnable 只要求实现 run 这一个抽象方法。把 `Runnable r = () -> System.out.print("好");` 交给调用者，执行 r.run() 就会打印“好”。

**小案例 · 匿名类**　定义时只写按下后做什么，调用时才响。

```java snippet
Runnable bell = new Runnable() {
    public void run() { System.out.print("叮"); }
};
bell.run();
```

输出 `叮`。匿名类临时实现了 Runnable，调用者只依赖它的 run 方法。

**回到筛选器**　输入 1 到 5，计数程序只需要一条能判断某个数是否入选的规则。

一个筛选函数可以固定遍历过程，却把“什么算符合条件”作为参数。Java 用接口表达这份可调用契约，Lambda 提供实现。它不是随意放在任何位置的独立函数值，编译器需要通过目标函数式接口判断参数与返回值类型。

下面代码可保存为 `LambdaLesson.java`，在 JDK 8 或更新版本编译运行。先预测每行输出，再执行 `javac LambdaLesson.java` 与 `java LambdaLesson`。

```java
import java.util.Arrays;
import java.util.List;
import java.util.function.Predicate;

public class LambdaLesson {
    static long count(List<Integer> values, Predicate<Integer> rule) {
        long result = 0;
        for (Integer value : values) {
            if (rule.test(value)) result++;
        }
        return result;
    }
    public static void main(String[] args) {
        List<Integer> values = Arrays.asList(1, 2, 3, 4, 5);
        Predicate<Integer> even = new Predicate<Integer>() {
            @Override public boolean test(Integer n) { return n % 2 == 0; }
        };
        System.out.println(count(values, even));
        System.out.println(count(values, n -> n % 2 == 0));
        System.out.println(count(values, n -> n > 3));
    }
}
```

三行均输出 `2`。第一种写法用匿名类提供 `test` 的实现；第二种用 Lambda 提供同一行为；第三种替换判断规则，遍历器无需改变。这里抽象的是变化的行为，不能仅理解成“少写几行代码”。

### 示例 · 两种条件的筛选结果

把第一行的 `even` 和最后一行的 `n -> n > 3` 放在一起。两次调用各有自己的 result，进入 count 时都从零开始。每行先把当前元素交给规则的 test，再决定要不要把自己的 result 加一。

| value | 偶数通过吗 | 已找到几个偶数 | 大于 3 吗 | 已找到几个大数 |
| ---: | --- | ---: | --- | ---: |
| 1 | 否 | 0 | 否 | 0 |
| 2 | 是 | 1 | 否 | 0 |
| 3 | 否 | 1 | 否 | 0 |
| 4 | 是 | 2 | 是 | 1 |
| 5 | 否 | 2 | 是 | 2 |

第一条规则选了 2 和 4，最后一条选了 4 和 5。再读第二行调用，`n` 每轮接到的就是表里的 value。把箭头右边抄到匿名类 test 的 return 后，恰好得到第一条规则，所以前两次对所有这些整数都同意，第三次只在最终数量上碰巧一样。

要比较匿名类判断偶数、Lambda 判断偶数、Lambda 判断大于 3 这三种规则，不妨把输入缩成只有 2。前两种计数打印 1，第三种打印 0，一个数就能暴露把第三行误写成偶数判断的错误。以后把一段循环改成可插拔的判断时，也可以先找一个两条规则意见相反的输入，再去核对行为。

## Lambda 语法与目标类型

**小案例 · Lambda 表达式**　给一个整数加倍。

```java snippet
IntUnaryOperator twice = n -> n * 2;
System.out.println(twice.applyAsInt(4));
```

输出 `8`。箭头左边是收到的参数，右边的表达式就是返回值。（需导入 `java.util.function.*`）

**小案例 · 语句块返回**　有多个步骤时，明确写出返回动作。

```java snippet
IntUnaryOperator step = n -> {
    int sum = n + 3;
    return sum * 2;
};
System.out.println(step.applyAsInt(1));
```

输出 `8`。先加到 4，再返回 8。块中漏掉 return，编译器就找不到所需的整数结果。（需导入 `java.util.function.*`）

**小案例 · 目标类型**　同一个“加一”表达式可以交给两个接口。

```java snippet
IntUnaryOperator a = n -> n + 1;
Function<Integer, Integer> b = n -> n + 1;
System.out.println(a.applyAsInt(2) + " " + b.apply(2));
```

输出 `3 3`。赋值左侧提供目标类型，决定参数、返回类型和调用的方法名。（需导入 `java.util.function.*`）

**小案例 · 单抽象方法检查**　接口只有一个抽象方法 run 和一个带实现的 default 方法 log，加上 @FunctionalInterface 可以通过编译。再加一个没有实现的 stop，就不再满足单抽象方法条件。

**回到偶数筛选**　`Predicate<Integer> even = n -> n % 2 == 0;` 接受整数，返回布尔值。

`n -> n % 2 == 0` 左边是参数，右边是返回表达式。多条语句要使用语句块；需要返回值时写 `return`。例如 `(a, b) -> { int sum = a + b; return sum; }`。参数类型通常可由目标接口推断，但重载和类型信息不足时，可能需要明确类型或中间变量。

函数式接口只有一个抽象方法，`default` 与静态方法不计入这一数量；与 `Object` 公共方法相对应的方法还要按规范判断。`@FunctionalInterface` 帮助编译器核对设计意图，不是让任意多方法接口变成函数式接口的魔法开关。

## 局部变量捕获

**小案例 · 有效 final**　判断 72 分能否通过时用到两个值。

```java snippet
int pass = 60;
IntPredicate ok = score -> score >= pass;
System.out.println(ok.test(72));
```

输出 `true`。score 在调用时传入，pass 来自外层局部变量。在外层重新赋值 pass 就无法编译。（需导入 `java.util.function.*`）

**小案例 · 捕获可变对象**　让任务向同一张名单添加一项。

```java snippet
List<String> names = new ArrayList<>();
Runnable add = () -> names.add("明");
add.run();
System.out.println(names);
```

输出 `[明]`。没有给 names 重新赋值，任务仍可以改变它指向的列表。（需导入 `java.util.*`）

**小案例 · this 的来源**　在类 Bell 的实例方法中写 `Runnable r = () -> System.out.print(this.getClass().getSimpleName());`。在 Bell 实例上调用 r.run() 会打印 Bell。匿名类方法中的 this 则代表匿名类实例本身。

**回到筛选门槛**　从 1 到 5 中选出大于 3 的数，可把 3 提取成局部变量 `int limit = 3;`，再写 `n -> n > limit`。

Lambda 可以读取有效 final 的局部变量，含义是它没有被再次赋值。被捕获的是引用时，引用不能重新赋值不等于对象内部不可变。向外部 `ArrayList` 添加元素仍然是副作用，并行执行时需要另外处理同步与结果汇集。

`this` 的含义也不同：Lambda 中的 `this` 来自外围上下文，而匿名类有自己的实例 `this`。把匿名类机械替换成 Lambda 前，应检查行为和作用域是否真的相同。

## 方法引用

**小案例 · 静态方法引用**　`java.util.function.Function<String, Integer> read = Integer::parseInt;` 让 read.apply("12") 得到 12。调用的静态方法直接接收字符串。

**小案例 · 绑定对象的方法引用**　`java.util.function.Consumer<String> show = System.out::println;` 已经固定了输出对象。调用 show.accept("好") 就打印“好”。

**小案例 · 由参数提供接收者**　数一数地名有多长。

```java snippet
Function<String, Integer> size = String::length;
System.out.println(size.apply("杭州"));
```

输出 `2`。传入的字符串就是方法接收者，相当于写 `s -> s.length()`。（需导入 `java.util.function.*`）

**小案例 · 构造方法引用**　把创建列表的动作推迟到使用时。

```java snippet
Supplier<List<Integer>> make = ArrayList::new;
System.out.println(make.get() == make.get());
```

输出 `false`。每次 get 都调用一次构造方法，因此产生两个列表。（需导入 `java.util.*`、`java.util.function.*`）

**回到计数**　若有静态方法 `Rules.isEven(int n)` 可以判断偶数，向计数函数传入 `Rules::isEven` 就能复用它。

当 Lambda 只是调用某个已有方法时，可考虑方法引用：`Integer::parseInt` 可对应接收字符串并返回整数的函数，`System.out::println` 可对应输出一个参数的消费者，`ArrayList::new` 可对应构造器调用。仍需要先知道目标接口签名，不能只根据双冒号猜参数数量。

## 自检与推演

把筛选条件改成“奇数且大于 2”，先用一条 Lambda，再用两个 Predicate 组合。解释为何给 `rule` 重新赋值和改变 `values` 内部元素是两件不同的事。再尝试在 Lambda 中修改捕获的局部计数器，观察编译器为什么拒绝。

正整数样本上可写 `n -> n % 2 != 0 && n > 2`。分别声明两个 `Predicate<Integer>` 变量 odd 和 large 后，传入 `odd.and(large)` 会选中 3、5。给 rule 换一条规则只改变接下来调用谁，修改列表元素则改变传入的值。局部计数器若在 Lambda 中被重新赋值就不再满足有效 final 的要求，把计数留在 count 的循环里即可。

## 延伸核对

参考菜鸟教程的 [Lambda 表达式](https://www.runoob.com/java/java8-lambda-expressions.html)。

[Java 8 Lambda 教程](https://docs.oracle.com/javase/tutorial/java/javaOO/lambdaexpressions.html) · [Java 8 方法引用](https://docs.oracle.com/javase/tutorial/java/javaOO/methodreferences.html)
