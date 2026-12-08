import { DAY, DIMENSIONS } from "../shared/learning.mjs";

const domains = [
  ["java", "Java Core", "集合、对象模型、泛型与语言基础。", "braces", "indigo"],
  ["jvm", "JVM", "类加载、运行时内存与垃圾回收。", "layers", "blue"],
  ["concurrency", "Java 并发", "内存模型、线程池和同步机制。", "git", "violet"],
  [
    "android",
    "Android 开发",
    "生命周期、消息机制和 UI 性能。",
    "smartphone",
    "green",
  ],
  [
    "algorithms",
    "数据结构与算法",
    "数据结构、查找和复杂度分析。",
    "network",
    "amber",
  ],
  ["os", "操作系统", "进程、线程、调度与虚拟内存。", "terminal", "blue"],
  ["networks", "计算机网络", "传输协议、HTTP 与连接管理。", "globe", "cyan"],
  ["database", "数据库", "索引、事务与数据库查询原理。", "database", "amber"],
  [
    "ai",
    "AI、LLM 与 Agent",
    "模型调用、工具使用和 Agent 评估。",
    "cpu",
    "violet",
  ],
  ["rag", "RAG 与信息检索", "召回、排序和检索增强生成。", "search", "cyan"],
  [
    "engineering",
    "软件工程与设计模式",
    "应用设计模式、测试与工程权衡。",
    "box",
    "green",
  ],
].map(([id, name, description, icon, tone]) => ({
  id,
  name,
  description,
  icon,
  tone,
}));

const topics = [
  ["collections", "java", "集合框架"],
  ["objects", "java", "对象模型"],
  ["garbage", "jvm", "垃圾回收"],
  ["classloading", "jvm", "类加载"],
  ["memory-model", "concurrency", "Java 内存模型"],
  ["threading", "concurrency", "线程管理与同步"],
  ["android-basics", "android", "组件与生命周期"],
  ["android-main", "android", "线程与性能"],
  ["android-ui", "android", "Compose 状态管理"],
  ["data-structures", "algorithms", "常用数据结构"],
  ["search-algo", "algorithms", "查找算法"],
  ["os-process", "os", "进程与线程"],
  ["os-memory", "os", "内存管理"],
  ["transport", "networks", "传输层"],
  ["web-protocol", "networks", "HTTP"],
  ["indexes", "database", "索引与查询"],
  ["transactions", "database", "事务与隔离"],
  ["agents", "ai", "Agent 设计"],
  ["retrieval", "rag", "检索与排序"],
  ["patterns", "engineering", "设计模式"],
  ["quality", "engineering", "工程质量"],
].map(([id, domainId, name]) => ({ id, domainId, name }));

const points = [];
const questions = [];
const checkpoint = (label, ...terms) => ({ label, terms });

function add({
  id,
  topicId,
  title,
  summary,
  explanation,
  principles,
  example,
  code = "",
  language = "java",
  misconceptions,
  relatedIds = [],
  relevance = 2,
  text,
  reference,
  hints,
  checkpoints,
  difficulty = "intermediate",
  followups = [],
}) {
  points.push({
    id,
    topicId,
    title,
    summary,
    explanation,
    principles,
    example,
    code,
    language,
    misconceptions,
    relatedIds,
    relevance,
  });
  questions.push({
    id: "q-" + id,
    pointId: id,
    text,
    reference,
    hints,
    checkpoints,
    difficulty,
    followups,
  });
}

add({
  id: "hashmap",
  topicId: "collections",
  title: "HashMap 的底层原理",
  relevance: 3,
  summary: "从哈希定位、冲突处理到扩容迁移，梳理 Java 面试中的高频问题。",
  explanation:
    "Java 8 的 HashMap 由桶数组和桶内节点组成。put 先扰动键的 hashCode，再由数组长度定位桶；相同键更新值，不同键在同一桶内处理冲突。桶中通常是链表，满足条件后可转为红黑树。HashMap 允许一个 null 键，且不保证迭代顺序。",
  principles: [
    "桶数组容量是 2 的幂，(n - 1) & hash 取低位作为桶下标。扰动函数将 hashCode 的高位信息混入低位。",
    "链表过长时会考虑树化。Java 8 中树化阈值是 8，数组容量至少为 64，容量不足时优先扩容。",
    "元素数量超过容量 × 负载因子时扩容。默认负载因子 0.75。扩容翻倍后按旧容量对应的新掩码位拆分原有桶。",
  ],
  example:
    "旧容量为 16，两个节点都在下标 3。扩容到 32 后，hash & 16 为 0 的节点仍留在 3，其余移动到 19。迁移只需判断新增的这一位。",
  code: "int h = key.hashCode();\nint hash = h ^ (h >>> 16);\nint index = (table.length - 1) & hash;\n\n// 扩容翻倍后重新定位\nint newIndex = (hash & oldCapacity) == 0 ? index : index + oldCapacity;",
  misconceptions: [
    "负载因子用于计算整体扩容阈值，与单个桶何时树化是两回事。",
    "HashMap 本身没有提供并发写入的线程安全保证。",
  ],
  relatedIds: ["equals", "jmm", "lru"],
  text: "Java 8 中 HashMap 的底层结构是什么？put 时如何处理冲突和扩容？",
  reference:
    "HashMap 使用桶数组，扰动后的哈希通过 (n - 1) & hash 定位桶；比较哈希与 equals 判断是否覆盖。冲突通常形成链表，桶过长且容量至少 64 时可树化为红黑树。超过容量与负载因子之积时扩容翻倍，原桶节点根据 hash & oldCap 分到原下标或原下标加 oldCap。",
  hints: [
    "先描述桶数组和桶里的元素组织方式。",
    "把树化的触发条件与整体扩容阈值分开说明。",
    "思考扩容翻倍以后下标掩码多了哪一位。",
  ],
  checkpoints: [
    checkpoint("桶数组和哈希下标", "桶数组", "桶下标", "n - 1", "哈希定位"),
    checkpoint("链表冲突与红黑树", "红黑树", "treeify"),
    checkpoint("负载因子和扩容条件", "负载因子", "0.75", "load factor"),
    checkpoint(
      "翻倍后按旧容量位拆分",
      "oldcap",
      "旧容量",
      "新增的一位",
      "新增位",
    ),
  ],
  followups: [
    {
      text: "一个桶的链表已经很长。为什么 Java 8 选择树化？如果当前桶数组的容量只有 32，会先做什么？",
      reference:
        "链表最坏需要线性查找，而红黑树在适用的键排序条件下可降低桶内查找成本。桶数组容量小于 64 时优先扩容，使节点有机会分散到不同桶中。",
      checkpoints: [
        checkpoint("长链查找的时间成本", "线性", "o(n)", "对数"),
        checkpoint("容量不足优先扩容", "优先扩容", "先扩容", "小于 64"),
      ],
    },
    {
      text: "容量从 16 扩到 32 时，原来下标是 3 的节点可能去哪里？请用 hash 的位运算推导。",
      reference:
        "新掩码比旧掩码多出二进制的 16 位。如果 hash & 16 等于 0，节点保留下标 3；否则新下标为 3 + 16 = 19。",
      checkpoints: [
        checkpoint("新增掩码位", "16", "新增位"),
        checkpoint("两种新下标与分组规则", "19", "3 + 16", "原下标加"),
      ],
    },
    {
      text: "如果键在插入后修改了参与 hashCode 的字段，使用同一个对象调用 get 可能发生什么？",
      reference:
        "HashMap 节点保存的是插入时的哈希。字段变化可能引发新哈希，导致桶下标变更或哈希比较失败，即使传的是原对象也可能找不到。所以作为键的字段应保持稳定。",
      checkpoints: [
        checkpoint(
          "插入时与查询时哈希可能不同",
          "插入时",
          "新哈希",
          "哈希变化",
        ),
        checkpoint("查找失败与稳定键", "找不到", "不可变", "查找失败"),
      ],
    },
  ],
});

add({
  id: "arraylist",
  topicId: "collections",
  title: "ArrayList 扩容与访问",
  relevance: 3,
  summary: "理解动态数组如何在随机访问和插入成本之间取舍。",
  explanation:
    "ArrayList 使用连续的 Object[] 存储元素。按下标定位是常数操作，头部或中间插入需要移动后续元素；追加达到容量上限时会分配更大的数组并复制旧元素。",
  principles: [
    "区分 size（元素数）和 capacity（底层数组长度）。",
    "常见 OpenJDK 实现按原容量约 1.5 倍增长，同时满足最小所需容量。",
    "单次扩容是 O(n)，连续追加的均摊时间为 O(1)。",
  ],
  example:
    "预知会收集一万个结果时，用 new ArrayList<>(10_000) 或 ensureCapacity 可以减少复制次数。",
  code: 'List<String> names = new ArrayList<>(1_000);\nnames.add("Logos");\nString first = names.get(0);',
  misconceptions: [
    "ensureCapacity 改变底层容量，不能让尚未添加元素的下标变得可访问。",
  ],
  relatedIds: ["hashmap", "binary-search"],
  text: "为什么 ArrayList 追加元素是均摊 O(1)，中间插入却是 O(n)？",
  reference:
    "追加无须移动已有元素，偶尔扩容需要重新分配并复制。由于容量按比例增长，前几次复制成本的总和与最终规模同阶，因此均摊为 O(1)。中间插入会移动后续元素，单次最坏为 O(n)。",
  hints: [
    "区分平时的 append 和恰好扩容时的 append。",
    "考虑容量按固定比例增长时，历次复制开销的总和。",
  ],
  checkpoints: [
    checkpoint("比例扩容并复制", "复制", "扩容"),
    checkpoint("均摊追加与元素移动", "均摊", "后续元素", "移位"),
  ],
});

add({
  id: "equals",
  topicId: "objects",
  title: "equals 与 hashCode 契约",
  relevance: 3,
  summary: "让自定义对象在 HashMap 和 HashSet 中保持正确的相等语义。",
  explanation:
    "equals 描述逻辑相等，hashCode 用于散列分组。equals 相等的两个对象必须具有相同的哈希值；不同对象允许哈希相同。",
  principles: [
    "equals 需要满足自反、对称、传递和一致，且非空对象与 null 比较返回 false。",
    "覆盖 equals 时同步覆盖 hashCode，并使用相同的一组逻辑字段。",
    "键进入集合后，参与相等性和哈希计算的字段应保持稳定。",
  ],
  example:
    "如果 UserId 按 uid 判断相等，两个 uid 相同的实例应当能找到同一个 Map 条目。",
  code: "record UserId(long uid) {}\nvar scores = new HashMap<UserId, Integer>();\nscores.put(new UserId(7), 86);\nint score = scores.get(new UserId(7));",
  misconceptions: [
    "hashCode 相同只能说明可能落在同一个分组，不能推出 equals 相等。",
  ],
  relatedIds: ["hashmap"],
  text: "只重写 equals 而不重写 hashCode，作为 HashMap 的 key 会出现什么问题？",
  reference:
    "equals 为 true 的两个对象必须有相同的 hashCode，否则可能进入不同桶，或在桶内因存储的哈希不同无法进入相等比较。Map 可能保存逻辑重复的键，也可能查询不到原来的值。",
  hints: ["HashMap 先做哪一步，再做 equals？"],
  checkpoints: [
    checkpoint("相等对象的哈希必须相同", "相同", "一致", "契约"),
    checkpoint("分桶与查询失效", "不同桶", "查不到", "重复"),
  ],
});

add({
  id: "gc",
  topicId: "garbage",
  title: "GC Roots 与可达性分析",
  relevance: 3,
  summary: "从引用关系判断对象是否可以被垃圾回收。",
  explanation:
    "可达性分析以一组 GC Roots 为起点遍历引用图。无法通过强引用链从根访问的对象才可能成为回收候选。实际回收还取决于收集器、引用类型和标记阶段。",
  principles: [
    "常见的根包括活跃栈帧中的局部引用、类的静态强引用以及 JNI 全局引用。",
    "没有外部强引用路径的循环引用不会阻碍追踪式 GC。",
    "对象被判定不可达与 GC 立即回收是不同事件。",
  ],
  example:
    "A 和 B 相互引用。当唯一引用 A 的局部变量退出作用域且没有其他根到它们的路径时，两者都可被回收。",
  misconceptions: [
    "可达的对象仍可能是内存泄漏，例如长期存在的缓存一直持有再也不会使用的条目。",
  ],
  relatedIds: ["classloading", "android-handler"],
  text: "JVM 如何判断对象可以被回收？循环引用会导致回收失败吗？",
  reference:
    "JVM 从 GC Roots（例如活跃栈帧引用、静态强引用和 JNI 引用）沿引用关系做可达性分析。没有从任意根到达的强引用路径时，对象可以成为回收候选。没有根路径的环可以一起被回收。",
  hints: [
    "画出引用图，并在图上标出根节点。",
    "如果 A 与 B 都不与任何根连通，互相引用会改变什么？",
  ],
  checkpoints: [
    checkpoint("从 GC Roots 遍历", "gc roots", "根对象", "根节点"),
    checkpoint("循环引用仍可回收的条件", "循环", "可达", "引用链"),
  ],
});

add({
  id: "classloading",
  topicId: "classloading",
  title: "类加载与双亲委派",
  relevance: 2,
  summary: "理解类加载器如何查找类，以及类身份如何确定。",
  explanation:
    "传统的 ClassLoader.loadClass 先检查是否已加载，再让父加载器尝试找到目标类，最后自己查找。运行时的类由二进制类名与定义它的加载器共同标识。",
  principles: [
    "加载之后还有链接（验证、准备、解析）与初始化。",
    "委派让公共类型可以由上层加载器共享，减少核心类被用户代码覆盖的机会。",
    "线程上下文加载器可帮助上层框架访问下层提供的实现。",
  ],
  example:
    "两套插件各自定义了同名 com.example.Task。若各自加载器分别定义该类，二者的 Task 类型不能直接强转。",
  misconceptions: [
    "双亲委派是一种常见约定。自定义类加载策略可能调整委派顺序。",
  ],
  relatedIds: ["gc"],
  text: "双亲委派如何工作？两个类名完全相同的对象一定可以相互转换吗？",
  reference:
    "加载器优先让父加载器查找，父加载器找不到时再自己查找。即使类名相同，若定义类的加载器不同，运行时也视为不同类型，不能直接强转。",
  hints: ["类的运行时身份包含类名以及什么？"],
  checkpoints: [
    checkpoint("先委派父加载器", "父加载器", "父类加载器"),
    checkpoint("定义加载器参与类身份", "定义", "不同类型", "强转"),
  ],
});

add({
  id: "jmm",
  topicId: "memory-model",
  title: "volatile 与 happens-before",
  relevance: 3,
  summary: "用 happens-before 解释线程之间的可见性和有序性。",
  explanation:
    "Java 内存模型规定一个线程的写入何时必须对其他线程可见。对 volatile 变量的写 happens-before 随后对同一变量的读。随写入发布的其他内存操作也可经由传递性建立可见性。",
  principles: [
    "volatile 读写提供可见性和相关顺序约束。",
    "i++ 包含读、计算和写，不能靠 volatile 让整个操作原子化。",
    "synchronized 的解锁与随后对同一锁的加锁之间也有 happens-before。",
  ],
  example:
    "线程 A 先写入 data 再将 volatile ready 设为 true。线程 B 读到 ready=true 后，能看到 A 发布的 data。",
  code: "int data;\nvolatile boolean ready;\n\nvoid publish() { data = 42; ready = true; }\nint read() { return ready ? data : -1; }",
  misconceptions: [
    "保证单次 volatile 读和写的语义，无法保证由多次操作组成的复合更新不被交错。",
  ],
  relatedIds: ["threadpool", "locks"],
  text: "volatile 保证什么？为什么 volatile int count 也无法保证 count++ 线程安全？",
  reference:
    "volatile 写对后续读取建立 happens-before，提供可见性与相关顺序约束。count++ 仍是读取、计算、写入三个步骤，两个线程可能读到同一旧值并造成丢失更新。可用 AtomicInteger.incrementAndGet 或锁实现原子更新。",
  hints: [
    "把 count++ 拆成 CPU 可能执行的几个步骤。",
    "用两个线程都读到 0 的例子说明后续结果。",
  ],
  checkpoints: [
    checkpoint("可见性和顺序保证", "可见性", "happens-before"),
    checkpoint("复合操作存在交错", "读、", "读取", "丢失更新", "三个步骤"),
    checkpoint("原子更新方案", "atomicinteger", "加锁", "synchronized"),
  ],
  followups: [
    {
      text: "两个线程同时执行 count++。从 count=0 出发，请给出一个最终 count 仍为 1 的执行顺序。",
      reference:
        "A 读 0，B 也读 0，A 计算并写回 1，B 计算并写回 1。每一次单独的 volatile 读写都满足可见性语义，复合更新仍会丢失。",
      checkpoints: [
        checkpoint("两个线程都读取相同的旧值", "都读", "读取 0", "读到 0"),
        checkpoint("两个线程分别写回 1", "写回", "写入 1"),
      ],
    },
  ],
});

add({
  id: "threadpool",
  topicId: "threading",
  title: "ThreadPoolExecutor 执行顺序",
  relevance: 3,
  summary: "解释任务何时创建工作线程、进入队列或被拒绝。",
  explanation:
    "线程池优先创建核心线程。核心线程数已满时，尝试入队；入队失败后才尝试创建非核心线程至最大线程数。无法添加线程或处于关闭状态时走拒绝策略。",
  principles: [
    "无界队列通常让最大线程数难以发挥作用。",
    "有界队列需要按吞吐、延迟和内存容量设置。",
    "拒绝策略要让调用者能够观察到超载与失败。",
  ],
  example:
    "核心 2、最大 4、队列 2，前两个长任务创建线程，第 3、4 个等待，第 5、6 个创建额外线程，第 7 个被拒绝。",
  code: "var pool = new ThreadPoolExecutor(\n    2, 4, 30, TimeUnit.SECONDS,\n    new ArrayBlockingQueue<>(2),\n    new ThreadPoolExecutor.AbortPolicy());",
  misconceptions: ["任务并不会总是创建线程到 maximumPoolSize 后才去排队。"],
  relatedIds: ["jmm", "os-thread"],
  text: "说明 ThreadPoolExecutor 接收任务的流程。使用无界队列会产生什么影响？",
  reference:
    "核心线程不足时创建线程；否则先入队。队列满后才尝试扩至最大线程数，失败则执行拒绝策略。无界队列通常使任务持续排队，最大线程数难以被触发，积压时延迟和内存占用上升。",
  hints: ["沿着核心线程数、队列和最大线程数这三个判断说明。"],
  checkpoints: [
    checkpoint("核心线程后先入队", "核心", "入队", "队列"),
    checkpoint("队列满时扩容或拒绝", "拒绝", "最大线程"),
    checkpoint("无界队列积压", "积压", "无界", "内存"),
  ],
});

add({
  id: "locks",
  topicId: "threading",
  title: "synchronized 与 ReentrantLock",
  summary: "为临界区选择合适的互斥机制。",
  explanation:
    "synchronized 使用对象监视器，由语言保证退出临界区时释放锁。ReentrantLock 是显式锁，附带可中断获取、定时尝试和多个 Condition 等能力。",
  principles: [
    "两者均可重入，也能建立相应的内存可见性关系。",
    "显式锁需要将 unlock 放入 finally。",
    "公平锁减少插队机会，也可能降低吞吐。",
  ],
  example: "需要在等待锁期间响应任务取消时，可考虑 lockInterruptibly。",
  code: "lock.lock();\ntry {\n    updateSharedState();\n} finally {\n    lock.unlock();\n}",
  misconceptions: [
    "不能仅凭使用 synchronized 或显式锁判断性能，应以具体场景测量。",
  ],
  relatedIds: ["jmm", "threadpool"],
  text: "什么场景会使用 ReentrantLock？它与 synchronized 有哪些共同点？",
  reference:
    "两者支持互斥、可重入和锁释放后的可见性。可中断获取、定时尝试或多个条件队列场景适合 ReentrantLock，同时必须在 finally 中释放锁。",
  hints: ["考虑等待锁的线程能否提前放弃等待。"],
  checkpoints: [
    checkpoint("互斥和可重入", "互斥", "可重入"),
    checkpoint("显式锁附加能力", "中断", "trylock", "condition"),
    checkpoint("显式释放", "finally", "unlock"),
  ],
});

add({
  id: "activity",
  topicId: "android-basics",
  title: "Activity 生命周期与状态恢复",
  relevance: 3,
  summary: "区分界面重建、进程死亡和应用数据持久化。",
  explanation:
    "Activity 在创建、可见、可交互、暂停、停止和销毁等阶段收到相应回调。旋转等配置变化常会重建 Activity。任务回到前台时，进程或 Activity 可能已被系统销毁。",
  principles: [
    "ViewModel 在常规配置变化中保留实例，不跨进程死亡。",
    "小型界面状态可放进 SavedStateHandle 或 saved instance state。",
    "需要长期保留的数据应写入持久化存储。",
  ],
  example:
    "搜索页的查询词可存入 SavedStateHandle，而收藏结果写入 Room。进程重建后可以恢复查询词并重新读取结果。",
  code: 'class SearchViewModel(private val state: SavedStateHandle) : ViewModel() {\n    val query = state.getStateFlow("query", "")\n    fun setQuery(text: String) { state["query"] = text }\n}',
  language: "kotlin",
  misconceptions: ["应用进程被系统终止时，不能依赖 onDestroy 一定被调用。"],
  relatedIds: ["compose-state", "android-handler"],
  text: "屏幕旋转和进程被回收后，ViewModel、SavedStateHandle 分别可以恢复哪些状态？",
  reference:
    "配置变化重建 Activity 时，作用域对应的 ViewModel 可保留内存状态。进程死亡会丢失 ViewModel，重建时 SavedStateHandle 可以恢复已保存的少量 UI 状态。持久业务数据应写入磁盘。",
  hints: ["先判断 ViewModel 对应的进程是否还存在。"],
  checkpoints: [
    checkpoint("配置变化与 ViewModel 保留", "配置变化", "旋转"),
    checkpoint("进程死亡与已保存状态", "savedstatehandle", "进程死亡"),
    checkpoint("持久化业务数据", "磁盘", "持久化", "room"),
  ],
});

add({
  id: "android-handler",
  topicId: "android-main",
  title: "Handler 消息机制",
  relevance: 3,
  summary: "追踪 Message 从发送线程到目标线程的完整路径。",
  explanation:
    "Looper 持续从线程对应的 MessageQueue 取出到期的消息，并交给消息的目标 Handler 分发。Handler 绑定到 Looper，消息入队可以来自其他线程。",
  principles: [
    "发送消息通常只是入队，处理消息的线程由绑定的 Looper 决定。",
    "一个 Looper 可供多个 Handler 使用，每个消息记录其目标 Handler。",
    "延迟消息可能通过持有回调延长 Activity 生命周期，应按生命周期移除。",
  ],
  example:
    "后台线程完成解析后，通过绑定 mainLooper 的 Handler 将渲染任务安排到主线程。",
  code: "val mainHandler = Handler(Looper.getMainLooper())\nmainHandler.post {\n    render(result)\n}",
  language: "kotlin",
  misconceptions: ["Handler 不是线程。post 也不会自动创建工作线程。"],
  relatedIds: ["anr", "activity", "os-thread"],
  text: "Handler、Looper 和 MessageQueue 各自负责什么？为什么可以从子线程更新主线程 UI？",
  reference:
    "Handler 将 Message 或 Runnable 放进其绑定的 Looper 对应的 MessageQueue。目标线程上的 Looper 持续取消息，再调用目标 Handler 分发。绑定主线程 Looper 时，回调最终在主线程运行。",
  hints: [
    "区分消息入队的线程和消息执行的线程。",
    "想一想 Message 如何知道应该交给哪个 Handler。",
  ],
  checkpoints: [
    checkpoint("Handler 绑定 Looper 并入队", "绑定", "入队", "post"),
    checkpoint("MessageQueue 负责排队", "messagequeue", "消息队列"),
    checkpoint("目标 Looper 线程执行", "主线程", "分发", "dispatchmessage"),
  ],
  followups: [
    {
      text: "如果一个 Handler 持有 Activity 的回调，页面退出后队列里还有延迟消息，这个 Activity 为什么可能无法回收？",
      reference:
        "队列在消息到期前仍持有 Message；Message 可引用 Handler 或捕获 Activity 的 Runnable。这条强引用链让 Activity 保持可达。可在生命周期结束时取消相应回调或使用生命周期感知的任务。",
      checkpoints: [
        checkpoint("说明完整引用链", "引用链", "持有", "捕获"),
        checkpoint("生命周期结束时取消任务", "取消", "remove", "移除"),
      ],
    },
  ],
});

add({
  id: "anr",
  topicId: "android-main",
  title: "ANR 定位与主线程阻塞",
  relevance: 3,
  summary: "用线程栈、系统事件和时间线定位应用无响应的原因。",
  explanation:
    "ANR 表示系统等待应用在规定时间内处理某类事件超时。输入事件处理、组件回调等具有不同的时限，其共同点是某个系统期望的响应未及时发生。",
  principles: [
    "先确认 ANR 类型与时间，再比对主线程和相关工作线程的栈。",
    "主线程可能执行慢 I/O，也可能等待锁、Binder 或工作线程结果。",
    "用 trace 或性能工具观察阻塞时段，验证修复前后的时序。",
  ],
  example:
    "主线程在 synchronized 入口等待时，沿锁持有关系找到工作线程；如果它持锁执行磁盘扫描，应缩小临界区。",
  misconceptions: [
    "主线程栈停在 nativePollOnce 时可能是采样时已恢复，需要结合相关时间线判断。",
  ],
  relatedIds: ["android-handler", "locks"],
  text: "线上发生 ANR，主线程栈显示等待锁。你会如何定位，并验证修复？",
  reference:
    "用时间戳对应 ANR 类型，分析主线程等待的监视器及持有该锁的线程，定位慢 I/O 或锁竞争。缩短锁占用时间或把阻塞操作挪出关键路径，再用 trace 与复现测试比较响应时延。",
  hints: ["找到主线程等待的资源后，继续追踪谁拥有资源。"],
  checkpoints: [
    checkpoint("追踪锁持有线程", "锁持有", "持锁", "工作线程"),
    checkpoint("验证时序与修复", "trace", "复现", "时延"),
  ],
});

add({
  id: "compose-state",
  topicId: "android-ui",
  title: "Compose 重组与状态提升",
  summary: "理解可观察状态的读取与单向数据流。",
  explanation:
    "Compose 追踪组合期间对 State 的读取，状态变化会让相关作用域需要重组。把状态向上提升，让子组件通过参数读取、通过事件回调请求变更。",
  principles: [
    "remember 保留重组间的值；移出组合后值可能消失。",
    "rememberSaveable 按可保存的形式保留适合恢复的 UI 状态。",
    "稳定的键、纯 UI 函数与恰当的状态作用域有助于控制重组。",
  ],
  example:
    "搜索框接收 query 与 onQueryChange，将业务状态放到屏幕层，组件更易复用和测试。",
  code: "@Composable\nfun SearchBox(query: String, onChange: (String) -> Unit) {\n    TextField(value = query, onValueChange = onChange)\n}",
  language: "kotlin",
  misconceptions: [
    "重组只执行受影响的组合逻辑，不能理解成整个屏幕都重新创建。",
  ],
  relatedIds: ["activity"],
  text: "Compose 中状态提升能解决什么问题？remember 能在旋转之后保留值吗？",
  reference:
    "状态提升让上层持有状态，子组件读取参数并通过回调上报事件，便于复用及测试。remember 只跨重组保留；旋转会重建组合，需要合适的 rememberSaveable、ViewModel 等机制。",
  hints: ["区分重组、离开组合与 Activity 重建。"],
  checkpoints: [
    checkpoint("单向数据流", "参数", "回调", "单向"),
    checkpoint(
      "remember 与 persist 的边界",
      "重组",
      "remembersaveable",
      "viewmodel",
    ),
  ],
});

add({
  id: "lru",
  topicId: "data-structures",
  title: "LRU 缓存设计",
  relevance: 3,
  summary: "把哈希访问与双向链表结合，维护最近使用顺序。",
  explanation:
    "LRU 在容量有限时淘汰最久未访问的条目。哈希表从键直接定位节点，双向链表维护访问顺序。",
  principles: [
    "get 命中后，移动该节点到最近使用的一端。",
    "更新旧键也要更新访问顺序，容量满时淘汰最旧节点并删除其映射。",
    "维护前后哨兵节点可以简化链表边界。",
  ],
  example:
    "容量为 2，依次访问 A、B、A，再加入 C。此时淘汰 B，因为 A 有一次更新的访问。",
  code: 'var cache = new LinkedHashMap<String, Integer>(16, 0.75f, true);\ncache.put("A", 1);\ncache.put("B", 2);\ncache.get("A");',
  misconceptions: [
    "只用链表查找键通常是 O(n)，只用 HashMap 无法直接维护最近使用顺序。",
  ],
  relatedIds: ["hashmap"],
  text: "如何让 LRU 的 get 和 put 都达到平均 O(1)？",
  reference:
    "哈希表由 key 查到双向链表节点；命中或更新时 O(1) 摘除节点并移到最新端。新增超出容量时从另一端摘除最旧节点，并同步删除哈希表中的键。",
  hints: ["分别为快速定位节点和快速调整访问顺序选择结构。"],
  checkpoints: [
    checkpoint("哈希表按键定位", "哈希表", "hashmap"),
    checkpoint("双向链表调整顺序", "双向链表", "链表"),
    checkpoint("淘汰与映射同步", "淘汰", "删除映射"),
  ],
});

add({
  id: "binary-search",
  topicId: "search-algo",
  title: "二分查找与边界条件",
  summary: "用一致的区间不变量定位第一个满足条件的元素。",
  explanation:
    "二分适用于有序数据或单调谓词。查找 lower bound 时，维护半开区间 [lo, hi)，每次用中点判断应排除哪一半；结束时 lo 是第一个不小于目标的位置。",
  principles: [
    "在进入循环前明确候选区间的开闭。",
    "当 a[mid] < x 时，排除 mid；否则 mid 仍可能是答案。",
    "使用 lo + (hi - lo) / 2 避免 lo + hi 溢出。",
  ],
  example: "在 [1, 2, 2, 2, 5] 中查找第一个不小于 2 的元素，返回下标 1。",
  code: "int lo = 0, hi = a.length;\nwhile (lo < hi) {\n    int mid = lo + (hi - lo) / 2;\n    if (a[mid] < target) lo = mid + 1;\n    else hi = mid;\n}\nreturn lo;",
  misconceptions: [
    "当返回 a.length 时，说明没有元素满足条件，调用者不应直接访问该下标。",
  ],
  relatedIds: ["arraylist"],
  text: "如何用二分找到有重复元素的排序数组中第一个大于等于目标的位置？",
  reference:
    "使用半开区间 [lo, hi)。若 a[mid] < target，令 lo=mid+1；否则令 hi=mid，继续寻找更靠左的候选。结束时 lo 即插入位置，可能等于数组长度。",
  hints: ["如果中点已满足条件，左半边是否还有答案？"],
  checkpoints: [
    checkpoint("半开区间与循环结束", "半开", "[lo", "lo < hi"),
    checkpoint("正确更新边界", "mid + 1", "mid+1", "hi=mid", "hi = mid"),
  ],
});

add({
  id: "os-thread",
  topicId: "os-process",
  title: "进程、线程与上下文切换",
  relevance: 3,
  summary: "区分资源隔离与调度，并分析切换的成本。",
  explanation:
    "进程通常拥有独立的虚拟地址空间和资源集合。线程是执行与调度单元，同一进程内线程共享地址空间及多数进程资源，分别保有自己的栈和寄存器状态。",
  principles: [
    "切换线程需要保存和恢复寄存器、栈指针与程序计数器。",
    "切换进程还可能更换地址空间上下文，并产生 TLB 或缓存开销。",
    "线程之间共享数据方便，访问共享可变状态需要同步。",
  ],
  example:
    "浏览器用多进程隔离页面，在单个进程内再用多个线程处理渲染、任务调度和 I/O。",
  misconceptions: [
    "进程切换的成本依赖硬件、内核和工作集，无法给出固定的倍数。",
  ],
  relatedIds: ["threadpool", "virtual-memory"],
  text: "进程和线程分别拥有哪些资源？为什么进程切换通常更重？",
  reference:
    "进程有独立的虚拟地址空间等资源；同进程内线程共享地址空间，各自有栈和寄存器。两种切换都需要保存执行状态，进程切换还可能改变页表上下文，引入 TLB 等额外开销。",
  hints: ["分别从地址空间、栈和寄存器三个方面回答。"],
  checkpoints: [
    checkpoint("进程资源隔离", "独立", "虚拟地址"),
    checkpoint("线程共享与私有状态", "共享", "寄存器", "栈"),
    checkpoint("页表与缓存开销", "页表", "tlb", "缓存"),
  ],
});

add({
  id: "virtual-memory",
  topicId: "os-memory",
  title: "虚拟内存与缺页异常",
  summary: "理解虚拟地址映射和操作系统处理缺页的过程。",
  explanation:
    "虚拟内存把进程地址分成页，通过页表映射到物理页框并附加权限。TLB 缓存近期地址转换。访问需要处理的页面时，处理器触发缺页异常。",
  principles: [
    "合法地址的缺页可能是按需分配、读入文件或写时复制。",
    "地址非法或权限不符且不能修复时，内核向进程报告错误。",
    "大量缺页可能让程序受制于存储访问延迟。",
  ],
  example:
    "首次访问 mmap 的文件时，合法的映射可能尚无物理页，内核按需加载对应数据页。",
  misconceptions: [
    "TLB 未命中通常需要查页表。只有页表或访问条件需要内核介入时才触发缺页异常。",
  ],
  relatedIds: ["os-thread"],
  text: "TLB miss 与 page fault 有什么区别？一次合法的 page fault 如何处理？",
  reference:
    "TLB miss 表示没有缓存地址转换，可以通过页表查到有效映射。缺页异常需要内核检查地址和权限，按需分配或装入页，更新页表并重新执行访问。",
  hints: ["把 TLB 看成缓存，区分缓存缺失与映射本身缺失。"],
  checkpoints: [
    checkpoint("TLB 是地址转换缓存", "缓存", "查页表"),
    checkpoint("缺页由内核处理后重试", "内核", "重试", "重新执行"),
  ],
});

add({
  id: "tcp",
  topicId: "transport",
  title: "TCP 三次握手",
  relevance: 3,
  summary: "从序列号同步与确认语义解释连接建立。",
  explanation:
    "双方分别选择初始序列号。客户端发送 SYN，服务端返回带确认号的 SYN+ACK，客户端再确认服务端的 SYN。连接建立后双方知道对方的初始序列号并确认其被接收。",
  principles: [
    "SYN 消耗一个序列号，所以 ACK 确认对方初始序列号加一。",
    "第三次握手让服务端知道其 SYN 已被客户端收到。",
    "半开连接、重传和超时机制影响握手的资源占用。",
  ],
  example:
    "客户端 ISN 为 100，服务端 ISN 为 500。第三个报文确认 ack=501，后续客户端序列号从 101 开始。",
  misconceptions: [
    "三次握手用于建立可靠传输的连接状态，不代表后续网络永远不会丢包。",
  ],
  relatedIds: ["http2"],
  text: "TCP 为什么需要三次握手？第三次握手确认了什么？",
  reference:
    "客户端发送带初始序列号的 SYN，服务端发送自己的 SYN 并 ACK 客户端，最后客户端 ACK 服务端。第三次让服务端确认自己的初始序列号已被对方接收，从而同步双向连接状态。",
  hints: ["服务端发出 SYN+ACK 后，它还缺少哪一方的确认？"],
  checkpoints: [
    checkpoint("双方同步初始序列号", "序列号", "isn"),
    checkpoint("第三次确认服务端 SYN", "服务端", "syn", "ack"),
  ],
});

add({
  id: "http2",
  topicId: "web-protocol",
  title: "HTTP/2 多路复用",
  summary: "解释同一连接内交错传输多个请求的机制与边界。",
  explanation:
    "HTTP/2 将消息拆成二进制帧，用 stream ID 关联请求和响应。不同逻辑流可在一条 TCP 连接上交错传输。",
  principles: [
    "多路复用降低单个请求阻塞同一连接后续 HTTP 请求的影响。",
    "底层 TCP 有序字节流仍可能因丢包造成跨流阻塞。",
    "HTTP/3 使用 QUIC 提供独立流级交付。",
  ],
  example:
    "浏览器在同一连接中同时加载 CSS 和图片，服务端可在发送图片的过程中插入 CSS 的数据帧。",
  misconceptions: [
    "多路复用不是消除一切队头阻塞。TCP 层仍可能等待丢失的字节。",
  ],
  relatedIds: ["tcp"],
  text: "HTTP/2 如何实现多路复用？为什么 TCP 丢包仍能阻塞其他流？",
  reference:
    "HTTP/2 通过帧和 stream ID 在同一个 TCP 连接中交错传输多个流。TCP 必须按字节顺序交付；一个丢包就可能挡住后续承载其他流的字节。",
  hints: ["分别讨论 HTTP 报文与 TCP 字节流的交付单位。"],
  checkpoints: [
    checkpoint("帧与流标识", "stream id", "流标识", "帧"),
    checkpoint("TCP 按序交付", "按序", "字节流", "队头阻塞"),
  ],
});

add({
  id: "innodb-index",
  topicId: "indexes",
  title: "MySQL B+ 树索引",
  relevance: 3,
  summary: "理解 InnoDB 叶子节点组织方式、回表与覆盖索引。",
  explanation:
    "InnoDB 索引通常使用 B+ 树。聚簇索引的叶子节点保存完整行，二级索引的叶子节点保存索引列和对应的主键值。",
  principles: [
    "高扇出有助于降低树高，叶子页相邻链接便于按范围读取。",
    "通过二级索引拿到主键后再查聚簇索引称为回表。",
    "需要投影和过滤的列均可从索引获得时，通常可以避免回表。",
  ],
  example:
    "索引 (user_id, created_at) 可以支持按 user_id 查最近创建时间；若还需要一个不在索引中的字段，可能要回表。",
  code: "CREATE INDEX idx_orders_user_time ON orders(user_id, created_at);\nSELECT user_id, created_at FROM orders WHERE user_id = 42;",
  language: "sql",
  misconceptions: ["二级索引叶子节点通常存主键值，不能理解成存储整行数据。"],
  relatedIds: ["mvcc", "binary-search"],
  text: "InnoDB 为什么适合用 B+ 树做索引？什么情况下二级索引需要回表？",
  reference:
    "B+ 树的高扇出让树较浅，叶子页便于顺序范围读。InnoDB 二级索引的叶子包含索引列与主键。如果查询所需数据不在二级索引中，就用主键再查聚簇索引；覆盖索引可以避免这类回表。",
  hints: ["比较聚簇索引和二级索引叶子节点保存的数据。"],
  checkpoints: [
    checkpoint("B+ 树扇出与范围扫描", "扇出", "树高", "范围"),
    checkpoint("二级索引保存主键", "主键", "聚簇索引"),
    checkpoint("覆盖索引避免回表", "覆盖索引", "所需列"),
  ],
});

add({
  id: "mvcc",
  topicId: "transactions",
  title: "MVCC 与 Read View",
  relevance: 3,
  summary: "判断 InnoDB 一致性读能观察到哪些行版本。",
  explanation:
    "MVCC 通过行的历史版本和 Read View 管理可见性。遇到当前事务不可见的版本时，可以沿 undo log 版本链找可见版本。",
  principles: [
    "Read Committed 通常为每次一致性读生成新的 Read View。",
    "Repeatable Read 通常复用事务里初次一致性读取建立的 Read View。",
    "锁定读的行为需结合具体 SQL、隔离级别和锁策略。",
  ],
  example:
    "会话 A 两次查询之间，会话 B 提交更新。RC 下 A 的第二次一致性读通常能看到更新，RR 下复用同一快照时看不到。",
  misconceptions: ["快照读的可见性规则不能直接套到 SELECT FOR UPDATE。"],
  relatedIds: ["innodb-index"],
  text: "MVCC 如何实现一致性读？Read Committed 和 Repeatable Read 有何不同？",
  reference:
    "读取时按照 Read View 判定行版本的事务是否可见，不可见则沿 undo 版本链找合适版本。RC 每次一致性读创建新快照；RR 在事务内通常复用首次一致性读的快照。",
  hints: ["考虑先后两次查询跨越另一个事务提交时的结果。"],
  checkpoints: [
    checkpoint("Read View 判断版本可见性", "read view", "可见性"),
    checkpoint("undo 版本链", "undo", "版本链"),
    checkpoint("两种隔离级别的快照时机", "每次", "首次", "复用"),
  ],
});

add({
  id: "tool-calling",
  topicId: "agents",
  title: "LLM 工具调用与执行边界",
  relevance: 3,
  summary: "区分模型提出的工具请求与应用真正执行的操作。",
  explanation:
    "工具调用由模型生成符合约定的工具名称和参数。应用解析并验证参数、根据权限决定是否执行工具，随后把执行结果交给模型。",
  principles: [
    "工具参数和工具返回数据都需要视为不可信输入。",
    "用明确的 schema、权限限定与幂等性约束工具行为。",
    "失败、超时和反复调用需要可观测的上限。",
  ],
  example:
    "模型建议读取一条本地学习记录。服务端先检查记录 id、访问权限和查询预算，再返回相关内容。",
  misconceptions: ["模型发出结构化 JSON 并不等于参数有效或操作已经执行。"],
  relatedIds: ["agent-eval", "rag-retrieval"],
  text: "请描述 LLM 发起工具调用到获得工具结果的过程。应用该做哪些校验？",
  reference:
    "模型输出工具名和参数，应用校验 schema、可用工具、权限及参数范围，按预算执行。将成功或失败结果作为工具消息返回模型。重复请求应结合操作幂等性处理。",
  hints: ["标明模型、应用和工具分别负责什么。"],
  checkpoints: [
    checkpoint("应用控制真正执行", "应用", "服务端", "执行"),
    checkpoint("参数与权限验证", "schema", "权限", "校验"),
    checkpoint("返回结果与失败处理", "结果", "重试", "幂等"),
  ],
});

add({
  id: "agent-eval",
  topicId: "agents",
  title: "Agent 评估与失败归因",
  summary: "从任务结果和关键过程证据判断 Agent 表现。",
  explanation:
    "Agent 评估可同时记录任务结果、工具选择、参数准确度、时间和成本。用可复现的任务输入和独立判定标准，识别模型、工具和外部状态造成的不同错误。",
  principles: [
    "将最终答案与客观状态或可验证证据比较。",
    "重要场景保留工具调用轨迹，检查单步错误如何传递。",
    "保留覆盖常见故障与边界条件的回归样本。",
  ],
  example:
    "检索型任务中，真值文档未被召回与模型未使用已召回文档应分别记录，便于采取不同修复。",
  misconceptions: [
    "任务成功率主要反映最终结果，单独使用可能掩盖步骤违规或不必要的成本。",
  ],
  relatedIds: ["tool-calling", "rag-rerank"],
  text: "如何设计一个工具型 Agent 的离线评估，并定位一次失败来自模型还是工具？",
  reference:
    "用确定的任务和环境构建可复现样本，验证最终状态并记录工具选择、参数和返回。比较失败样本的调用轨迹，区分错误计划、参数违规、执行失败和结果理解问题。",
  hints: ["如果最后答案错误，你需要保存哪些中间证据？"],
  checkpoints: [
    checkpoint("可复现任务与结果真值", "可复现", "真值", "基准"),
    checkpoint("过程轨迹和分层归因", "轨迹", "日志", "参数"),
  ],
});

add({
  id: "rag-retrieval",
  topicId: "retrieval",
  title: "RAG 召回与生成",
  relevance: 3,
  summary: "定位检索增强生成中证据缺失或引用不准确的环节。",
  explanation:
    "RAG 先根据问题检索相关资料，可再重排与压缩候选，然后把证据传给生成模型。查询改写、文档切块和上下文预算会共同影响回答。",
  principles: [
    "切块大小影响召回粒度和上下文完整度。",
    "语义向量擅长近义召回，关键词检索对精确标识符和专有名词有优势。",
    "评估时分别检查是否找到了证据，以及回答是否忠于证据。",
  ],
  example:
    "包含异常类名的查询可以结合 BM25 与向量检索，随后用重排序挑选支持排障结论的段落。",
  misconceptions: ["为模型提供检索片段仍无法自动保证答案正确或引用准确。"],
  relatedIds: ["rag-rerank", "agent-eval"],
  text: "RAG 答错时，怎样区分是没检索到证据，还是模型忽略了证据？",
  reference:
    "记录召回和重排后的片段，先用标注证据检查召回、排序与截断。如果正确证据进入模型上下文，再检查回答依据、引用及幻觉情况，分开评估检索和生成。",
  hints: ["沿着召回、重排、生成三个阶段检查中间产物。"],
  checkpoints: [
    checkpoint("验证召回证据", "召回", "标注", "重排"),
    checkpoint("核实生成是否忠实引用", "忠实", "引用", "幻觉"),
  ],
});

add({
  id: "rag-rerank",
  topicId: "retrieval",
  title: "向量召回与重排序",
  summary: "用两阶段检索在吞吐、召回率和排序精度之间取舍。",
  explanation:
    "可预计算的文档向量使向量索引能快速返回候选。重排序对少量候选联合考虑问题和正文，通常更精细，同时成本更高。",
  principles: [
    "第一阶段优先保证相关候选进入集合。",
    "第二阶段通过更丰富的交互特征调整候选顺序。",
    "重排无法找回召回阶段遗漏的文档。",
  ],
  example: "向量或混合检索召回 50 条，交叉编码器选择前 5 条作为模型上下文。",
  misconceptions: [
    "增大候选集通常增加重排成本，需要在目标召回率和时延下测量。",
  ],
  relatedIds: ["rag-retrieval"],
  text: "为什么实际 RAG 会采用向量召回后再重排序？它们各自优化什么？",
  reference:
    "向量索引用低成本从大规模语料召回候选，主要保证相关内容进入集合。重排联合阅读问题与候选，用更高成本改善前列精度，随后仅将最相关片段交给生成模型。",
  hints: ["比较对整个库和仅对 50 个候选使用复杂模型的成本。"],
  checkpoints: [
    checkpoint("低成本高召回", "召回率", "候选", "向量索引"),
    checkpoint("高成本精细排序", "精度", "相关性", "交叉编码"),
  ],
});

add({
  id: "strategy",
  topicId: "patterns",
  title: "策略模式与行为替换",
  summary: "将可变算法从执行流程中提取，保持调用方稳定。",
  explanation:
    "策略模式定义一组可以互换的行为，通过共享接口让上下文委派给被选中的策略。选择策略通常由配置或上层业务决定。",
  principles: [
    "共同接口应该表达同一个业务契约。",
    "用组合代替在流程内部堆叠条件。",
    "简单策略也可用函数或 lambda 表达。",
  ],
  example:
    "不同通知渠道选择不同发送策略，同时复用统一的去重、记录和失败处理流程。",
  code: "interface PricingStrategy { long price(Order order); }\nlong quote(Order order, PricingStrategy strategy) {\n    return strategy.price(order);\n}",
  misconceptions: [
    "策略模式没有消除选择逻辑，而是让选择发生在边界并使具体算法独立。",
  ],
  relatedIds: ["testing"],
  text: "策略模式如何改善不断增长的 if/else？什么情况下简单条件更合适？",
  reference:
    "把可替换算法实现为共享接口，调用方只使用契约，策略选择移到配置或边界。规则只有少量且稳定时，直接条件可更易理解，拆分的对象和注入成本未必值得。",
  hints: ["说明策略选择在哪里，以及替换算法需要改动哪些代码。"],
  checkpoints: [
    checkpoint("共有契约与组合", "接口", "组合", "委派"),
    checkpoint("选择与实现分离", "选择", "边界", "配置"),
  ],
});

add({
  id: "testing",
  topicId: "quality",
  title: "测试分层与回归用例",
  summary: "为逻辑、组件边界与端到端路径选择合适的验证方式。",
  explanation:
    "单元测试验证边界清晰的逻辑，集成测试覆盖模块或依赖之间的契约，端到端测试检查用户在真实入口的完整结果。",
  principles: [
    "用少量高价值端到端场景覆盖关键流程。",
    "已知回归最好在能可靠复现错误的最低测试层覆盖。",
    "验证可见行为，避免过度依赖实现细节。",
  ],
  example:
    "为下单价格编写单元测试，为事务持久化编写集成测试，为结算流程编写一条端到端测试。",
  misconceptions: ["高代码覆盖率无法单独保证测试能捕获需求或状态一致性问题。"],
  relatedIds: ["strategy", "agent-eval"],
  text: "数据库写入失败导致下单状态不一致，你会在哪一层补回归测试？",
  reference:
    "用集成测试覆盖真实事务边界，在可控位置模拟写入失败，断言订单与库存状态都回滚。关键用户路径可用端到端测试检查失败反馈及重试效果。",
  hints: ["哪个测试层可以可靠观察多个数据库写入的一致性？"],
  checkpoints: [
    checkpoint("用集成测试覆盖真实边界", "集成", "事务"),
    checkpoint("失败注入与最终状态", "模拟", "失败", "回滚"),
  ],
});

function makeExample({
  id,
  pointId,
  at,
  score,
  answer,
  missing = [],
  contact,
  depth = 1,
}) {
  const question = questions.find((item) => item.pointId === pointId);
  const quote = answer.split(/[。！？]/)[0];
  const scores = Object.fromEntries(
    Object.keys(DIMENSIONS).map((key, index) => [
      key,
      Math.max(0, Math.min(100, score + [6, -4, -7, 5, 0, 3][index])),
    ]),
  );
  return {
    id,
    questionId: question.id,
    pointId,
    text: question.text,
    reference: question.reference,
    kind: contact || "practice",
    at,
    answer,
    mark: "answered",
    depth,
    score,
    source: "example",
    result: {
      source: "example",
      score,
      scores,
      summary: missing.length
        ? "已涉及部分关键概念，仍需把实现条件与执行过程讲完整。"
        : "概念完整，解释了关键条件与实现过程。",
      correct: quote ? [{ note: "这段回答给出了相关机制。", quote }] : [],
      missing,
      incorrect: [],
      improvements: missing.length
        ? ["把缺漏整理为一段可按顺序讲述的回答。"]
        : ["尝试用一个具体场景验证边界条件。"],
      followups: question.followups.slice(0, 1).map((item) => item.text),
    },
  };
}

export function initialWorkspace(now = Date.now()) {
  const examples = [
    [
      "hashmap",
      84,
      0.08,
      "HashMap 底层是桶数组，哈希冲突时用链表，达到条件会转成红黑树。超过负载因子阈值后，容量翻倍。",
      ["需要解释扩容时如何用旧容量的掩码位拆分节点。"],
    ],
    [
      "jmm",
      51,
      1.5,
      "volatile 可以让其他线程看到最新的变量值。我不确定 count++ 为什么会丢失更新。",
      ["拆解读取、计算、写回三个步骤。", "给出能保证原子性的替代方案。"],
    ],
    [
      "android-handler",
      63,
      1.8,
      "Handler 可以发送消息，Looper 会不断读取 MessageQueue。子线程可以调用 post 更新界面。",
      [
        "说清消息入队和执行分别在哪个线程。",
        "描述 Handler 如何绑定目标 Looper。",
      ],
    ],
    [
      "gc",
      68,
      1.4,
      "垃圾回收需要做可达性分析。从根对象开始追踪引用，没有被访问到的对象后续可以回收。",
      ["举出两种 GC Roots，并解释循环引用。"],
    ],
    [
      "innodb-index",
      69,
      2.2,
      "B+ 树层数低，适合范围扫描。二级索引的查询有时会回表。",
      ["说明二级索引叶子节点保存主键，以及覆盖索引为何能减少回表。"],
    ],
    ["arraylist", 93, 0.7],
    ["equals", 96, 0.8],
    ["classloading", 79, 0.9],
    ["threadpool", 86, 0.9],
    ["locks", 82, 0.45],
    ["activity", 89, 0.6],
    ["compose-state", 83, 1.05],
    ["lru", 91, 0.65],
    ["binary-search", 90, 0.8],
    ["os-thread", 78, 0.6],
    ["tcp", 92, 0.55],
    ["http2", 82, 1.1],
    ["mvcc", 88, 0.75],
    ["tool-calling", 83, 0.48],
    ["rag-retrieval", 82, 0.66],
    ["strategy", 91, 1.1],
    ["rag-rerank", 80, 0.9],
    ["equals", 92, 3.4, null, [], 2],
    ["equals", 94, 9.4],
    ["arraylist", 93, 4.4, null, [], 2],
    ["tcp", 89, 2.8, null, [], 2],
    ["lru", 86, 5.6, null, [], 2],
    ["binary-search", 91, 4.3, null, [], 2],
    ["strategy", 91, 3.8, null, [], 2],
  ];
  const attempts = examples.map(
    ([pointId, score, age, answer, missing, depth], i) =>
      makeExample({
        id: "example-" + i,
        pointId,
        at: Math.round(now - age * DAY),
        score,
        answer:
          answer ||
          questions.find((item) => item.pointId === pointId).reference,
        missing,
        depth,
      }),
  );
  return {
    revision: 0,
    domains,
    topics,
    points,
    questions,
    attempts,
    sessions: [],
    mastery: {},
    notes: {},
    bookmarks: ["q-hashmap", "q-android-handler"].map((questionId) => ({
      questionId,
      source: "example",
    })),
    views: ["hashmap", "activity", "arraylist"].map((pointId, i) => ({
      pointId,
      at: now - ((i + 1) * DAY) / 8,
      source: "example",
    })),
    preferences: { theme: "light", depth: "standard", reviewSize: 6 },
    examples: true,
  };
}
