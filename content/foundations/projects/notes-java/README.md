# Java 的编译、启动与运行结果

先按 Java 第一课安装 JDK 21。终端进入解压后的 notes-java 目录，用 `javac -version` 和 `java -version` 核对版本。每次只做当前课程对应的练习，无需外部库。

## 编译器的 11 次判定

打开 Checks.java，只读 PAIRS 中的短例子。每个字符串单独作为 Trial.java 的内容。先盖住第二个字符串，自己改完再比较。执行 `javac -encoding UTF-8 Checks.java`，随后 `java Checks`。输出从 1 到 11，每行都是序号、false、true。检查器只会编译两份代码，不会运行里面的类，后半段的检查器实现可以跳过。

| 组号 | 修改的条件 |
| --- | --- |
| 1、3 | 抽象方法去掉方法体，允许子类实现 |
| 2 | 局部变量拿掉访问修饰符 |
| 4、5 | final 参数不再重新赋值，区分修改数组元素与换数组 |
| 6、7 | 找出未赋值的局部变量和可能漏赋值的 final 字段 |
| 8 | 通过参数指定实例 |
| 9 | 文件名是 Trial.java，顶层 Page 不能是 public |
| 10 | 指明父类与接口的同名字段 |
| 11 | 接口里的数组引用不能换，元素可以改变 |

第 9 组再试一次。打开 Hidden.java，执行 `javac -encoding UTF-8 Hidden.java`，能看到 Entry.class。执行 `java Entry` 会提示找不到合适的入口。这是有意设置的失败。只把 private 改成 public，保存并重复上面两条命令，应该打印 opened。在 JDK 21 默认设置下完成，不启用预览特性。

## 六个独立实验

先用 `javac -encoding UTF-8 Amounts.java` 编译，再用 `java Amounts` 运行。换课时把两个命令中的 Amounts 换成表里对应的类名。

| 类名 | 先猜 | 核对重点 |
| --- | --- | --- |
| Amounts | 一百亿的平方能放进 long 吗 | 10000000001、1 后跟 20 个零、3.33 和余下 0.01，最后拒绝人数为 0 |
| Dispatch | 编译器能看到哪个参数类型 | page note 7 和 Base Note |
| Order | 哪次比较能看到子类打印 | compare as Star、−1、1，去重后 [2, 1]，排序后 [1, 2] |
| Exit | finally 会不会改写返回 | 默认 try finally 9，下一行 end |
| Archive | 被忽略的预览字段是什么 | A null，下一行 false |
| Relay | 调用有没有经过中间对象 | note 2、fixed note 2、dynamic note 2 |

## 怎么知道自己读懂了

- Amounts 先读前两行输出。异常处理还没学过时，把人数检查留到异常课再读。把 share 调用的人数与 left 算式中乘的人数都从 3 改到 4，余数应为 0.00。若只改第一处，错误的余数会是 2.50。
- Dispatch 只把 main 中 ref 的声明类型换成 Note，重新编译。第二行变为 Note Note。
- Order 的前两次比较由代码显式调用。不要推断不同树实现内部恰好会比较几次。把第二条笔记的编号改成 2，两种集合都只留一项。
- Exit 故意演示不良写法。运行 `java -ea Exit` 会在断言处报错。删掉 finally 内的 `return 9;` 并重新编译，再次带 -ea 运行，预期 try finally 7 和 end。
- Archive 只读本次运行自己生成的内存数据，勿改成加载外部对象。移除 transient 后重新编译，观察预览字符串能否带回来。
- Relay 只代理一个业务方法。把最后一行的 dynamic 改为 target，观察最后一行的前缀消失。对照 InvocationHandler，找到代理如何把成功结果和失败交给调用方。

## 方法引用、流与缺失值

- 用 `javac -encoding UTF-8 Actions.java` 编译，运行 `java Actions`。应依次为 2 3、6 7 和 false。第一项调用时提供 AB，第二项在创建时已经绑定 cat。最后一行先判断是否为空，所以不访问 null 的长度。把 and 前后的两个谓词换个顺序，重新运行会在最后一行抛出异常，核对后恢复。
- 用 `javac -encoding UTF-8 Values.java` 编译，运行 `java Values`。前四行是 A 1、A 1、backup 2、failed at of 2，数字是备用函数累计执行次数。后三个表达式里只有遇到空 Optional 时才执行了备用函数。再看最后两行的 [x!, y] 和 consumed。前一行演示可变元素被共用，后一行演示这次 JDK 检测到同一条流被再次使用。
- 练习先学流再学 Optional 时，可先读 Values.java 后半段。学到 Optional 再回到上半段。若只希望得到带感叹号的新字符串，可用 map 生成新值并收集，在新结果与原列表分别检查。

## 对照情景问答

- 在迭代器课，运行 `javac -encoding UTF-8 Walk.java` 和 `java Walk`。两次 hasNext 都是 true，然后才依次读到 A、空串、B。最后剩下 [A, B]。把删除条件取反，重新运行，留下的空字符串打印起来很像空列表。试着再输出 titles.size()，结果应为 1。
- 学完流的收集和归约，运行 `javac -encoding UTF-8 Rules.java` 和 `java Rules`。四行分别为 true true false、letters 5、3 7、[B, C] []。改动比较对象的位置、将过滤条件改为长度至少 3、注释掉 setCharAt，每次只做一处改变，重新编译并观察哪行不同。
