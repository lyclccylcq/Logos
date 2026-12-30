// Independent editorial notes keyed by immutable section IDs. Never put
// archived text in these notes or change the checksums of imported bundles.
export const revisions = {
  "read-j-basics-1547": {
    kind: "final 只限制赋值，不能指定对象的位置",
    text: "在方法里写 final int n = x，给 n 赋值后就不能再改它。方法运行时有栈帧和局部变量表。若 n 换成引用，局部变量里保存的是引用，堆上对象的寿命还取决于谁能访问它。仅凭 final 推断对象会从栈搬到堆，结论错误。",
    check:
      "在 JDK 21 下把下面的代码存成 Slots.java，运行 javac Slots.java 再运行 javap -c Slots。对照两次 istore_1，添加 final 没有要求改变局部槽。字节码也不能证明机器上的物理存放位置。",
    sources: [
      {
        title: "JLS §4.12.4",
        url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.12.4",
      },
      {
        title: "JVMS §2.6.1",
        url: "https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html#jvms-2.6.1",
      },
    ],
    code: "class Slots {\n    static int plain(int x) { int n = x; return n; }\n    static int fixed(int x) { final int n = x; return n; }\n}",
  },
  "read-j-basics-1412": {
    kind: "相等就必须同哈希",
    text: "只要 a.equals(b) 为真，两个对象就必须返回相同的 hashCode。即使只放在列表里，这条约定也适用。反过来，哈希碰撞很正常，查到同一组候选后还得判等。",
    check:
      '在 JShell 中输入 "Aa".hashCode() == "BB".hashCode()，得到 true。再算 "Aa".equals("BB")，得到 false。重写 equals 时应同时检查 hashCode。',
    sources: [
      {
        title: "Object.hashCode",
        url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html#hashCode()",
      },
    ],
  },
  "read-j-basics-0271": {
    kind: "静态方法也能调用指定对象的实例方法",
    text: "静态方法里没有代表当前对象的 this。直接写 inc() 找不到要修改的实例。有 Counter 实例 c 时，写 c.inc() 就告诉了 Java 要修改哪个对象。",
    check:
      "将示例存成 Counter.java，运行 java Counter.java，输出 1。把 c.inc() 改成 inc() 再运行，会在编译时报告静态上下文缺少实例。",
    sources: [
      {
        title: "JLS §8.1.3",
        url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.1.3",
      },
    ],
    code: "class Counter {\n    int n;\n    void inc() { n++; }\n    public static void main(String[] args) {\n        Counter c = new Counter();\n        c.inc();\n        System.out.println(c.n);\n    }\n}",
  },
  "read-j-basics-1476": {
    kind: "字符流的共同基类是 Reader 和 Writer",
    text: "读字符从 Reader 这一支找，写字符从 Writer 这一支找。InputStreamReader 和 OutputStreamWriter 分别负责在字节与字符之间解码和编码，只是这两支的子类。",
    check:
      "在 JShell 中输入 java.io.StringReader.class.getSuperclass()，结果是 class java.io.Reader。它直接读字符串，无须先转成字节。",
    sources: [
      {
        title: "Reader",
        url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/Reader.html",
      },
      {
        title: "Writer",
        url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/Writer.html",
      },
    ],
  },
  "read-j-basics-0466": {
    kind: "内部类的静态声明要看语言版本",
    text: "Java 16 起，内部类可以声明普通静态成员。更早的规则仍允许声明常量变量，例如 static final int LIMIT = 3。另一个问题是嵌套类自身有没有 static 修饰符，这决定创建实例时是否需要外围实例。",
    check:
      "保存为 Outer.java，用 JDK 21 依次执行 javac --release 8 Outer.java 和 javac --release 21 Outer.java。前者拒绝 count，后者通过。删掉 count 后两者都通过。",
    sources: [
      {
        title: "JLS §8.1.3",
        url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.1.3",
      },
    ],
    code: "class Outer {\n    class Inner {\n        static int count;\n        static final int LIMIT = 3;\n    }\n}",
  },
  "read-j-basics-0277": {
    kind: "字段和局部变量的初始化规则不同",
    text: "类字段、实例字段和数组元素有默认值，例如 int 为 0，Integer 为 null。在方法体内单独声明局部变量后，程序必须保证所有到达读取位置的路径都已给它赋值。",
    check:
      "用 java Initial.java 运行下例，先看到 0 和 null。去掉最后一行打印语句前的 // 再运行，编译器会指出 local 可能还没有初始化。",
    sources: [
      {
        title: "JLS §4.12.5",
        url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.12.5",
      },
      {
        title: "JLS 第 16 章",
        url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-16.html",
      },
    ],
    code: "class Initial {\n    int count;\n    Integer boxed;\n    public static void main(String[] args) {\n        Initial i = new Initial();\n        System.out.println(i.count);\n        System.out.println(i.boxed);\n        int local;\n        // System.out.println(local);\n    }\n}",
  },
  "read-j-basics-0804": {
    kind: "区分历史风险和 JDK 21 的行为",
    text: "在 JDK 21，Thread.stop() 和 suspend() 都会抛 UnsupportedOperationException。旧实现强行停止可能破坏共享状态，挂起时持锁可能使其他线程一直等待。任务接口拼作 Runnable。用中断发出请求，由任务在合适的位置收尾。",
    check:
      "将示例保存为 Cancel.java，用 JDK 21 执行 java Cancel.java。无论中断早于还是晚于进入 sleep，任务都会结束，最后打印已退出。去掉 interrupt 后对比等待时间。",
    sources: [
      {
        title: "Thread · JDK 21",
        url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.html#stop()",
      },
      {
        title: "Thread.suspend",
        url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.html#suspend()",
      },
    ],
    code: 'class Cancel {\n    public static void main(String[] args) throws InterruptedException {\n        Runnable task = () -> {\n            try {\n                Thread.sleep(2000);\n            } catch (InterruptedException e) {\n                Thread.currentThread().interrupt();\n            }\n        };\n        Thread worker = new Thread(task);\n        worker.start();\n        worker.interrupt();\n        worker.join();\n        System.out.println("已退出");\n    }\n}',
  },
  "read-j-basics-0944": {
    kind: "Lock 的能力与运行速度分开答",
    text: "synchronized 离开同步块时自动释放监视器。显式 Lock 可提供尝试获取、可中断获取等能力，加锁成功后通常在 finally 中释放。接口本身没有更快的承诺。",
    check:
      "如果请求只愿再等 50 毫秒，可以考虑带超时的 tryLock，并处理没拿到锁的分支。比较速度还要固定实现、线程数、争用和临界区工作量。",
    sources: [
      {
        title: "Lock · JDK 21",
        url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/Lock.html",
      },
    ],
  },
  "read-hb-java-5968f6409e8563": {
    kind: "普通 ThreadLocal 的表按需创建",
    text: "以 OpenJDK 21 为例，线程启动时普通 threadLocals 可以为空。首次 set 或需要初始化的 get 才会走建表或插入分支。键是 ThreadLocal 对象，值随线程的映射保留。可继承的线程局部值另有路径。",
    check:
      "同一个线程连续调用两次 get，再 remove，再 get。下例打印 1、1、2。线程池会复用线程，一次请求的值用完后应在 finally 中 remove。",
    sources: [
      {
        title: "OpenJDK 21u",
        url: "https://github.com/openjdk/jdk21u/blob/master/src/java.base/share/classes/java/lang/ThreadLocal.java",
      },
      {
        title: "ThreadLocal",
        url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ThreadLocal.html",
      },
    ],
    code: "class Local {\n    static int n;\n    public static void main(String[] args) {\n        ThreadLocal<Integer> t = ThreadLocal.withInitial(() -> ++n);\n        try {\n            System.out.println(t.get());\n            System.out.println(t.get());\n            t.remove();\n            System.out.println(t.get());\n        } finally {\n            t.remove();\n        }\n    }\n}",
  },
  "read-hb-java-0f3e2e648e7450": {
    kind: "远程调用要跨进程，可能超时",
    text: "RPC 让调用代码看起来像一次方法调用。远程服务分开部署时仍需通信，断连或超时可能让调用方无法判断对方是否成功。消息队列能让生产者先取得接收回执，业务处理结果还需另外确认。",
    check:
      "登录要立即知道能否进入，通常等待服务响应。登录后的通知可稍后发送。收到队列的接收回执，仍不能对用户说通知已送达。",
    sources: [
      {
        title: "gRPC 导论",
        url: "https://grpc.io/docs/what-is-grpc/introduction/",
      },
    ],
  },
  "read-hb-java-990acd2455acae": {
    kind: "Virtual Host（vhost）是虚拟主机",
    text: "RabbitMQ 用 vhost 为交换机、队列、绑定和权限提供逻辑边界。连接时选择 vhost。原题的 visual host 是拼写错误。",
    check:
      "测试与生产各有一个名为 jobs 的队列，位于不同 vhost。向测试环境发送时，先核对连接选中的 vhost，再查交换机和绑定。逻辑隔离仍可能共享机器资源。",
    sources: [
      {
        title: "虚拟主机文档",
        url: "https://www.rabbitmq.com/docs/vhosts",
      },
    ],
  },
  "read-hb-java-c02af7bba6b249": {
    kind: "经典队列自 RabbitMQ 3.12 起忽略 lazy 设置",
    text: "旧资料比较了经典队列两种模式的内存使用。从 3.12 开始，旧的 lazy 模式设置会被忽略。阅读旧测试前先记下产品版本、队列类型和积压量。",
    check:
      "在较新版本只切换该参数，不能指望重现历史内存差异。先用同一条消息路径比较入队速率和确认速率。",
    sources: [
      {
        title: "RabbitMQ 旧模式",
        url: "https://www.rabbitmq.com/docs/lazy-queues",
      },
    ],
  },
  "read-hb-java-9eb371e120e317": {
    kind: "新增分区不会重分配旧消息",
    text: "Kafka 扩分区只给后续写入更多选择。原有分区的历史记录仍留在原处。同一消费组内，一个分区同一时刻分给一名消费者。fetch.min.bytes 的单位是字节，数据不够时相应等待上限由 fetch.max.wait.ms 控制。",
    check:
      "三个分区各积压一百条，暂停写入再扩成六个。原来的三百条仍在前三个分区，增加三个消费者无法把这三份旧积压自动拆成六份。先逐分区看积压和处理耗时。",
    sources: [
      {
        title: "Kafka 增加分区",
        url: "https://kafka.apache.org/40/operations/basic-kafka-operations/",
      },
      {
        title: "Kafka 消费配置",
        url: "https://kafka.apache.org/40/configuration/consumer-configs/",
      },
    ],
  },
  "read-a-tokenizer-0003": {
    kind: "BPE 编码看合并优先级",
    text: "经典 BPE 训练时逐步学出有先后次序的相邻符号合并规则。给新词编码时，在当前相邻且能合并的符号中先用优先级最高的规则，再重新看相邻关系。按词表做最长前缀匹配常见于 WordPiece。",
    check:
      "若 b+c 的规则排在 a+b 之前，且没有再合并的规则，输入 abc 会得到 a、bc。按最长前缀取则可能是 ab、c。只看词表，丢掉了规则的先后。",
    sources: [
      {
        title: "BPE 合并",
        url: "https://huggingface.co/learn/llm-course/en/chapter6/5",
      },
      {
        title: "WordPiece 对比",
        url: "https://huggingface.co/learn/llm-course/en/chapter6/6",
      },
    ],
  },
  "read-hb-interview-26b46d8d78f9df": {
    kind: "元组固定的是每个位置所指的对象",
    text: "元组一旦建好就不能替换它的某个元素。如果这个元素指向列表，仍然能通过列表的方法修改内容。讨论并发安全时还要问哪些对象在共享、哪些操作需要同步。",
    check:
      "运行下例，得到 ([1, 2],)。只用一个线程就能复现内部变化。这个实验验证的是可变性，不能证明并发读写安全。",
    sources: [
      {
        title: "Python 数据模型",
        url: "https://docs.python.org/3/reference/datamodel.html#objects-values-and-types",
      },
    ],
    code: "values = [1]\npair = (values,)\nvalues.append(2)\nprint(pair)",
  },
  "read-hb-java-c73c9c81cfb012": {
    kind: "依赖注入是控制反转的一种形式",
    text: "先问谁控制对象的创建和组装。在 Spring 中，容器可以接管这些工作，这体现控制反转。再看容器怎样把仓库交给服务，调用构造器传入就是一种依赖注入。",
    check:
      "把 Service 内部创建仓库的代码移到组装处，改用 new Service(fakeRepo)。即使没启动 Spring，也已经通过构造器注入了测试仓库。",
    sources: [
      {
        title: "Spring 容器",
        url: "https://docs.spring.io/spring-framework/reference/core/beans/introduction.html",
      },
    ],
  },
  "read-hb-java-460861307ef17e": {
    kind: "默认传播是 REQUIRED，默认隔离是 DEFAULT",
    text: "Spring 声明式事务的传播默认加入已有事务，没有事务时新建。隔离级别默认交给底层数据存储决定。加入已有事务时通常沿用已有事务的隔离设置。",
    check:
      "事务注解不变，换了数据库或改了连接的默认值。只看注解无法断定隔离级别，先确认是否开启新事务，再检查底层设置。",
    sources: [
      {
        title: "事务注解默认值",
        url: "https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html",
      },
      {
        title: "Isolation",
        url: "https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/annotation/Isolation.html",
      },
    ],
  },
  "read-hb-java-86f50ceec802a0": {
    kind: "区分数据字典和业务表的表空间",
    text: "以 MySQL 8.4 为例，数据字典表位于 mysql.ibd。它记录表定义等元数据。订单行和对应索引的存放位置由订单表的表空间决定，可能是每表独立文件，也可能使用共享表空间。",
    check:
      "看到一个 orders.ibd 可以继续核对是否使用独立表空间。没有同名文件时先查建表和表空间信息，不能据此断定订单表不存在。",
    sources: [
      {
        title: "MySQL 数据字典",
        url: "https://dev.mysql.com/doc/refman/8.4/en/data-dictionary-transactional-storage.html",
      },
      {
        title: "独立表空间",
        url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-file-per-table-tablespaces.html",
      },
    ],
  },
  "read-hb-java-a852d0fc257385": {
    kind: "整数的显示宽度不改变取值范围",
    text: "在 MySQL 8.4，整数显示宽度和 ZEROFILL 已弃用。选整数类型时看字节数、有无符号和实际范围，需要补零时在显示环节处理。",
    check:
      "旧定义里的 INT(4) 不会把有符号 INT 的最大值限制为 9999。工号 0012 如果需要保留前导零，还应考虑它是否应存为字符串。",
    sources: [
      {
        title: "MySQL 数值属性",
        url: "https://dev.mysql.com/doc/refman/8.4/en/numeric-type-attributes.html",
      },
    ],
  },
  "read-hb-java-a26a7c717793b4": {
    kind: "DATETIME 的字节数要计入小数秒",
    text: "MySQL 从 5.6.4 起创建的表采用新格式时，DATETIME 基础部分为 5 字节。小数秒精度为 0、1 至 2、3 至 4、5 至 6 时，分别额外需要 0、1、2、3 字节。",
    check:
      "DATETIME(0) 是 5 字节，DATETIME(6) 是 8 字节。执行计划里的 key_len 描述使用的索引键长度，不能拿来当作整行大小。",
    sources: [
      {
        title: "MySQL 存储空间",
        url: "https://dev.mysql.com/doc/refman/8.4/en/storage-requirements.html",
      },
    ],
  },
  "read-hb-java-b987a3d4d508e6": {
    kind: "读写分离也要保留必要索引",
    text: "InnoDB 表总有聚簇索引。优先使用主键，其次寻找所有键列都非空的合适唯一索引，否则生成隐藏的聚簇索引。主库还要靠索引定位更新目标、维持唯一约束。",
    check:
      "更新一笔订单时，比较按唯一订单号定位与扫描全表的代价。每多一个二级索引又会增加维护成本，取舍应结合写入和查询负载。",
    sources: [
      {
        title: "InnoDB 索引",
        url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html",
      },
    ],
  },
  "read-hb-interview-854d04d547a4bd": {
    kind: "端到端通信的保证取决于协议",
    text: "传输层把通信交给应用使用的端点。TCP 提供可靠、有序的字节流。UDP 传送数据报，自身不保证送达、去重或有序。",
    check:
      "用 UDP 连发编号 1、2、3，接收方只看到 3 和 1。不能因发送成功就断定 2 已到达。应用若需要确认，还得设计相应机制。",
    sources: [
      {
        title: "RFC 768",
        url: "https://www.rfc-editor.org/rfc/rfc768",
      },
    ],
  },
  "read-hb-interview-2f89d48ea3cd5b": {
    kind: "握手经过哪些步骤，先看版本和连接场景",
    text: "某个 TLS 1.2 连接的消息顺序不能代表所有 HTTPS 连接。TLS 1.3 的基本模式包括临时密钥交换、只用预共享密钥，以及预共享密钥加临时密钥交换。预共享指连接双方事先已有共同的秘密。",
    check:
      "先标出协议版本，再问双方是否在沿用先前建立的会话信息。仅知道是 TLS 1.3，仍不能断定所有连接都走同一套消息流程。",
    sources: [
      {
        title: "RFC 8446 §2",
        url: "https://www.rfc-editor.org/rfc/rfc8446#section-2",
      },
    ],
  },
  "read-hb-interview-0b5bd18cf38f2a": {
    kind: "SSE 的重连等待没有统一的三秒默认值",
    text: "EventSource 初始重连时间由实现决定。服务端事件流里的 retry 字段可用十进制整数设置毫秒数，客户端还可能因退避或网络状态而延后尝试。",
    check:
      "收到一行 retry: 5000，设置值为 5 秒。断开后网络仍不可用时，不能承诺第 5 秒一定恢复接收。",
    sources: [
      {
        title: "HTML 事件流",
        url: "https://html.spec.whatwg.org/multipage/server-sent-events.html",
      },
      {
        title: "MDN 事件流",
        url: "https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events",
      },
    ],
  },
  "read-hb-interview-78235a6adefe0f": {
    kind: "区分 MCP 的两种标准传输和历史方案",
    text: "按 2025-11-25 规范，标准传输是 stdio（进程间标准输入输出）和 Streamable HTTP。早期的 HTTP+SSE 作为历史传输单列。新传输也可以使用 SSE 在连接中传送事件。",
    check:
      "观察到服务端在发送事件流，仅凭这一点不能判定采用旧方案。还应核对协议版本和请求使用的端点。",
    sources: [
      {
        title: "MCP 2025-11-25",
        url: "https://modelcontextprotocol.io/specification/2025-11-25/basic/transports",
      },
    ],
  },
  "read-hb-interview-2d2179e2432938": {
    kind: "先定义整条任务成功，再看分母",
    text: "设 A、B、C 为三步分别做对，且三步全对才算成功。全对概率为 P(A) × P(B∣A) × P(C∣A 且 B)。第二步只看第一步对的样本，第三步只看前两步都对的样本。直接乘三个总体正确率通常不成立，互相独立是一个充分条件。",
    check:
      "十个任务中，三步各自在相同的八个任务上成功。全对率为 8/10 × 8/8 × 8/8 = 80%。直接乘三个 80% 会得到 51.2%，和逐条计数不符。",
    sources: [
      {
        title: "宾州州立大学 STAT 414",
        url: "https://online.stat.psu.edu/stat414/Lesson04",
      },
    ],
  },
  "read-j-redis-core-1022": {
    kind: "原文待补 · 本节不占新计划名额",
    text: "归档中这节只留下标题和 todo。这里保留原文及笔记入口，学习时可先看 Redis 基础课里的场景实验。",
    check:
      "例如统计同一用户当天是否已签到，可以给当天建集合，用用户编号作成员。连续两次 SADD 同一成员，第一次返回 1，第二次返回 0。换一天要换键并另定过期策略。",
    sources: [
      {
        title: "Redis SADD",
        url: "https://redis.io/docs/latest/commands/sadd/",
      },
    ],
  },
  "read-hb-interview-654d55cb7cdd86": {
    kind: "Logos 补充 · 比较提示与程序校验",
    text: "归档在比较标题后中断。提示可以约定输出 JSON，程序仍需检查字段是否存在、类型和取值是否合法。Pydantic 2 可把通过检查的输入变成有类型的对象，在失败时提供字段位置和错误类型。默认可能转换输入，严格模式能限制转换。",
    check:
      "运行下例。2 通过，字符串形式的 2 和“很多”都因严格整数检查失败。即使数量合格，也要另外核验库存与授权。校验失败时只在可修复时有限重试，否则提示补充信息。",
    sources: [
      {
        title: "Pydantic 2 · 模型",
        url: "https://docs.pydantic.dev/latest/concepts/models/",
      },
      {
        title: "严格模式",
        url: "https://docs.pydantic.dev/latest/concepts/strict_mode/",
      },
    ],
    code: '# 在装有 Pydantic 2 的 Python 3 虚拟环境中运行\nfrom pydantic import BaseModel, ValidationError\n\nclass Order(BaseModel):\n    count: int\n\nfor raw in [\'{"count":2}\', \'{"count":"2"}\', \'{"count":"很多"}\']:\n    try:\n        print(Order.model_validate_json(raw, strict=True).count)\n    except ValidationError as exc:\n        error = exc.errors()[0]\n        print(error["loc"][0], error["type"])',
    matrix: [
      ["输入", "程序能判定什么", "仍须核实"],
      ["缺少 count", "缺少必填字段", "向谁补问数量"],
      ["count 是字符串", "严格模式拒绝整数位置上的字符串", "是否允许转换"],
      ["count 是整数 200", "符合这个类型定义", "是否超出库存或订单上限"],
    ],
  },
  "read-hb-interview-71c103d6f7baab": {
    kind: "Logos 补充 · 按失误选择核验办法",
    text: "归档只留下方案矩阵标题。先把问题、答案中的事实、引用原句和资料日期放在一行。分别检查材料是否有效、事实能否由材料推出、答案有没有回应问题。",
    check:
      "问“今天几点闭馆”，若只找到去年的通知，应找当期公告或说明无法确认。若材料明确写晚上八点，回答却说免费，即使免费也属答非所问。若回答说九点，则需要逐句对照证据纠正时间。",
    sources: [
      {
        title: "Ragas · 证据支持",
        url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/",
      },
      {
        title: "回答相关性",
        url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/answer_relevance/",
      },
    ],
    matrix: [
      ["现象", "核查位置", "下一步"],
      ["只引用过期通知", "资料日期和有效范围", "查当前版本，缺证据则保留疑问"],
      ["答复中的时间与公告不同", "说法与引文逐项比对", "按原句纠正或撤回"],
      [
        "问时间却只答票价",
        "问题要的字段和回答字段",
        "重新回答时间，必要时澄清地点",
      ],
      [
        "证据存在却没送到模型",
        "召回清单、重排和截断记录",
        "查出在哪一步丢失，再复测同一问题",
      ],
    ],
  },
};

export function withRevision(item) {
  const note = revisions[item.id];
  if (!note) return item;
  const revised = { ...item, notes: [note, ...(item.notes || [])] };
  if (item.id === "read-hb-java-990acd2455acae") {
    revised.originalTitle = item.title;
    revised.title = "RabbitMQ 的虚拟主机（Virtual Host / vhost）有什么用途？";
  }
  if (item.id === "read-j-redis-core-1022") {
    revised.pending = true;
    revised.title = item.title + "（原文待补）";
  }
  return revised;
}
