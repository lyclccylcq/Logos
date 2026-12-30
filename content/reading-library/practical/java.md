# Java 遍历与函数 · 情景问答

## 1. 边遍历边删掉空标题，为什么要区分列表和迭代器？

列表保存元素，迭代器保存这次走到哪里。遍历时绕开迭代器直接改变普通列表的结构，可能让它记住的位置失效。不能依赖某次恰好没抛异常来证明写法安全。

### 自己跟踪三个元素

在支持删除的 ArrayList 里依次放 A、空串、B。每轮先问 hasNext，再用 next 取到当前项。读到 A 不删。读到空串，调用同一个迭代器的 remove。再读取，仍能得到 B。最后原列表是 A、B。

### 追问

换成 Arrays.asList 直接返回的固定长度列表，读取可以，删除不受支持。需要修改长度时先复制到可变的 ArrayList。对支持删除的迭代器，同一次 next 之后也不能连删两次。

[Iterator 的操作约定](https://docs.oracle.com/javase/8/docs/api/java/util/Iterator.html)

## 2. 同一个筛选方法怎样分别挑出长标题和紧急标题？

把不变的遍历过程和可以替换的判断规则分开。接口可以约定一个方法，接收一个标题，返回是否保留。筛选函数接收标题列表和实现这个接口的对象。

### 从同一份输入走两次

三条标题依次是 A、ABCD、!B。第一条规则要求长度至少 3，留下 ABCD。第二条规则要求以感叹号开头，留下 !B。列表和循环一行都不需要改，只换交给函数的规则。执行时每走到一项，循环才把这一项交给规则。

### 追问

如果一开始就算好一个布尔值传入，三条标题只能共用同一个判断结果。要根据每项的内容作判断，就应传递能接收该项的行为，或把判断显式写在循环里。

[Java 接口](https://docs.oracle.com/javase/tutorial/java/IandI/createinterface.html) · [Java 教程中的行为参数示例](https://docs.oracle.com/javase/tutorial/java/javaOO/lambdaexpressions.html)

## 3. 为什么 String 的同一个实例方法，可以配两种参数个数的函数？

先看方法引用左侧有没有绑定对象，再看目标函数接口要传进几个参数。以下讨论 String 的单参数 startsWith 方法。

### 用一句话展开两种写法

令 s 为 ABC。把 `s::startsWith` 作为 `Predicate<String>` 使用，调用 test 时只给一个前缀 A。它相当于执行 `s.startsWith("A")`，得到 true。对象早已选好。

把 `String::startsWith` 作为 `BiPredicate<String,String>` 使用，调用 test 时要给 ABC 和 A。第一个参数提供接收者，第二个才是要检查的前缀。

### 追问

若在第二种写法里把两个字符串对调，就会问 A 是否以 ABC 开头，结果变成 false。先写出等价调用，再数参数，能避免只背双冒号的形状。

[方法引用](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.13) · [Java 8 方法引用](https://docs.oracle.com/javase/tutorial/java/javaOO/methodreferences.html)

## 4. 给同一批标题做筛选、转换和记录，三个接口怎么选？

先在纸上写输入和输出。判断能否保留，输入字符串输出布尔值，可用 Predicate。转换成另一项值，可用 Function。只要产生记录动作而不返回下一项值，可用 Consumer。

### 走一遍筛选链

输入 A、ABC、DE。先检查长度至少 2，A 被筛掉。再取长度，得到 3、2。最后依次打印这两个数。打印函数只负责消费值，不提供下游要继续计算的整数。

### 追问

如果需要一个没有参数、调用时才给默认标题的函数，可用 Supplier。把“现在已经算出的默认值”和“以后需要时再求值的办法”分清，才能解释一些重复工作来自哪里。

[常见函数接口](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/function/package-summary.html) · [Function 组合规则](https://docs.oracle.com/javase/8/docs/api/java/util/function/Function.html)

## 5. 用 Stream 筛选出了新列表，为什么旧列表中的标题也变了？

把列表对象和里面的笔记对象分开画。过滤可以生成另一个容器，里面仍可能放着同一批对象的引用。得到新容器没有承诺为每条记录做深拷贝。

### 两个动作分开试

旧列表放笔记 7 和 9。过滤后把编号 7 的引用收进一个新的 ArrayList。在新列表里把第一个对象的标题从 A 改成 B，回到旧列表也读到 B。再把这个引用从新列表移除，旧列表仍含两个对象。一次改了对象，一次改了容器。

### 追问

只需要标题快照时，可提取当时的不可变字符串。需要独立编辑时，再决定哪些字段要复制，特别检查嵌套的可变集合。仅复制最外层还可能共享内部数据。

[流的使用范围](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html) · [流与副作用](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/package-summary.html)

## 6. 为什么顺序执行看起来正常的减法，不能直接用作并行归约规则？

分块后的归约需要把各块结果再合起来。若换一下括号就得到不同的答案，执行器不能保证所有合法的分组都符合业务要求。

### 让同一组数得出两个结果

用 9、4、2。先算 9−4 再减 2 得 3。先算 4−2 再从 9 里减它得 7。减法不满足结合律。把初值设成 0 也救不了，0−9 并不等于 9，0 对这种操作不是合适的单位元。

### 追问

如果业务规则是“从余额 9 扣掉两笔支出 4 和 2”，对这些小整数可以先用加法把支出合为 6，再用余额减一次得到 3。涉及逐笔限额或中间余额判断时，又要保留顺序。

[Java 8 Collector 契约](https://docs.oracle.com/javase/8/docs/api/java/util/stream/Collector.html) · [Collectors API](https://docs.oracle.com/javase/8/docs/api/java/util/stream/Collectors.html) · [Stream归约契约](https://docs.oracle.com/javase/8/docs/api/java/util/stream/Stream.html)

## 7. 查询已经命中，为什么还会访问备用仓库？

先看调用时传入的是现成结果，还是一段以后才会执行的行为。Java 会在进入方法前计算普通实参。结果即使最终不用，计算它的动作也可能已经发生。

### 给备用读取加一个计数

已经查到 A。调用 `result.orElse(load())` 时先执行 load，计数变 1，再返回 A。把计数归零，改成 `result.orElseGet(() -> load())`，本次返回 A，计数为 0。换成空结果，两种写法都会调用一次 load，前提是调用本身成功。

### 追问

如果备用结果本来就是常量，用 orElse 很直接。若涉及写入或收费，先重新审视这种副作用是否适合作为默认值。仅靠延迟求值也不能保证跨多次调用只执行一次。

[Optional 的构造、转换与取值](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Optional.html) · [Java 8 Optional API](https://docs.oracle.com/javase/8/docs/api/java/util/Optional.html)
