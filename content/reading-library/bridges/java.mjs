// Section ID, lesson/heading pairs, independent prompt, self-check, further reading.
export default [
  [
    "read-j-basics-0089",
    [
      ["java-access", "在一个文件里声明两个类"],
      ["java-values", "先分清文件名与类名"],
    ],
    "Pair.java 中只有顶层类 Pair 和 Helper，分别试着给两者加 public。普通 javac 下，哪几种组合能编译？",
    "两者都不写 public 或只给 Pair 写都能编译。若给 Helper 写，文件名不匹配。成功时会生成两个类文件。",
  ],
  [
    "read-j-basics-1464",
    [
      ["java-access", "从完整名字找五组常用类型"],
      ["java-collections", "初始化"],
    ],
    "从 java.lang、java.util、java.io、java.nio.file、java.util.concurrent 各举一个类与接口，分别有什么用？",
    "依次可举 String 存文本与 Runnable 定义任务、ArrayList 存有序元素与 List 定义列表、BufferedReader 缓冲读字符与 Closeable 约定关闭、Files 做文件操作与 Path 表示路径、CompletableFuture 表示异步结果与 Executor 接收任务。同包不代表类实现了这项接口。",
  ],
  [
    "read-j-basics-0093",
    [["java-control", "从两层循环退出"]],
    "有人想把搜索写成任意位置的跳转。编译器会接受 goto 吗？",
    "保留字不能作这里的跳转语句，也不能当普通变量名。展示标号 break 或提取方法 return 的实际退出范围。",
  ],
  [
    "read-j-basics-0277",
    [
      ["java-generics", "初始化与装箱"],
      ["java-numbers", "分清声明位置与转换时机"],
    ],
    "用 int 和 Integer 分别声明“人数”字段。要区分“还没填”和“已经填零”，两种声明有什么后果？",
    "int 保存基本整数，Integer 是包装引用可为 null，能作泛型实参。区分字段默认值、局部变量初始化和空引用拆箱错误。",
  ],
  [
    "read-j-basics-0142",
    [["java-numbers", "分清声明位置与转换时机"]],
    "可变的 short 变量 s 已是正数上限。比较 s = s + 1 和 s += 1，哪行会被编译器拦住？另一行执行后是多少？",
    "普通加法先提升成 int，不能直接赋回 short。复合赋值含窄化转换，32767 加一后写回 −32768。",
  ],
  [
    "read-j-basics-0285",
    [["java-precision", "先判断位宽"]],
    "在数轴上把正负 2.5 分别夹在两个整数中。Java 的 Math.round 会把两个中点分别舍入到哪里？",
    "最近整数恰好等距时向正无穷取，得到 3 与 −2。能据此处理换掉整数部分的例子。",
  ],
  [
    "read-j-basics-0154",
    [
      ["java-precision", "先判断位宽"],
      ["java-operators", "算术与比较"],
    ],
    "把 3 乘 8 写成位移能推出机器一定跑得更快吗？",
    "左移三位在这里得到 24，说明固定宽度和丢失高位。数学等价无法替代特定编译环境与负载下的性能验证。",
  ],
  [
    "read-j-basics-0158",
    [
      ["java-precision", "先问上限，后定计算规则"],
      ["java-numbers", "转换与运算"],
    ],
    "两个一百亿相乘，再把十元分给三个人，各需要先确定什么？",
    "单个数能进 long，平方溢出。可用 BigInteger 算整数，用字符串构造 BigDecimal 并约定舍入与余数去向，检查格式和零除数。",
  ],
  [
    "read-j-basics-0148",
    [["java-strings", "同一段文字有几种长度"]],
    "把只含“中”的 String 换成只含补充平面汉字“𠀀”的 String。length() 和码点计数还相等吗？",
    "换前两个数都是 1。换后 UTF-16 代码单元数为 2，码点只有 1。一个 char 保存一个代码单元。",
  ],
  [
    "read-j-basics-0097",
    [["java-operators", "把双与改成单与"]],
    "int 变量 d 为 0。把 d != 0 && 10 / d > 1 中的 && 换为 &，结果怎样变？",
    "短路时左边为假，右边跳过，整个条件为假。改成单个 & 后右边也执行，整数除零抛出 ArithmeticException。",
  ],
  [
    "read-j-basics-0105",
    [["java-control", "从两层循环退出"]],
    "两层查找一旦命中，要跳到两层后继续统计。普通 break 和 return 都合适吗？",
    "普通 break 只离开最近的对应语句，return 结束整个方法。可标记外层并 break 到该层结束处，或把查找提成独立方法。",
  ],
  [
    "read-j-basics-0136",
    [["java-branches", "版本不同要先说清楚"]],
    "写 switch 时，想分别用 byte、String、基本类型 long 选择分支。按 Java 8 与 21 的正式语法，哪些能直接用？为什么引用类型还要看版本？",
    "说明 Java 8 下 byte、字符串可用、原始 long 不可直接用。再区分新版引用类型模式匹配，别把包装类型与基本类型混淆。",
  ],
  [
    "read-j-basics-0350",
    [
      ["java-dispatch", "把选择过程拆成两次检查"],
      ["java-access", "跨过包的边界"],
    ],
    "Book 私有保存编号，Note 继承 Book 并重写 name()。用 Book 变量调用一个 Note 实例的 name()。哪几步分别体现封装、继承和多态？",
    "私有编号与方法边界体现封装，extends 建立继承。抽象类和接口定义共性，调用实例方法时由运行时对象选择具体实现。",
  ],
  [
    "read-j-basics-0304",
    [
      ["java-dispatch", "把选择过程拆成两次检查"],
      ["java-methods", "传参和重载"],
    ],
    "两个方法只换返回类型能否并存？把参数类型也换掉之后呢？",
    "重载要有不同参数签名，返回类型可以不同却不能单独区分重载。重写要符合父类型方法约定，允许相容的协变返回类型。",
  ],
  [
    "read-j-basics-0338",
    [["java-dispatch", "一份文件串起继承、接口和抽象类"]],
    "把可读和有名字两个接口合成一种笔记，能让抽象实现继续复用一个具体父类吗？",
    "接口可 extends 多个接口，抽象类可继承一个合适的非 final 类并实现接口，尚未完成的方法留给具体子类。",
  ],
  [
    "read-j-basics-0390",
    [["java-dispatch", "实现接口与创建实例"]],
    "父类 Base 和子类 Note 都实现 name()，另有 show(Base) 和 show(Note) 两个重载。ref 始终指向同一个 Note。把 ref 的声明从 Base 改成 Note，show(ref) 与 ref.name() 分别会怎样？",
    "重载根据声明类型选择，先调用 show(Base)，改后调用 show(Note)。可重写的 name() 根据实际对象分派，两次均用 Note 的实现。",
  ],
  [
    "read-j-basics-0394",
    [["java-dispatch", "继承、重写与重载"]],
    "多个实现都要保存编号，同时允许复用不同父类。状态和能力各放在哪一层？",
    "抽象类可以有实例状态、构造器和部分实现，但占用单一继承位置。接口可组合能力、提供默认行为，需要由具体对象保存状态。",
  ],
  [
    "read-j-basics-0454",
    [["java-dispatch", "看一眼声明能否通过编译"]],
    "把抽象方法声明和同步实现混在同一行，先查哪几条限制？",
    "抽象方法没有方法体，不可同时为 static、native 或 synchronized 等。需要同步时在具体实现中安排，并解释静态与实例分派的差异。",
  ],
  [
    "read-j-basics-0546",
    [
      ["java-dispatch", "一份文件串起继承、接口和抽象类"],
      ["java-reflection", "三种入口"],
    ],
    "把读取实际类型的代码搬进父类，并写成 super.getClass()，当前对象会随之改变吗？",
    "super 改变查找起点，接收者仍是当前实例。getClass 返回其运行时类型。若要查直接父类，应另问这个类型的父类型。",
  ],
  [
    "read-hb-java-bdbc940c9fc2cb",
    [["java-dispatch", "看一眼声明能否通过编译"]],
    "一个类实现两个都有同名默认方法的无关接口，编译器能替它任选一个吗？",
    "接口可多继承。Java 8 默认和静态方法可带实现，Java 9 增加私有方法。冲突的默认行为需显式选择或重写。",
  ],
  [
    "read-j-basics-0289",
    [["java-access", "跨过包的边界"]],
    "把调用方移到另一个包再继承原类。能直接访问任意父类实例的 protected 字段吗？",
    "比较 private、包内、protected、public 的范围。跨包受保护实例成员还限制访问位置与接收者类型，并非任意父类实例都可以。",
  ],
  [
    "read-j-basics-0251",
    [["java-classes", "基本原理"]],
    "两本笔记各自记修改次数，同时统计总创建数。哪些值应跟随对象？",
    "实例字段各有一份，静态字段由同一类的实例共享。能画出两个对象、各自计数和共享总数的变化。",
  ],
  [
    "read-j-basics-0271",
    [["java-classes", "判断有没有当前实例"]],
    "类里有实例方法 printName()。为何在静态 main 里直接写 printName() 编译失败，怎样保留每个对象自己的名字？",
    "静态方法中没有隐含 this。可以新建或取得对象后调用其实例方法，不能用随意把所有字段改成静态来解决。",
  ],
  [
    "read-j-basics-0202",
    [
      ["java-objects", "哪一层被复制了"],
      ["java-numbers", "分清声明位置与转换时机"],
    ],
    "把数组引用标为 final，修改第一格与让变量指向新数组哪一步过不了编译？",
    "限制的是变量再次赋值。仍能修改原数组允许变化的内容，其他共享引用也能看到变化。",
  ],
  [
    "read-j-basics-0334",
    [
      ["java-classes", "判断有没有当前实例"],
      ["java-dispatch", "一份文件串起继承、接口和抽象类"],
    ],
    "子类需要沿用父类的编号初始化，该重写构造器还是怎样调用？",
    "构造器不被继承也不能重写，子类声明自己的构造器并调用可访问的父类构造器。说明参数与无参构造器条件。",
  ],
  [
    "read-j-basics-0346",
    [
      ["java-objects", "哪一层被复制了"],
      ["java-arrays", "复制与边界"],
    ],
    "复制一个含可变数组的对象，修改副本后原对象也变了，应该检查哪一层？",
    "常见做法是支持 Cloneable 后调用 super.clone() 做按字段的浅复制。内部数组仍可能共享，需要独立时再复制并验证。",
  ],
  [
    "read-j-basics-0226",
    [
      ["java-strings", "给同一段文字创建不同对象"],
      ["java-hash", "自定义键"],
    ],
    "两份不同对象都写着 AB，分别比较引用和内容。换成自己的类仍一定如此吗？",
    "引用的双等号比是否同一对象，String.equals 按内容。自定义类要检查是否重写 equals，基本类型比较还要看数值转换。",
    ["read-foundation-java-text"],
  ],
  [
    "read-hb-java-878c2dffcc8022",
    [
      ["java-hash", "自定义键"],
      ["java-ordering", "先确认是谁在执行比较"],
    ],
    "用编号 7 的笔记作 HashMap 的键存值。另建一个编号相同的笔记来查，怎样做才能稳定查回原值？",
    "说明哈希定位与相等检查分工，按编号判等也按编号计算哈希。键存入后避免更改决定相等性的字段。",
  ],
  [
    "read-j-basics-1327",
    [
      ["java-hash", "同一桶里挤进很多键"],
      ["concurrency-collections", "一次完成一个键的更新"],
    ],
    "有缺失键、空值和并发更新三种需求，替换散列表实现前应分别检查什么？",
    "HashMap 允许空键和空值，默认不提供并发修改保护。Hashtable 不接受空键值且有同步方法。复合操作仍需另外保证原子性。",
  ],
  [
    "read-j-basics-1412",
    [["java-hash", "用相等的键查询"]],
    "两把键的哈希碰巧相同，能反推相等吗？如果它们已经判等，哈希还能不同吗？",
    "相等对象必须有相同哈希码，反向不成立。用碰撞但内容不同的两个键说明为什么仍要检查相等性。",
  ],
  [
    "read-j-basics-1398",
    [
      ["java-set", "去重时怎样判等"],
      ["java-ordering", "换一套比较规则"],
    ],
    "分别把字符串 A 和 a 放入普通 HashSet 与使用忽略大小写比较器的 TreeSet。各有几个元素？",
    "HashSet 根据哈希与 equals 保留两个。该 TreeSet 的比较器判为同一位置，只留先到的一个。这里的比较规则与 String.equals 不一致。",
  ],
  [
    "read-j-basics-0466",
    [["java-nesting", "从一本书创建页"]],
    "一页依赖某一本书，标签工具却不依赖书实例。它们的创建语法如何体现区别？",
    "非静态成员内部类可关联外部实例，需要通过对应对象构造。静态嵌套类没有这份隐式引用，不能直接读某本书的实例字段。",
  ],
  [
    "read-j-basics-0523",
    [
      ["java-nesting", "从一本书创建页"],
      ["java-access", "跨过包的边界"],
    ],
    "内部实现读取外部对象的私有字段，再捕获一个稍后会重新赋值的局部变量，哪一步有问题？",
    "说明关联外部实例与成员访问，捕获局部变量要 final 或实际上只赋值一次。引用固定仍不妨碍对象内部变化。",
  ],
  [
    "read-j-basics-0542",
    [
      ["java-nesting", "临时补一个实现"],
      ["java-dispatch", "实现接口与创建实例"],
    ],
    "临时提供一次运行逻辑，匿名实现能在表达式里同时列出父类和第二个接口吗？",
    "创建表达式只直接指定一个类或接口。可以从一个类派生，也可提供某接口的匿名实现，继承到的其他能力另算。",
  ],
  [
    "read-hb-java-ee57da49aac07f",
    [
      ["java-types", "只允许一种类型的盒子"],
      ["java-generics", "初始化与装箱"],
    ],
    "在整数盒子里误放文本，为什么希望写入时就发现问题？",
    "类型参数把使用约束交给编译器，读取可保留具体类型，减少手动转换。指出引用类型实参与装拆箱的边界。",
  ],
  [
    "read-hb-java-e0a70a62004112",
    [
      ["java-generics", "泛型方法与通配符"],
      ["java-types", "为什么写 Integer"],
    ],
    "一个方法只读各种数字，另一个只需写入整数。两种列表参数怎样声明？",
    "只读数字可用 ? extends Number，写整数可用 ? super Integer，未知元素用 ?。指出读取的安全类型和列表自身能否修改。",
  ],
  [
    "read-j-basics-0572",
    [
      ["java-strings", "数引用、数求值、数池中对象"],
      ["java-numbers", "声明与初始化"],
    ],
    "能直接写出字面量，就一定是 Java 的基本类型吗？",
    "列出八种基本类型。String 是类，变量存引用，可以调用方法也可以为 null。字面量可直接书写不改变类型分类。",
  ],
  [
    "read-j-basics-0578",
    [
      ["java-text", "初始化和修改"],
      ["java-strings", "数引用、数求值、数池中对象"],
    ],
    "两人先指向同一段文字，其中一人拼接后赋回变量，另一人还看到什么？",
    "另一人仍看到旧内容。原 String 不可变，拼接结果经赋值绑定给一个变量。能画出修改前后两条引用。",
  ],
  [
    "read-j-basics-0608",
    [
      ["java-strings", "给同一段文字创建不同对象"],
      ["java-cleanup", "名字相近的三件事"],
    ],
    "想沿用 String 再增加自己的校验方法，能直接写一个子类吗？",
    "String 是 final 类，不能派生子类。可以由另一个类型持有字符串，在自己的方法中校验，区分 final 类和 final 变量。",
  ],
  [
    "read-j-basics-0612",
    [["java-strings", "数引用、数求值、数池中对象"]],
    "显式构造一份和池中常量相同的文字，问“几个对象”之前先限定什么？",
    "区分这次 new 产生的对象、字面量可能复用的池中对象和计数范围。用身份与内容比较分别验证，不武断累计历史对象。",
  ],
  [
    "read-j-basics-0616",
    [
      ["java-strings", "让两个人观察同一段文本"],
      ["java-text", "初始化和修改"],
    ],
    "让两个变量指向同一份“甲”。其中一个追加“乙”并接住结果。分别用 String 和同一 StringBuffer，另一个变量会读到什么？",
    "String 的拼接结果是另一份文本，旧变量仍读到甲。StringBuffer 直接改原缓冲，另一引用也读到甲乙。单步同步不能保证一串操作整体互斥。",
  ],
  [
    "read-j-basics-0642",
    [
      ["java-text", "切分与拼接"],
      ["java-arrays", "读写与遍历"],
    ],
    "把字符串“甲,乙,”按半角逗号切分。默认 split 会留下几个字段？怎样保留最后一个空字段？",
    '默认 split(",") 只留两项。split(",", -1) 会保留第三项空串。分隔规则按正则表达式解释。',
  ],
  [
    "read-j-basics-0656",
    [
      ["java-arrays", "读写与遍历"],
      ["java-strings", "同一段文字有几种长度"],
    ],
    "字符串数组只有两项，第一项是“中”，第二项是“a😀”。分别计算数组长度、第二项的 length() 和码点数。",
    "数组的 length 为 2，第二项有 3 个 UTF-16 代码单元，码点数为 2。对第二项 s 可用 s.codePointCount(0, s.length()) 核对。",
  ],
  [
    "read-j-basics-0660",
    [["java-strings", "数引用、数求值、数池中对象"]],
    "把四段常量拼接换成读取用户输入再拼接，为什么不能照着加号数对象？",
    "常量表达式可以在编译时折叠并复用池中对象。运行时拼接另看求值与实现，明确只统计哪类对象和哪个时间区间。",
  ],
  [
    "read-hb-java-b601aecb64223b",
    [
      ["java-strings", "让两个人观察同一段文本"],
      ["java-text", "初始化和修改"],
    ],
    "一万次逐段拼接后只交出最终文本。单线程与共享缓冲各该考虑什么？",
    "单线程可用 StringBuilder 再转 String。共享时考虑 StringBuffer 的同步范围或外部协议，多步操作仍要整体协调。",
  ],
  [
    "read-j-basics-1347",
    [
      ["java-collections", "常用容器怎么选"],
      ["java-map", "常用操作"],
    ],
    "要保留第几条与要按笔记编号改标题，两种查询能用相同的索引含义吗？",
    "列表按位置访问，可有重复元素。映射按键关联值，同一个键再次 put 通常替换原值，业务编号不能随列表位置改变。",
  ],
  [
    "read-j-basics-1351",
    [
      ["java-collections", "基本原理"],
      ["java-map", "常用操作"],
    ],
    "写一个接受 Collection 的方法，可以直接把整个 Map 传进去吗？",
    "List、Set、Queue 属于 Collection 一支，Map 单独定义。可以根据需要传键、值或条目的集合视图。",
  ],
  [
    "read-j-basics-1355",
    [
      ["java-collections", "常用容器怎么选"],
      ["java-set", "去重时怎样判等"],
    ],
    "按录入次序回放、判断是否见过、按编号找正文，分别选择什么接口？",
    "列表保留位置与重复，集合按相应规则去重，映射按键定位值。举出各自的读写操作，不假定所有实现都有相同迭代顺序。",
  ],
  [
    "read-j-basics-1392",
    [
      ["java-collections", "名字差一个字母时查什么"],
      ["java-list", "常用操作"],
    ],
    "Collection、Collections 和 List 中，谁是工具类，谁适合声明可反转的有序列表，反转会改动原列表吗？",
    "Collection 是接口，Collections 是工具类。reverse 操作适用的可修改列表，会改变顺序，需要保留输入时先复制。",
  ],
  [
    "read-j-basics-1404",
    [
      ["java-collections", "常用容器怎么选"],
      ["java-queue", "常用操作"],
    ],
    "给待办、查重、编号索引和先来先处理四个任务各挑一种实现并演示一个增删动作。",
    "分别给出列表、集合、映射和队列的实现，说明 add、put、offer、poll 等返回值，以及空队列或重复元素的处理。",
  ],
  [
    "read-j-basics-1309",
    [
      ["java-list-storage", "旧代码中的 Vector"],
      ["concurrency-collections", "共享一个列表"],
    ],
    "老项目把向量换成常规数组列表，哪些操作代价和同步条件要复查？",
    "两者都是可增长数组，按下标快，扩容会复制。Vector 许多方法有同步，ArrayList 默认无此保证，复合判断与写入另查。",
  ],
  [
    "read-j-basics-1371",
    [
      ["java-list-storage", "怎么选"],
      ["algorithms-linear", "在 A 和 B 中间插一项"],
    ],
    "长期按下标遍历，偶尔在中间插入，链表一定更快吗？",
    "动态数组按下标直接定位，中间增删要搬移。链表定位也要逐节点查找，已知位置与还要寻找位置的成本不同。另查 Vector 的同步开销。",
  ],
  [
    "read-j-basics-1377",
    [
      ["java-ordering", "先确认是谁在执行比较"],
      ["java-hash", "自定义键"],
    ],
    "输入向量依次存了 2、1、2。去重后仍要第一次出现的顺序，并交回 Vector，如何验证？",
    "转入 LinkedHashSet 再构造新 Vector，先核对相等和哈希约定。输入 2、1、2 预期 [2,1]，确认没有因排序改变顺序。",
  ],
  [
    "read-hb-java-0565c17d9c52c2",
    [
      ["java-list-storage", "旧代码中的 Vector"],
      ["java-collections", "常用容器怎么选"],
    ],
    "随机读取、两端入队出队和兼容旧 Vector 接口各适合哪一类容器？",
    "按数组直接定位、链表两端链接和 Vector 的兼容与同步要求分别选。区分操作分布和多线程复合安全。",
  ],
  [
    "read-j-basics-1305",
    [["java-ordering", "基本原理"]],
    "笔记按编号有默认顺序，某个页面临时改按标题排，比较方法分别放在哪？",
    "Comparable 在类型自身实现 compareTo，Comparator 额外传入。说明负、零、正含义以及排序集合中比较相等的后果。",
  ],
  [
    "read-j-basics-1420",
    [
      ["java-ordering", "先确认是谁在执行比较"],
      ["java-dispatch", "一份文件串起继承、接口和抽象类"],
    ],
    "Note 与子类 Star 使用相同编号规则，Star 重写 compareTo(Note)。两个 Note 变量分别指向 Note 和 Star，调换比较接收者会调用谁的实现？",
    "显式调用看实际接收者重写的 compareTo。集合提供外部比较器时以比较器为准，否则要能互相按一致顺序比较，不能只看变量声明或插入顺序。",
  ],
  [
    "read-hb-java-e44e1439e2fd4e",
    [
      ["java-hash", "先定位，再处理冲突"],
      ["algorithms-hashing", "在三只桶里找人"],
    ],
    "三条不同记录落在同一格，为什么不从第一条开始就建树？",
    "数组先定位桶，短链成本低，严重碰撞时树可限制高度，但建树有代价。说明扩容、实现条件和键比较的影响。",
  ],
  [
    "read-hb-java-1696e1f0e7c368",
    [
      ["java-hash", "同一桶里挤进很多键"],
      ["java-ordering", "先确认是谁在执行比较"],
    ],
    "按编号找一条和按编号范围顺序列出，为何不一定选同一张表？",
    "HashMap 用散列和桶处理查找，不保证全局顺序。TreeMap 用红黑树维持键序，适合有序遍历和范围操作，比较维护代价。",
  ],
  [
    "read-hb-java-f940cd749c8893",
    [
      ["concurrency-collections", "共享一个列表"],
      ["java-list-storage", "旧代码中的 Vector"],
    ],
    "一个线程遍历列表，另一个线程追加。用同步包装和写时复制各能看到什么？",
    "可共同加锁，或使用 synchronizedList 并按约定同步遍历，或选 CopyOnWriteArrayList 读快照。比较写入开销与观察新值的时机。",
  ],
  [
    "read-hb-java-1df487b87df1af",
    [
      ["concurrency-collections", "一次完成一个键的更新"],
      ["java-hash", "同一桶里挤进很多键"],
    ],
    "十条线程修改十个不同键，和一起修改同一个键，吞吐提升会相同吗？",
    "对比 Hashtable 的同步范围与 ConcurrentHashMap 的并发读取和局部更新。热点仍会竞争，单键累加可用 merge。固定分段不能概括所有版本。",
    ["read-foundation-concurrency-coordination"],
  ],
  [
    "read-j-basics-0788",
    [
      ["java-exceptions", "捕获与清理"],
      ["java-cleanup", "跟踪一次返回"],
    ],
    "循环转数字，遇到一条坏记录要继续处理后面的项，捕获范围应该放在哪？",
    "按抛出、沿栈匹配、处理与清理解释。把可恢复错误限制在单项，记录原因，对处理不了的异常继续传播。",
  ],
  [
    "read-j-basics-0784",
    [["java-exceptions", "从报错定位出错步骤"]],
    "找不到文件和虚拟机内存耗尽都能抛出 Throwable，恢复策略能相同吗？",
    "区分 Exception 和 Error 两支、受检与非受检。文件错误可按情境处理，严重资源错误不能笼统捕获后假设程序恢复。",
  ],
  [
    "read-j-basics-0780",
    [["java-exceptions", "抛出与声明"]],
    "一个方法声明读取文件，另一个方法因坏数字失败。为什么调用处编译要求不同？",
    "受检异常需捕获或声明，RuntimeException 及其子类不受此强制检查。非受检不代表永远无需处理，按能否恢复安排边界。",
  ],
  [
    "read-j-basics-0798",
    [["java-exceptions", "从报错定位出错步骤"]],
    "空引用调实例方法、数组下标等于长度、把“x”转为十进制整数、int 变量作零除数、把装有 String 的 Object 强转成 Integer，各触发什么异常？",
    "依次是 NullPointerException、ArrayIndexOutOfBoundsException、NumberFormatException、ArithmeticException、ClassCastException。先指出第一处会失败的表达式。",
  ],
  [
    "read-j-basics-0681",
    [
      ["java-cleanup", "跟踪一次返回"],
      ["java-exceptions", "捕获与清理"],
    ],
    "局部 int 变量 n 为 7。try 中 return n，finally 只执行 n++ 并正常结束。调用方会拿到几？",
    "先保存返回值 7，再执行清理。局部 n 变成 8，交给调用方的仍是原先求出的 7。另行返回或抛出异常时结局会变。",
  ],
  [
    "read-j-basics-0708",
    [["java-cleanup", "故意让 finally 抹掉一次结果"]],
    "第一次准备返回 7，清理里又返回 9。删掉第二处返回前后结果如何变化？",
    "清理里的突然返回覆盖原先结果，先得到 9。删掉后得到 7。能解释异常也可能被覆盖以及为何不应这样写。",
  ],
  [
    "read-j-basics-0770",
    [
      ["java-cleanup", "名字相近的三件事"],
      ["java-resources", "打开文件"],
    ],
    "固定引用、离开时清理、旧终结机制分别能解决什么问题？",
    "final 限制赋值或继承重写，finally 安排正常或异常退出时的动作。finalize 已弃用并计划移除，资源优先用自动关闭。",
  ],
  [
    "read-j-basics-1567",
    [["java-cleanup", "故意让 finally 抹掉一次结果"]],
    "把检查外部金额合法性的代码只写进 assert，部署时会怎样？",
    "断言默认可能关闭，用来核对内部假设，开启可用 -ea。外部输入仍要显式校验，断言表达式不承担必要副作用。",
  ],
  [
    "read-j-basics-1476",
    [
      ["java-resources", "准备两份输入"],
      ["java-serialization", "创建输入输出流"],
    ],
    "把读写方向和字节、字符分成两条轴，四格内各填什么抽象基类？",
    "InputStream 和 OutputStream 负责字节，Reader 和 Writer 负责字符。再说出从字节解码到字符或反向编码的桥接类。",
  ],
  [
    "read-j-basics-1482",
    [
      ["java-resources", "准备两份输入"],
      ["java-strings", "同一段文字有几种长度"],
    ],
    "一张图片和一份 UTF-8 文本都在磁盘上，为何不直接都用逐行读取？",
    "图片按原始字节处理，文本按确定编码解码后才能谈行和字符。说明输入输出转换方向与资源关闭。",
  ],
  [
    "read-j-basics-1537",
    [
      ["java-serialization", "对比 Java 的对象序列化"],
      ["java-resources", "准备两份输入"],
    ],
    "Serializable 对象有普通标题和 transient 字符串预览，均已赋值。用默认对象流在可信内存中写入并读回，两个字段各怎样？",
    "标题随对象写入。预览未写入，普通反序列化后是 null。类的静态字段也不作为实例状态写出。另查关联对象与序列化版本。",
  ],
  [
    "read-j-basics-1723",
    [
      ["java-reflection", "三种入口"],
      ["jvm-loading", "什么时候初始化"],
    ],
    "已知类、拿到对象、只有可信类名时分别怎样取得类型信息？",
    "分别用类字面量、getClass 和 Class.forName。说明运行时对象类型与默认请求初始化的区别，必要时指定加载器与初始化选择。",
  ],
  [
    "read-hb-java-ca7c8b6bf3b3fa",
    [["java-reflection", "调用与常见异常"]],
    "公开方法只声明了一个 int 形参。用 getMethod 按 Integer.class 查它为何失败？应怎样改？",
    "先取得类型，区分公开和声明成员。查找要核对完整签名，int.class 与 Integer.class 不同，再检查调用对象、权限、包装异常。",
  ],
  [
    "read-hb-java-57c0eb7479e096",
    [["java-annotations", "标记代码与标记注解本身"]],
    "源码里留了标记，运行时却读不到，应该查标记本身的什么声明？",
    "举 Override、Deprecated 等用途。Target 限定位置，Retention 限定保留阶段。需要运行时读取要选 RUNTIME。",
    ["read-j-annotation-0028", "read-j-annotation-0040"],
  ],
  [
    "read-j-basics-1733",
    [
      ["java-access", "分三遍找编译错误"],
      ["java-dispatch", "看一眼声明能否通过编译"],
    ],
    "普通类中写了带方法体的 abstract 方法，又在另一个方法中声明了 private 局部变量。怎样分步改到能通过编译？",
    "若保留方法体就去掉 abstract，若保留抽象声明则删除方法体、以分号结尾并让类抽象。再删局部变量的访问修饰符，每改一处重编核对。",
  ],
  [
    "read-hb-java-565ff87d5869b7",
    [
      ["java-proxy", "对照三条实际调用路径"],
      ["java-reflection", "调用与常见异常"],
    ],
    "目标直接返回 note 2，手写包装器和 JDK 代理各在转交调用时加不同的前缀。哪条路径会跳过前缀，如何解释三次结果？",
    "逐层说明接口、转交、处理器、返回值和异常传播。手写实现提前确定，JDK 代理按接口在运行时生成，直接调用目标绕开附加逻辑。",
  ],
];
