# 基础教程逐节案例检查表

本轮核对了 17 个领域的 99 节原创课，范围是“自检与推演”之前的 296 个讲解小节。原来有 293 个小节只有一个标为“小案例”的例子，另外 3 个小节已有多个例子。拆分后有 293 个小节提供多个例子，3 个只讲单项操作。小案例从 300 个增至 1,103 个，合并演示和边界对照也计入案例数。课程编号、讲解小节标题、原有综合程序和自检入口保留。

## 怎样判断还要不要拆

从一个小节中间开始读，遮住前面的文字和代码。如果需要借用上文的变量、公式符号、对象或操作结果，先补上本地输入。能分别提问、分别做错的操作，各配一个可以独立判断结果的案例。对照两个操作时，先分别演示，再放到同一个场景里。单一操作可以只用一个案例。

- [循环](../content/foundations/java-control.md)把前置检查、后置检查、退出和跳过分开。两次都从 1 数到 4，遇到 3 时用 `break` 输出 `12`，改用 `continue` 输出 `124`。每段都重新定义循环变量。
- [训练方法](../content/foundations/llm-alignment.md)中，PPO 单独算新旧概率的比值，DPO 比较胜者相对败者的偏好，GRPO 计算同组回答偏离均分的程度，然后才比较三种训练输入。
- [Compose](../content/foundations/android-compose.md)把记住对象、观察状态、恢复少量状态分别演示。双按钮例子就地给出按钮实现和状态持有者。

## 维护与验证

表内的案例按出现顺序列出，用斜线分隔。同节还要检查标题没有点明的操作，例如判断空数组与判断空引用。新增或删改知识点时，先核实内容，再更新这一行。

`node --test tests/foundation-examples.test.mjs` 逐节比对案例名称、顺序、正文及回到综合案例的位置。安装 JDK 后，测试还把标注了预期输出的独立 Java 代码分别放入各自的类中，编译并核对结果。检查表记录人工判断，自动检查不能判断新的解释是否遗漏了概念，也不能代替设备上的 Android 测试。

| 课程 | 讲解小节 | 独立案例与对照 |
| --- | --- | --- |
| [Java 程序的编译、运行与变量](../content/foundations/java-values.md) | 源文件、编译器与 JVM | 源文件 / 编译器 / JVM / JDK 与工具 / 从源码到运行 |
| [Java 程序的编译、运行与变量](../content/foundations/java-values.md) | main 入口与命令行参数 | main 入口 / 入口修饰符 / 命令行参数 / 重新编译 / 大小写 / 行注释 |
| [Java 程序的编译、运行与变量](../content/foundations/java-values.md) | 类型、值和变量各是什么 | 值与字面量 / 类型约束 / 变量读取 / 基本值复制 / 引用与 null |
| [Java 程序的编译、运行与变量](../content/foundations/java-values.md) | 局部变量的初始化 | 局部变量初始化 |
| [基本数据类型与类型转换](../content/foundations/java-numbers.md) | 变量的声明与赋值 | 变量声明 / 赋值与更新 / final |
| [基本数据类型与类型转换](../content/foundations/java-numbers.md) | 八种基本数据类型 | byte / short / int / long / float / double / char / boolean / 按含义选类型 |
| [基本数据类型与类型转换](../content/foundations/java-numbers.md) | 整数除法与类型转换 | 整数除法 / 显式类型转换 / 转换时机 / 金额舍入 |
| [基本数据类型与类型转换](../content/foundations/java-numbers.md) | 数值提升与整数溢出 | 数值提升 / 整数溢出 |
| [算术、比较与逻辑运算符](../content/foundations/java-operators.md) | 用除法和余数定位 | 算术优先级 / 整数商 / 余数定位 / 商与余数核对 |
| [算术、比较与逻辑运算符](../content/foundations/java-operators.md) | 比较表达式产生布尔值 | 相等判断 / 范围比较 / 不等判断 |
| [算术、比较与逻辑运算符](../content/foundations/java-operators.md) | 组合多个条件 | 逻辑与 / 逻辑或 / 逻辑非 / 组合条件 |
| [算术、比较与逻辑运算符](../content/foundations/java-operators.md) | 短路求值与括号 | 与运算短路 / 或运算短路 / 括号分组 |
| [条件语句 if、else 与 switch](../content/foundations/java-branches.md) | if 和 else 怎样选择语句 | if 条件 / else 备选分支 / 分支赋值 |
| [条件语句 if、else 与 switch](../content/foundations/java-branches.md) | 多个条件同时成立时怎么办 | else if 优先级 / 独立 if |
| [条件语句 if、else 与 switch](../content/foundations/java-branches.md) | 用 switch 匹配固定选项 | case 匹配 / default / break 与贯穿 / 按键选择 |
| [for、while 循环与退出条件](../content/foundations/java-control.md) | 循环变量与每轮输入 | 循环变量 / 跨轮累加 |
| [for、while 循环与退出条件](../content/foundations/java-control.md) | for 的初始化、条件与更新 | 初始化 / 循环条件 / 更新式 / for 执行顺序 / return 提前返回 |
| [for、while 循环与退出条件](../content/foundations/java-control.md) | 什么时候用 while，什么时候要提前退出？ | while 前置检查 / do while 后置检查 / break 退出循环 / continue 跳过本轮 / 条件运算符 / 两种跳转的配合 |
| [数组的声明、下标与遍历](../content/foundations/java-arrays.md) | 数组下标从 0 开始 | 数组声明 / 下标取值 |
| [数组的声明、下标与遍历](../content/foundations/java-arrays.md) | 数组初始化与遍历 | 默认初始化 / 按下标遍历 / 增强 for |
| [数组的声明、下标与遍历](../content/foundations/java-arrays.md) | 复制数组与共享引用 | 共享引用 / 复制数组 / 指定副本长度 / 修改后的对照 |
| [数组的声明、下标与遍历](../content/foundations/java-arrays.md) | 遍历时的下标边界 | 有效边界 / 空数组 / 空引用 |
| [方法的声明、调用与重载](../content/foundations/java-methods.md) | 方法签名与参数 | 方法签名 / 形参与实参 / 静态方法 |
| [方法的声明、调用与重载](../content/foundations/java-methods.md) | 调用顺序与返回位置 | 嵌套调用 / 返回位置 |
| [方法的声明、调用与重载](../content/foundations/java-methods.md) | 返回值与参数的变化 | 返回值 / void / 基本类型传参 / 修改数组元素 |
| [方法的声明、调用与重载](../content/foundations/java-methods.md) | 方法重载 | 按类型重载 / 按个数重载 |
| [类、字段与构造方法](../content/foundations/java-classes.md) | 实例字段与局部变量 | 实例字段 / 局部变量 / 字段和局部量对照 |
| [类、字段与构造方法](../content/foundations/java-classes.md) | 构造方法与 new | 对象创建 / 构造方法 / 静态字段 / 默认构造方法 |
| [类、字段与构造方法](../content/foundations/java-classes.md) | this 与实例字段的访问 | this 区分同名变量 / 接收对象 / private 访问边界 |
| [对象引用与方法的值传递](../content/foundations/java-objects.md) | 同一对象的多个引用 | 引用别名 / 对象封装 |
| [对象引用与方法的值传递](../content/foundations/java-objects.md) | Java 的参数传递始终是值传递 | 复制引用后修改对象 / 形参重新赋值 / 两种写入的顺序 |
| [对象引用与方法的值传递](../content/foundations/java-objects.md) | 用一份可以运行的程序分清两种改变 | 修改共享对象 / 换一个引用 / 共享后分离 |
| [对象引用与方法的值传递](../content/foundations/java-objects.md) | 用 == 验证两个引用是否指向同一个对象 | 对象身份 |
| [接口、继承与多态](../content/foundations/java-dispatch.md) | 接口与实现类 | 接口约定 / 实现接口 / 继承 / super 调用 |
| [接口、继承与多态](../content/foundations/java-dispatch.md) | 方法重写与重载 | 重写与运行时分派 / 重载与静态类型 / 重写和重载对照 |
| [接口、继承与多态](../content/foundations/java-dispatch.md) | 抽象类和接口的适用场景 | 抽象类复用流程 / 接口组合能力 / 组合替换策略 |
| [String 与 StringBuilder](../content/foundations/java-text.md) | 字符、下标与子串 | length 与代码单元 / charAt 取一格 / indexOf 定位 / substring 区间 / 文本转数值 |
| [String 与 StringBuilder](../content/foundations/java-text.md) | split 分割与空字段 | split 基本切分 / 保留尾部空字段 / isEmpty 判断 / 正则分隔符 |
| [String 与 StringBuilder](../content/foundations/java-text.md) | 字符串的内容比较 | 引用比较 / equals 内容比较 / 字面量共享 |
| [String 与 StringBuilder](../content/foundations/java-text.md) | String 的不可变性与 StringBuilder | trim 不改原文 / append 原地追加 / toString 保留快照 |
| [String 与 StringBuilder](../content/foundations/java-text.md) | 逐行读取与综合案例 | hasNextLine 检查 / nextLine 读取 / 循环逐行读取 |
| [集合框架概览](../content/foundations/java-collections.md) | 从定长数组到可增长的容器 | 数组定长 / 列表增长 |
| [集合框架概览](../content/foundations/java-collections.md) | 接口声明操作，实现类创建对象 | 接口变量 / 替换实现 |
| [集合框架概览](../content/foundations/java-collections.md) | 按要保留的信息选择接口 | List 保序 / Set 去重 / Map 按键查询 / Queue 排队 / Collection 边界 / 容器选型 |
| [List 接口与 ArrayList](../content/foundations/java-list.md) | 下标与元素个数 | size 计数 / isEmpty 判空 / get 定位 / 末项下标 |
| [List 接口与 ArrayList](../content/foundations/java-list.md) | 删除位置和删除值 | remove 按位置 / remove 按值 / 删除方式对照 |
| [List 接口与 ArrayList](../content/foundations/java-list.md) | 修改已有元素与插入新元素 | set 替换 / add 插入 / 替换与插入对照 |
| [Set 接口与 HashSet](../content/foundations/java-set.md) | 成员与重复元素 | 重复判定 / contains 查询 / 签到去重 |
| [Set 接口与 HashSet](../content/foundations/java-set.md) | 用 add 的返回值决定是否发放 | add 返回值 |
| [Set 接口与 HashSet](../content/foundations/java-set.md) | 先定清楚什么算同一种 | 统一输入格式 / 选择去重依据 |
| [Map 接口与 HashMap](../content/foundations/java-map.md) | 键、值和映射 | 键与值 / put 覆盖 / get 查值 |
| [Map 接口与 HashMap](../content/foundations/java-map.md) | 先查旧值，再写新值 | 缺省值 / 读改写计数 |
| [Map 接口与 HashMap](../content/foundations/java-map.md) | 什么时候要删除键 | 删除键 / 缺键与 null / 零值与删除对照 |
| [Queue 接口与 ArrayDeque](../content/foundations/java-queue.md) | 队首、队尾与先进先出 | offer 入队 / 先进先出 / 优先队列 |
| [Queue 接口与 ArrayDeque](../content/foundations/java-queue.md) | 查看与取出有什么区别 | peek 查看 / poll 取出 / 空队列 / 查看与取出对照 |
| [Iterator 迭代器与遍历](../content/foundations/java-iteration.md) | hasNext 和 next | hasNext 检查 / next 前进 / 检查与读取配合 |
| [Iterator 迭代器与遍历](../content/foundations/java-iteration.md) | 使用迭代器删除当前元素 | 迭代器删除 / 下标跳项 |
| [Iterator 迭代器与遍历](../content/foundations/java-iteration.md) | 哪些操作有先后要求 | 读取越界 / 删除时序 |
| [ArrayList 与 LinkedList 的存储方式](../content/foundations/java-list-storage.md) | 数组中的连续位置 | 数组定位 / 中间插入 / 容量不足时扩容 / 均摊搬移成本 |
| [ArrayList 与 LinkedList 的存储方式](../content/foundations/java-list-storage.md) | 双向链表中的前后关系 | 沿节点查找 / 已定位后的插入 |
| [ArrayList 与 LinkedList 的存储方式](../content/foundations/java-list-storage.md) | 用同一段程序比较行为 | 两种列表的结果 / 重复定位成本 |
| [HashMap 的键查找与 equals、hashCode](../content/foundations/java-hash.md) | 先定义什么叫同一本书 | equals 判等 / hashCode 约定 |
| [HashMap 的键查找与 equals、hashCode](../content/foundations/java-hash.md) | 把候选位置和相等判断分开 | 候选桶 / 桶内核对 |
| [HashMap 的键查找与 equals、hashCode](../content/foundations/java-hash.md) | 用两个相同编号和一次碰撞验证 | 相等键覆盖 / 哈希碰撞 |
| [HashMap 的键查找与 equals、hashCode](../content/foundations/java-hash.md) | 为什么要求相等的键有相同的哈希码 | 相等键的哈希一致性 / 可变键 |
| [泛型、装箱与通配符](../content/foundations/java-generics.md) | 类型检查与强制转换 | 泛型类型检查 / 强制类型转换 |
| [泛型、装箱与通配符](../content/foundations/java-generics.md) | 泛型方法与装箱 | 泛型方法 / 装箱 / 拆箱 / 泛型和装箱配合 |
| [泛型、装箱与通配符](../content/foundations/java-generics.md) | 通配符的读写限制 | 泛型不变性 / extends 上界 / super 下界 / 通配符读写对照 |
| [异常处理与异常传播](../content/foundations/java-exceptions.md) | 异常的抛出与传播 | throw 主动抛出 / 异常传播 |
| [异常处理与异常传播](../content/foundations/java-exceptions.md) | try、catch 与 finally | try 执行边界 / catch 选择 / finally 收尾 / 异常流程对照 |
| [异常处理与异常传播](../content/foundations/java-exceptions.md) | 捕获范围与循环边界 | 逐项捕获 / 整批捕获 / 受检异常 / 非受检异常 / throws 声明传播 |
| [文件 I/O 与资源关闭](../content/foundations/java-resources.md) | 字节流、字符流与编码 | 字节流 / 字符流 / 字符编码 / 字节解码 / 中文往返转换 / flush 刷新缓冲 |
| [文件 I/O 与资源关闭](../content/foundations/java-resources.md) | 文件路径与缓冲读取 | 相对路径 / 缓冲读取 |
| [文件 I/O 与资源关闭](../content/foundations/java-resources.md) | 逐行读取与文件末尾 | 空行 / 文件末尾 / 逐行读取 |
| [文件 I/O 与资源关闭](../content/foundations/java-resources.md) | try-with-resources 自动关闭文件 | 自动关闭 / 异常时关闭 |
| [序列化与反序列化](../content/foundations/java-serialization.md) | 给数据约定一种格式 | 序列化 / 反序列化 / 字段次序 / writeInt 固定宽度 / writeUTF 长度前缀 |
| [序列化与反序列化](../content/foundations/java-serialization.md) | 在内存里完整往返一次 | 字节数组往返 / 字段完整性 |
| [序列化与反序列化](../content/foundations/java-serialization.md) | 为什么要保留版本号 | 版本识别 / 格式兼容 |
| [反射与方法调用](../content/foundations/java-reflection.md) | 直接调用与运行时查找 | 直接调用 / 运行时查找 / 允许列表 |
| [反射与方法调用](../content/foundations/java-reflection.md) | Class 与 Method | Class 类型对象 / Method 方法描述 / 静态嵌套类 |
| [反射与方法调用](../content/foundations/java-reflection.md) | getMethod 与 invoke | getMethod 查签名 / invoke 指定接收者 / 返回值装箱 |
| [反射与方法调用](../content/foundations/java-reflection.md) | 反射调用中的异常 | 查找失败 / 执行失败 / 按失败阶段定位 |
| [接口与动态代理](../content/foundations/java-proxy.md) | 调用方、代理对象和真实对象 | 目标对象 / 调用方 / 代理转发 / 三种角色配合 |
| [接口与动态代理](../content/foundations/java-proxy.md) | 让一次调用经过处理器 | InvocationHandler / 创建动态代理 / 转交真实方法 |
| [接口与动态代理](../content/foundations/java-proxy.md) | 按输出追踪调用路径 | 正常返回次序 / 失败路径 |
| [用接口传递行为](../content/foundations/java-functions.md) | 从一个布尔表达式到一个接口 | 布尔判断 / 函数式接口 |
| [用接口传递行为](../content/foundations/java-functions.md) | 同一段遍历，两种判断 | 遍历骨架 / 替换规则 |
| [用接口传递行为](../content/foundations/java-functions.md) | 调用发生在哪一步 | 延迟执行 / 结果隔离 |
| [JVM 栈帧、堆对象与引用](../content/foundations/jvm-memory.md) | 栈帧与调用顺序 | 栈帧 / 后进先出 / 局部变量表 / 操作数栈 |
| [JVM 栈帧、堆对象与引用](../content/foundations/jvm-memory.md) | 堆与对象引用 | 堆对象 / 同一对象的引用 / 跨帧传参 |
| [JVM 栈帧、堆对象与引用](../content/foundations/jvm-memory.md) | 逻辑区域与物理布局 | 逻辑归属 / 逃逸分析与分配 / 程序计数器 / 方法区与元空间 |
| [类加载、链接与初始化](../content/foundations/jvm-loading.md) | 类文件与运行时类型 | 类文件 / 运行时类身份 |
| [类加载、链接与初始化](../content/foundations/jvm-loading.md) | 加载、链接和初始化的先后关系 | 加载 / 校验 / 准备 / 解析 / 类初始化 / 常量内联 |
| [类加载、链接与初始化](../content/foundations/jvm-loading.md) | 类加载器的父级委派 | 父级委派 / 插件可见性 |
| [类加载、链接与初始化](../content/foundations/jvm-loading.md) | 加载阶段的错误定位 | 类定义缺失 / 字节码版本 / 方法签名不匹配 |
| [对象可达性与垃圾回收](../content/foundations/jvm-gc.md) | 根对象与可达性 | GC Roots / 可达路径 / 循环引用 |
| [对象可达性与垃圾回收](../content/foundations/jvm-gc.md) | 回收算法与分代 | 标记清扫 / 复制回收 / 整理与碎片 / 分代 |
| [对象可达性与垃圾回收](../content/foundations/jvm-gc.md) | 回收过程中的暂停 | 应用暂停 / 并发回收 |
| [对象可达性与垃圾回收](../content/foundations/jvm-gc.md) | 回收资格与执行时机 | 回收资格 / 显式回收请求 |
| [JVM 内存故障排查](../content/foundations/jvm-diagnostics.md) | 内存不足、泄漏与栈溢出 | 内存不足 / 内存泄漏 / 栈溢出 / 按区域区分故障 |
| [JVM 内存故障排查](../content/foundations/jvm-diagnostics.md) | 堆趋势与保留路径 | 堆趋势 / 保留路径 |
| [JVM 内存故障排查](../content/foundations/jvm-diagnostics.md) | 堆外内存与线程栈 | 堆外内存 / 线程栈开销 |
| [JVM 内存故障排查](../content/foundations/jvm-diagnostics.md) | 最小排查记录 | 可复查的故障记录 / 对照验证假设 |
| [进程、线程与线程池](../content/foundations/concurrency-execution.md) | 线程与任务的区别 | 进程与线程 / 任务与执行者 / 并发交错 / 并行执行 / run 直接调用 / start 启动 / join 等待 |
| [进程、线程与线程池](../content/foundations/concurrency-execution.md) | 线程池的工作队列与容量 | 工作队列 / 池容量与拒绝 / 吞吐不足 / 线程饥饿 |
| [进程、线程与线程池](../content/foundations/concurrency-execution.md) | 线程状态与取消 | RUNNABLE / BLOCKED / WAITING / TIMED_WAITING / 响应中断 / 取消 Future / 虚拟线程边界 |
| [原子性、可见性与有序性](../content/foundations/concurrency-memory.md) | 原子性与丢失更新 | 原子更新 / 丢失更新 / volatile 的边界 |
| [原子性、可见性与有序性](../content/foundations/concurrency-memory.md) | 可见性与有序性 | 可见性 / 有序性 / 正确发布数据 |
| [原子性、可见性与有序性](../content/foundations/concurrency-memory.md) | happens-before 关系 | join 建立的顺序 / 锁的传递保证 |
| [互斥锁与 CAS](../content/foundations/concurrency-coordination.md) | 临界区与监视器锁 | 临界区 / 互斥访问 / 监视器身份 / 死锁 |
| [互斥锁与 CAS](../content/foundations/concurrency-coordination.md) | CAS 操作与重试 | CAS 比较交换 / 失败后重试 / ABA |
| [互斥锁与 CAS](../content/foundations/concurrency-coordination.md) | 安全更新的范围 | 跨字段不变量 / 锁与原子变量的范围 |
| [条件等待与线程通知](../content/foundations/concurrency-wait.md) | 检查条件与释放监视器 | 等待条件 / wait 释放监视器 / sleep 保留锁 / 虚假唤醒 |
| [条件等待与线程通知](../content/foundations/concurrency-wait.md) | 通知之后的锁竞争 | notifyAll 通知 / 竞争后重查条件 |
| [线程协作工具与任务隔离](../content/foundations/concurrency-tools.md) | CountDownLatch 与一次性完成条件 | countDown 递减 / await 等待完成 / 一次性使用 |
| [线程协作工具与任务隔离](../content/foundations/concurrency-tools.md) | Semaphore 与可重复使用的许可 | 许可获取 / 归还许可 |
| [线程协作工具与任务隔离](../content/foundations/concurrency-tools.md) | 队列与线程局部值 | BlockingQueue 交接 / ThreadLocal 隔离 / 线程复用清理 / 协作工具选择 |
| [Redis 数据类型与基础命令](../content/foundations/redis-model.md) | 键、值与命令 | 键与值 / 哈希字段 / 整数自增 / 设置有效期 |
| [Redis 数据类型与基础命令](../content/foundations/redis-model.md) | 数据类型的选择 | 字符串计数 / 集合去重 / 有序集合 / 列表顺序 / 访问统计选型 |
| [Redis 数据类型与基础命令](../content/foundations/redis-model.md) | 单条命令的原子性 | 原子命令 / Pipeline / 多步原子操作 |
| [键的过期时间与内存淘汰](../content/foundations/redis-expiry.md) | TTL 与逻辑过期 | TTL 读数 / 逻辑过期 / 物理清理 |
| [键的过期时间与内存淘汰](../content/foundations/redis-expiry.md) | maxmemory 与淘汰 | 内存上限 / 内存淘汰 / 拒绝写入 / 淘汰与拒绝 / 淘汰范围 |
| [Redis 持久化与故障恢复](../content/foundations/redis-durability.md) | 确认写入与持久保存 | 写入确认 / 持久化时点 |
| [Redis 持久化与故障恢复](../content/foundations/redis-durability.md) | RDB 快照与 AOF 日志 | RDB 快照 / AOF 日志 / 恢复方式对照 |
| [Redis 持久化与故障恢复](../content/foundations/redis-durability.md) | 复制进度与故障切换 | 复制滞后 / 故障切换 |
| [Cache Aside 与缓存一致性](../content/foundations/redis-cache.md) | 缓存命中与回源 | 缓存命中 / 回源查询 / 缓存回填 / 两次读取对照 |
| [Cache Aside 与缓存一致性](../content/foundations/redis-cache.md) | 更新数据库与删除缓存 | 数据库更新 / 删除缓存 / 并发旧值回填 |
| [缓存穿透、击穿与雪崩](../content/foundations/redis-failures.md) | 三种未命中的分布 | 缓存穿透 / 缓存击穿 / 缓存雪崩 / 按键分布辨别 / 布隆过滤器 |
| [缓存穿透、击穿与雪崩](../content/foundations/redis-failures.md) | 回源预算与超时 | 超时预算 / 回源容量 / 单次重建 |
| [Kafka 主题与分区日志](../content/foundations/kafka-log.md) | 生产者、分区与消费者 | 生产者 / 主题 / 分区 / 位点作用域 / Broker / 消费者 |
| [Kafka 主题与分区日志](../content/foundations/kafka-log.md) | 分区顺序与消费组 | 分区内顺序 / 消费组分配 / 组间独立 |
| [Kafka 主题与分区日志](../content/foundations/kafka-log.md) | 顺序追加与批处理 | 顺序追加 / 批处理 / 页缓存 |
| [消费位点与重复处理](../content/foundations/kafka-delivery.md) | 业务结果与消费进度 | 业务结果 / 消费进度 / 至少一次处理 / 幂等键 |
| [消费位点与重复处理](../content/foundations/kafka-delivery.md) | 消费者重启后的读取位置 | 拉取位置 / 提交与恢复位置 |
| [服务发现与远程调用](../content/foundations/distributed-services.md) | 服务实例、注册与发现 | 服务实例 / 注册 / 服务发现 |
| [服务发现与远程调用](../content/foundations/distributed-services.md) | 网络超时与幂等 | 网络超时 / 幂等重试 / 超时后核对 |
| [服务发现与远程调用](../content/foundations/distributed-services.md) | 超时预算、重试与熔断 | 超时预算 / 退避重试 / 熔断 |
| [复制状态机与共识](../content/foundations/distributed-consensus.md) | 复制与一致性 | 数据复制 / 一致性观察 / 事务约束 |
| [复制状态机与共识](../content/foundations/distributed-consensus.md) | 状态机与日志顺序 | 状态机 / 日志顺序 / 任期 |
| [复制状态机与共识](../content/foundations/distributed-consensus.md) | 多数派与选举 | 多数派交集 / 选举条件 / 旧写入隔离 |
| [复制状态机与共识](../content/foundations/distributed-consensus.md) | 网络分区与 CAP | 网络分区 / CAP 取舍 |
| [分布式追踪与请求耗时](../content/foundations/distributed-tracing.md) | Trace 与 Span 的关系 | Trace 链路 / Span 片段 / 上下文传播 / 父子片段关联 |
| [分布式追踪与请求耗时](../content/foundations/distributed-tracing.md) | 父子调用的时间区间 | 嵌套耗时 / 自身耗时 |
| [分布式追踪与请求耗时](../content/foundations/distributed-tracing.md) | 并发分支与最慢路径 | 关键路径 / 并发重叠 |
| [工作区、暂存区与提交](../content/foundations/git-model.md) | 三个版本的关系 | 工作区 / 暂存区 / 提交快照 / 三个版本同时存在 |
| [工作区、暂存区与提交](../content/foundations/git-model.md) | 提交前的差异检查 | 查看工作区差异 / 查看暂存差异 / 查看状态 / 对照两种 diff |
| [分支、合并与远程协作](../content/foundations/git-branches.md) | 提交历史与分支指针 | 分支指针 / HEAD / 合并 / 变基 / 两条历史的分叉 |
| [分支、合并与远程协作](../content/foundations/git-branches.md) | fetch、pull 与远程跟踪分支 | 远程跟踪分支 / fetch / pull / PR 审查 / 同步与整合的区别 |
| [Git 历史检查与恢复方式](../content/foundations/git-recovery.md) | 先读清楚三个版本 | 定位修改 / 取消暂存 / 恢复工作区 |
| [Git 历史检查与恢复方式](../content/foundations/git-recovery.md) | 未提交内容与已共享历史 | restore 的来源 / reset 移动分支 / revert 反向提交 / reflog 找回位置 |
| [向量、矩阵与相似度](../content/foundations/llm-math.md) | 文本表示与特征维度 | 特征维度 / 表示遗漏的信息 |
| [向量、矩阵与相似度](../content/foundations/llm-math.md) | 向量和矩阵乘法 | 标量与向量 / 矩阵形状 / 张量的轴 / 矩阵相乘 / 按行列计算总价 |
| [向量、矩阵与相似度](../content/foundations/llm-math.md) | 点积与余弦相似度 | 点积 / 向量长度 / 余弦相似度 / 长度对排名的影响 |
| [概率分布与 softmax](../content/foundations/llm-probability.md) | 从分数到分布 | logits / 归一化 / softmax 处理负分 |
| [概率分布与 softmax](../content/foundations/llm-probability.md) | 手算两个候选的概率 | 指数变换 / 按指数和计算概率 / 减去最大值 |
| [概率分布与 softmax](../content/foundations/llm-probability.md) | 分数差与相对概率 | 分数整体平移 / 单独改变分差 |
| [分词、词表与自回归生成](../content/foundations/llm-text.md) | Token 与 Embedding | 分词 / 词表编号 / Embedding 查表 / 分词器与模型配对 |
| [分词、词表与自回归生成](../content/foundations/llm-text.md) | 自回归生成 | 逐步生成 / 条件概率连乘 / 贪心的局限 |
| [分词、词表与自回归生成](../content/foundations/llm-text.md) | 上下文与参数 | 上下文窗口 / 参数 / 外部检索 / 消息角色 / 会话记忆的边界 |
| [分词、词表与自回归生成](../content/foundations/llm-text.md) | 预训练与事实判断 | 预训练目标 / 核查事实 |
| [Transformer 自注意力机制](../content/foundations/llm-transformer.md) | 位置之间的信息传递 | 自注意力 / 因果可见范围 |
| [Transformer 自注意力机制](../content/foundations/llm-transformer.md) | 注意力权重与加权汇集 | 分数变权重 / 按权重汇集数值 / 遮住未来值 |
| [Transformer 自注意力机制](../content/foundations/llm-transformer.md) | 缩放点积注意力公式 | Query / Key / Value / 键矩阵转置 / 按键维度缩放 / 因果掩码 / 填充掩码 / 向量加权 |
| [Transformer 自注意力机制](../content/foundations/llm-transformer.md) | 多头注意力、位置与前馈层 | 多头注意力 / 位置编码 / RoPE / 前馈层 / 残差连接 / 层归一化 |
| [Transformer 自注意力机制](../content/foundations/llm-transformer.md) | 输出表示与词表分数 | 输出投影 / 训练与生成的位置 |
| [损失函数与梯度下降](../content/foundations/llm-gradient.md) | 概率与损失 | 目标概率 / 负对数损失 |
| [损失函数与梯度下降](../content/foundations/llm-gradient.md) | 方向与步长 | 导数 / 梯度 / 负梯度方向 / 学习率 |
| [训练循环与反向传播](../content/foundations/llm-training.md) | 前向计算、损失与更新 | 批量大小 / 前向计算 / 标签错位 / 损失掩码 / 反向传播 / 参数更新 / 一次完整训练 |
| [训练循环与反向传播](../content/foundations/llm-training.md) | 训练集与验证集 | 训练集 / 验证集 / 测试集 / 数据泄漏 / 过拟合 / 预热 / 学习率衰减 / 梯度裁剪 / 梯度累积 |
| [监督微调与 LoRA 适配器](../content/foundations/llm-tuning.md) | SFT 的监督目标 | 监督微调示范 / 对话模板 / 监督范围 |
| [监督微调与 LoRA 适配器](../content/foundations/llm-tuning.md) | LoRA 的参数规模 | 冻结权重 / 低秩乘积 / LoRA 参数量 / QLoRA |
| [偏好对齐与强化学习](../content/foundations/llm-alignment.md) | 示范数据和偏好数据 | 示范数据 / 偏好数据 / 两种标注的区别 / 标注偏差 |
| [偏好对齐与强化学习](../content/foundations/llm-alignment.md) | 策略、动作与奖励 | 状态与动作 / 策略 / 奖励 / 轨迹 / 延迟奖励 / 期望回报 / KL 约束 |
| [偏好对齐与强化学习](../content/foundations/llm-alignment.md) | PPO、DPO 与 GRPO | RLHF 的反馈 / PPO / DPO / GRPO / 训练信号对照 |
| [偏好对齐与强化学习](../content/foundations/llm-alignment.md) | 奖励设计与偏差 | 奖励标准 / 利用评分漏洞 |
| [贪心解码与采样](../content/foundations/inference-generation.md) | 词表分数与温度 | 温度 / 贪心解码 / 随机采样 / 束搜索 |
| [贪心解码与采样](../content/foundations/inference-generation.md) | 候选截断与重复控制 | top-k / top-p / 固定名额与累计份额 / 重复惩罚 / 生成长度上限 / 结束标记 |
| [贪心解码与采样](../content/foundations/inference-generation.md) | 流式输出与结束标记 | 流式事件 / 分段解码 / 完成与断连 / 取消请求 |
| [束搜索与序列评分](../content/foundations/inference-beam.md) | 前缀的联合概率 | 前缀 / 联合概率 |
| [束搜索与序列评分](../content/foundations/inference-beam.md) | 扩展、比较与剪枝 | 扩展 / 路径打分 / 按束宽剪枝 / 跨前缀比较 |
| [束搜索与序列评分](../content/foundations/inference-beam.md) | 已结束的序列 | 已完成的候选 / 结束概率 / 长度偏好 |
| [KV Cache 与推理调度](../content/foundations/inference-runtime.md) | Prefill 与 Decode | Prefill / Decode / 两个阶段的交界 / 首个 token 延迟 / 相邻 token 间隔 / 吞吐量 |
| [KV Cache 与推理调度](../content/foundations/inference-runtime.md) | 缓存的内容与大小 | KV 复用 / 最后一个位置 / 缓存字节数 / GQA / MQA / 批量占用 |
| [KV Cache 与推理调度](../content/foundations/inference-runtime.md) | 批处理与内存布局 | 连续批处理 / 分页缓存 / FlashAttention / 投机解码 |
| [模型权重量化与精度取舍](../content/foundations/inference-quantization.md) | 位数与可表示的数值 | 位宽与存储量 / 可表示的级数 / 额外开销 / 权重与缓存 |
| [模型权重量化与精度取舍](../content/foundations/inference-quantization.md) | 量化与还原 | 缩放因子 / 舍入 / 反量化 / 饱和 / 量化往返 |
| [RAG 文档处理与索引](../content/foundations/rag-pipeline.md) | 外部检索与模型参数 | 检索与参数更新 / 检索后生成 / 权限过滤 |
| [RAG 文档处理与索引](../content/foundations/rag-pipeline.md) | 文档解析与来源记录 | 解析表格 / 来源定位 / 索引更新 |
| [RAG 文档处理与索引](../content/foundations/rag-pipeline.md) | 切块与上下文 | 保留限定条件 / 过大的片段 / 相邻片段重叠 / 补回父级标题 |
| [RAG 文档处理与索引](../content/foundations/rag-pipeline.md) | 向量表示与索引 | 向量表示 / 相似度打分 / 索引查找 / 近似近邻 |
| [候选召回与重排](../content/foundations/rag-retrieval.md) | 关键词检索与向量检索 | 关键词检索 / 向量检索 / 混合检索 / 查询改写 / 两种检索的适用场景 |
| [候选召回与重排](../content/foundations/rag-retrieval.md) | 候选池和返回条数 | 候选池 / 重排 / 返回条数 / 召回不足的影响 |
| [检索质量与引用核验](../content/foundations/rag-evaluation.md) | 召回与排序指标 | Recall@k / Precision@k / MRR / nDCG / 命中与名次对照 |
| [检索质量与引用核验](../content/foundations/rag-evaluation.md) | 引用与陈述的对应关系 | 引用能否支持结论 / 证据时效 / 压缩保留条件 |
| [检索质量与引用核验](../content/foundations/rag-evaluation.md) | 对照测试集 | 单变量对照 / 多文档问题 / 无答案样本 |
| [Agent 的状态与执行循环](../content/foundations/agents-loop.md) | 目标、动作与反馈 | 目标 / 动作 / 根据反馈调整 / 预算 |
| [Agent 的状态与执行循环](../content/foundations/agents-loop.md) | 工作流与动态决策 | 固定工作流 / 动态选择 / ReAct 的观察 / 何时需要分支 |
| [Agent 的状态与执行循环](../content/foundations/agents-loop.md) | 任务状态与消息记录 | 任务状态 / 消息与事实 / 失败记录 |
| [Agent 的状态与执行循环](../content/foundations/agents-loop.md) | 停止条件 | 成功停止 / 次数上限 / 重复无进展 / 完成与放弃的区别 |
| [工具调用与 MCP](../content/foundations/agents-tools.md) | 参数结构与执行授权 | Schema / 参数范围 / 资源授权 / 动作授权 / 参数与权限的区别 / 校验返回值 |
| [工具调用与 MCP](../content/foundations/agents-tools.md) | MCP 的连接与能力协商 | 连接角色 / 能力协商 / 协议版本 / 身份与权限 |
| [工具调用与 MCP](../content/foundations/agents-tools.md) | 工具返回内容的边界 | 外部内容与指令 / 返回大小 / 最小权限 / 日志范围 |
| [上下文与持久记忆](../content/foundations/agents-memory.md) | 当前调用能看到什么 | 当前上下文 / 持久记忆 / 检索回填 |
| [上下文与持久记忆](../content/foundations/agents-memory.md) | 三条信息的作用范围 | 本轮要求 / 任务进度 / 长期偏好 / 三种范围对照 |
| [上下文与持久记忆](../content/foundations/agents-memory.md) | 更新和失效 | 版本替换 / 有效期 / 撤销后的失效 |
| [多 Agent 协作与故障恢复](../content/foundations/agents-reliability.md) | 角色划分与任务依赖 | 职责边界 / 依赖关系 / 独立证据 / 协作顺序 |
| [多 Agent 协作与故障恢复](../content/foundations/agents-reliability.md) | 检查点与恢复位置 | 保存检查点 / 确定恢复位置 / 核对外部结果 |
| [多 Agent 协作与故障恢复](../content/foundations/agents-reliability.md) | 幂等性与事务边界 | 幂等请求 / 事务边界 / 取消与补偿 / 版本冲突 |
| [多 Agent 协作与故障恢复](../content/foundations/agents-reliability.md) | 执行轨迹与结果评估 | 执行轨迹 / 按产物验收 / 重试成本 |
| [事实核验与系统安全评估](../content/foundations/safety-evaluation.md) | 风险与失败类型 | 事实错误 / 提示注入 / 越权 / 风险类型对照 |
| [事实核验与系统安全评估](../content/foundations/safety-evaluation.md) | 正确性、可用性与安全性 | 正确性 / 可用性 / 安全性 / 分项打分 |
| [事实核验与系统安全评估](../content/foundations/safety-evaluation.md) | 证据边界与幻觉 | 证据缺口 / 核验代码 / 冲突来源 |
| [事实核验与系统安全评估](../content/foundations/safety-evaluation.md) | 测试集与边界条件 | 不同身份对照 / 权限撤销 / 超长输入 / 超时 / 部分成功 |
| [MoE 专家路由与负载分配](../content/foundations/frontier-models.md) | 总参数与激活参数 | 总参数 / 激活参数 / 存储与计算的区别 / 比较条件 |
| [MoE 专家路由与负载分配](../content/foundations/frontier-models.md) | 专家选择与稀疏计算 | 路由选择 / 输出合并 / 负载不均 / 容量限制 / 跨设备通信 |
| [推理预算与候选验证](../content/foundations/frontier-budget.md) | 计算投入与选择过程 | 多次采样 / 多数票 / 验证器 / 投票与验算 |
| [推理预算与候选验证](../content/foundations/frontier-budget.md) | 对照实验的分母 | 候选覆盖率 / 最终准确率 / 条件选择成功率 / 分母的选择 |
| [推理预算与候选验证](../content/foundations/frontier-budget.md) | 如何比较代价 | 生成总量 / 并行等待时间 / 每次成功的成本 |
| [长上下文与多模态输入的评估](../content/foundations/frontier-context.md) | 长度和定位能力 | 窗口容量 / 证据位置 / 长度对照 |
| [长上下文与多模态输入的评估](../content/foundations/frontier-context.md) | 视觉输入与预处理 | 图像切分 / 分辨率 / 裁剪与表头 / 输入形式对照 |
| [二分查找与时间复杂度](../content/foundations/coding-complexity.md) | 查找契约与区间边界 | 查找契约 / 闭区间 / 左闭右开区间 / 排除中点 |
| [二分查找与时间复杂度](../content/foundations/coding-complexity.md) | 复杂度与输入规模 | 线性时间 / 对数时间 / 额外空间 / 增长速度对照 / 访问成本 |
| [二分查找与时间复杂度](../content/foundations/coding-complexity.md) | 空输入与重复元素 | 空输入 / 单元素 / 重复元素 |
| [张量形状与注意力掩码](../content/foundations/coding-shapes.md) | 从输入形状推导打分形状 | 形状的含义 / 拆头 / 点积后的形状 / 转置 / reshape / 视图与连续性 / 广播 |
| [张量形状与注意力掩码](../content/foundations/coding-shapes.md) | 逐行检查 Query 与 Key | 查询行与键列 / 归一化轴 / 遮住部分列 / 全屏蔽行 |
| [张量形状与注意力掩码](../content/foundations/coding-shapes.md) | 形状正确时怎样发现方向错误 | 转置后的行和 / 屏蔽位置核对 |
| [推理服务的排队与延迟](../content/foundations/systems-design.md) | 请求的执行路径 | 请求校验 / 首个结果的等待时间 / 持久化 |
| [推理服务的排队与延迟](../content/foundations/systems-design.md) | 队列、批处理与背压 | 队列积压 / 背压 / 动态批处理 / 取消传播 / 请求去重 / 检查点恢复 / 过载时的选择 |
| [推理服务的排队与延迟](../content/foundations/systems-design.md) | 分阶段监控服务质量 | 首词延迟 / 词间间隔 / 端到端耗时 / 吞吐 / 错误率 / 每任务成本 / 高分位延迟 / 长尾与平均值 |
| [多卡训练与梯度同步](../content/foundations/systems-parallel.md) | 数据并行中的同步 | 数据并行 / 梯度同步 / 样本数不等的加权 |
| [多卡训练与梯度同步](../content/foundations/systems-parallel.md) | 模型怎样在多张卡之间划分 | 张量并行 / 流水线并行 / 通信成本 / 三种并行对照 |
| [技术知识的复习与验证](../content/foundations/review-learning.md) | 概念、因果与反例 | 定义 / 因果推演 / 用反例找边界 |
| [技术知识的复习与验证](../content/foundations/review-learning.md) | 阅读与复述 | 脱离原文复述 / 定位缺口 / 换题迁移 |
| [技术知识的复习与验证](../content/foundations/review-learning.md) | 已读与掌握的区别 | 已读记录 / 独立预测 / 间隔复习 |
| [技术知识的复习与验证](../content/foundations/review-learning.md) | 历史资料的核对方法 | 版本核对 / 保留更正依据 |
| [Lambda 表达式与方法引用](../content/foundations/java8-lambda.md) | 函数式接口与匿名类 | 函数式接口 / 匿名类 |
| [Lambda 表达式与方法引用](../content/foundations/java8-lambda.md) | Lambda 语法与目标类型 | Lambda 表达式 / 语句块返回 / 目标类型 / 单抽象方法检查 |
| [Lambda 表达式与方法引用](../content/foundations/java8-lambda.md) | 局部变量捕获 | 有效 final / 捕获可变对象 / this 的来源 |
| [Lambda 表达式与方法引用](../content/foundations/java8-lambda.md) | 方法引用 | 静态方法引用 / 绑定对象的方法引用 / 由参数提供接收者 / 构造方法引用 |
| [常用函数式接口与组合](../content/foundations/java8-functions.md) | 接口的输入与返回类型 | Predicate 判断 / Function 转换 / Consumer 消费 / Supplier 供给 / 函数组合 / 接口分工 |
| [常用函数式接口与组合](../content/foundations/java8-functions.md) | 短路、异常与执行时机 | and 短路 / or 短路 / 异常中断 / 按需调用 |
| [常用函数式接口与组合](../content/foundations/java8-functions.md) | 特化接口与装箱 | 基本类型特化 / 装箱边界 / UnaryOperator / BinaryOperator / BiFunction |
| [Stream 的中间操作与终止操作](../content/foundations/java8-stream.md) | 数据源与操作链 | 数据源 / filter 筛选 / map 转换 / 操作链 |
| [Stream 的中间操作与终止操作](../content/foundations/java8-stream.md) | 惰性求值与一次消费 | 惰性求值 / 一次消费 / limit 截断 / 操作先后 |
| [Stream 的中间操作与终止操作](../content/foundations/java8-stream.md) | map、flatMap 与排序 | map 一对一 / flatMap 展开 / distinct 去重 / sorted 排序 / findFirst 首项 / findAny 任意项 / 展开后排序 |
| [Stream 收集与归约](../content/foundations/java8-collectors.md) | 终止操作与结果类型 | reduce 归约 / collect 收集 / groupingBy 分组 / counting 计数 / toMap 重复键 / 结果类型对照 |
| [Stream 收集与归约](../content/foundations/java8-collectors.md) | reduce 的结合律与单位元 | 结合律 / 单位元 / 归约条件对照 / 平均值合并 |
| [Stream 收集与归约](../content/foundations/java8-collectors.md) | 并行流与共享状态 | 共享写入 / 并行收集 / 结果顺序 / 集合版本差异 |
| [Optional 与缺失值处理](../content/foundations/java8-optional.md) | 缺失值与异常 | 正常缺失 / 查询异常 |
| [Optional 与缺失值处理](../content/foundations/java8-optional.md) | of、ofNullable 与 get | of 包装 / ofNullable 可空输入 / empty 空容器 / get 取值 / filter 条件 |
| [Optional 与缺失值处理](../content/foundations/java8-optional.md) | map 与 flatMap | map 普通返回值 / flatMap 容器返回值 / 嵌套层数 |
| [Optional 与缺失值处理](../content/foundations/java8-optional.md) | 惰性求值与版本边界 | orElse 预先求值 / orElseGet 按需执行 / 备用动作对照 / 版本边界 |
| [应用入口、进程与 Context](../content/foundations/android-app.md) | 应用包、进程与入口 | APK / 清单入口 / 进程与线程 / 冷启动 / 安装与运行 / 组件入口 |
| [应用入口、进程与 Context](../content/foundations/android-app.md) | Context 的用途 | 资源选择 / 主题环境 / 文件访问 / 生命周期范围 / 系统服务 / 页面与进程重建 |
| [Kotlin 空安全与数据复制](../content/foundations/android-kotlin.md) | 类型与空值处理 | 可空类型 / 安全调用 / 空值默认值 / 非空断言 / val / var / Lambda 与 it / filter / map / 传入函数 / 空值与去空格组合 |
| [Kotlin 空安全与数据复制](../content/foundations/android-kotlin.md) | 浅复制与不可变快照 | 数据类 / copy 改字段 / 共享列表引用 / 浅复制 / 只读视图 / 列表快照 |
| [Activity 生命周期与任务栈](../content/foundations/android-lifecycle.md) | 返回栈与页面顺序 | 任务返回栈 / 显式 Intent / 传递参数 |
| [Activity 生命周期与任务栈](../content/foundations/android-lifecycle.md) | 生命周期回调 | 创建 / 开始可见 / 恢复交互 / 暂停 / 停止 / 重新启动 / 销毁 / 一次全屏跳转 |
| [Activity 生命周期与任务栈](../content/foundations/android-lifecycle.md) | Fragment 与视图生命周期 | Fragment 与旧视图 / 视图订阅 / 返回后刷新 |
| [页面状态保存与恢复](../content/foundations/android-state.md) | 状态的有效期 | 临时界面状态 / 持久业务数据 / 派生值 / 配置变更 / ViewModel 作用域 / 按寿命选择状态 |
| [页面状态保存与恢复](../content/foundations/android-state.md) | 状态保存入口 | SavedStateHandle / 光标边界 / 保存时机 / 按标识恢复正文 |
| [Android 组件、权限与后台任务](../content/foundations/android-components.md) | 组件职责与入口 | Activity / Service / BroadcastReceiver / ContentProvider / ContentResolver 与 URI / 接收事件后的分工 |
| [Android 组件、权限与后台任务](../content/foundations/android-components.md) | 后台任务选择 | 页面内任务 / WorkManager / 前台服务 / 延迟读取授权 / 中断恢复 / 退出页面后的任务选择 |
| [主线程、Looper 与 Handler](../content/foundations/android-queue.md) | 消息循环的组成 | 主线程 / MessageQueue / Looper / Handler / 移除待执行回调 / 消息从入队到显示 |
| [主线程、Looper 与 Handler](../content/foundations/android-queue.md) | 消息到期与实际执行 | 到期时间 / 迟于到期时间 / 排队等待 |
| [主线程、Looper 与 Handler](../content/foundations/android-queue.md) | 等待与唤醒 | 空队列等待 / 更早的消息唤醒 / 公开行为与实现 |
| [协程作用域与 Flow 订阅](../content/foundations/android-coroutines.md) | 挂起与阻塞 | 阻塞 / 挂起 / suspend 的含义 / 调度器 / 等待方式对照 |
| [协程作用域与 Flow 订阅](../content/foundations/android-coroutines.md) | 作用域与取消 | 作用域 / Job 取消 / 生命周期订阅 / 协作取消 / 按任务归属决定取消 |
| [协程作用域与 Flow 订阅](../content/foundations/android-coroutines.md) | 数据生产与订阅 | 冷流重复执行 / StateFlow / 请求编号 / 取消的边界 |
| [Binder 跨进程通信](../content/foundations/android-binder.md) | 进程地址空间 | 同进程引用 / 跨进程副本 / Binder 引用 / AIDL / Parcel / 清单传递对照 |
| [Binder 跨进程通信](../content/foundations/android-binder.md) | 跨进程调用的步骤 | 绑定时机 / 代理与服务端 / 同步等待 / 大对象传输 |
| [Binder 跨进程通信](../content/foundations/android-binder.md) | 应用启动中的 Binder | 向系统请求启动 / Zygote 派生进程 / 调用耗时分解 |
| [View 测量、布局与绘制](../content/foundations/android-view.md) | 父容器与尺寸约束 | View 与 ViewGroup / 期望尺寸 / EXACTLY / AT_MOST / UNSPECIFIED / 布局参数 |
| [View 测量、布局与绘制](../content/foundations/android-view.md) | 布局边界与绘制坐标 | 布局边界 / 绘制坐标 / invalidate / requestLayout |
| [触摸事件分发与滑动拦截](../content/foundations/android-input.md) | 事件序列与拦截 | MotionEvent 序列 / 触摸目标 / 滑动阈值 / 累计位移 / 父级拦截 / ACTION_CANCEL / 点击与拖动对照 |
| [RecyclerView 列表复用与数据绑定](../content/foundations/android-recycling.md) | Adapter 与 ViewHolder | Adapter 绑定 / ViewHolder / 复用时清空旧状态 / 数据与控件的区别 |
| [RecyclerView 列表复用与数据绑定](../content/foundations/android-recycling.md) | 复用时如何核对异步结果 | 请求身份 / 内容版本 / 异步返回顺序 |
| [RecyclerView 列表复用与数据绑定](../content/foundations/android-recycling.md) | 列表更新与位置变化 | 位置变化 / 稳定标识 / DiffUtil 判断身份 / DiffUtil 判断内容 |
| [Compose 状态与重组](../content/foundations/android-compose.md) | 组件输入与事件 | 声明式输入 / 事件回调 / 状态提升 / 输入和事件的方向 |
| [Compose 状态与重组](../content/foundations/android-compose.md) | 记忆与状态观察 | remember / mutableStateOf / rememberSaveable / 记忆与观察的区别 |
| [Compose 状态与重组](../content/foundations/android-compose.md) | 组合、布局和绘制 | 组合 / 重组 / 布局 / 绘制 / 副作用 / 绘制与尺寸变化对照 |
| [本地存储与离线同步](../content/foundations/android-data.md) | 本地数据源 | 本地权威数据源 / SQLite / Room / DataStore |
| [本地存储与离线同步](../content/foundations/android-data.md) | 本地写入与待同步记录 | 本地更新 / 待同步记录 / 事务回滚 / 写入中断的后果 |
| [本地存储与离线同步](../content/foundations/android-data.md) | 恢复连接与重试 | 幂等目标状态 / 操作号去重 / 并发版本冲突 / 迟到的确认 |
| [应用分层与 ViewModel](../content/foundations/android-architecture.md) | 仓库、用例与界面状态 | Repository / 用例 / 界面状态 / 单向数据流 / 依赖注入 / 分层协作 |
| [应用分层与 ViewModel](../content/foundations/android-architecture.md) | 合并数据流 | 首次合并 / 使用各路最新值 / 空集合与未加载 / 两路更新的顺序 |
| [模块、构建产物与测试](../content/foundations/android-build.md) | 依赖、资源与安装包 | 模块依赖 / 构建变体 / Gradle 任务依赖 / 资源合并 / D8 与 DEX / R8 |
| [模块、构建产物与测试](../content/foundations/android-build.md) | 构建差异的定位 | 风味对照 / 构建类型对照 / 隔离压缩因素 |
| [模块、构建产物与测试](../content/foundations/android-build.md) | 测试环境与验证范围 | 本地 JVM 测试 / 设备测试 / 发布构建测试 / 测试环境选择 |
| [主线程卡顿、慢帧与 ANR](../content/foundations/android-diagnostics.md) | 帧耗时与输入响应 | 刷新周期 / 帧截止时间 / 输入等待 / ANR / 系统跟踪 / 抓取时机 / 掉帧与无响应 |
| [Android 页面引用与内存泄漏](../content/foundations/android-memory.md) | 区分短期分配、缓存和长期持有 | 短期分配 / 有界缓存 / 长期持有 / 内存曲线对照 |
| [Android 页面引用与内存泄漏](../content/foundations/android-memory.md) | 沿着监听器查找引用 | 可达性 / 监听器保留路径 / 解除引用 |
| [Android 页面引用与内存泄漏](../content/foundations/android-memory.md) | 用同一套操作验证修复 | 堆快照 / 同条件回归 / 排除其他路径 |
| [Android 故障复现与验证](../content/foundations/android-interview.md) | 限定现象与运行条件 | 定位错误字段 / 运行条件 / 不变量 |
| [Android 故障复现与验证](../content/foundations/android-interview.md) | 构造可复现的事件顺序 | 可控的返回顺序 / 复用竞态 / 中间状态断言 |
| [Android 故障复现与验证](../content/foundations/android-interview.md) | 改变单一条件 | 取消旧任务 / 绑定序号 / 同一对象多次出现 / 单变量对照 / 回归用例 |
