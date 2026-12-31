// Section ID, lesson/heading pairs, independent prompt, self-check, further reading.
export default [
  [
    "read-j-basics-0804",
    [
      ["concurrency-execution", "把任务交给谁"],
      ["concurrency-threads", "读懂六个状态"],
    ],
    "把任务停在持锁的中间状态会伤害谁？如何把创建、同步和停止分开处理？",
    "区分 Runnable、Thread 与提交 Callable，实例方法可用 synchronized。旧强制停止或挂起可能破坏状态或挡住其他线程，JDK 21 应用协作中断。",
    ["read-foundation-concurrency-coordination"],
  ],
  [
    "read-j-basics-0920",
    [
      ["concurrency-threads", "追踪两次打印"],
      ["concurrency-execution", "创建和等待线程"],
    ],
    "同一任务先在主线程调用 run()，再交给新建的 Thread 调用 start()。两次的执行者相同吗？仅凭线程同名能下判断吗？",
    "直接调用在主线程执行。start 安排新线程，两条线程可能同名。用对象身份区分，join 等待结束，同一 Thread 不能再次 start。",
  ],
  [
    "read-j-basics-0936",
    [
      ["concurrency-threads", "读懂六个状态"],
      ["concurrency-wait", "等待和通知"],
    ],
    "等待进入监视器、进入后等通知、带时限等待，分别有哪些状态？",
    "串起 NEW、RUNNABLE、BLOCKED、WAITING、TIMED_WAITING、TERMINATED。说明接到通知后还可能竞争锁，结束不能再次启动。",
  ],
  [
    "read-j-basics-0906",
    [
      ["concurrency-execution", "把任务交给谁"],
      ["concurrency-coordination", "给临界区加锁"],
    ],
    "线程池换成直接启动线程后，共享计数就安全了吗？",
    "任务提交方式与共享保护分开。说明 Thread、Runnable、Callable 的关系，再用监视器、显式锁或原子更新覆盖共享操作。",
  ],
  [
    "read-j-basics-0900",
    [
      ["concurrency-execution", "是谁需要等到结果出来"],
      ["concurrency-pool", "把结果交给下一步"],
    ],
    "先提交任务，下一行立刻等它返回。为什么页面仍可能一直等待？",
    "区分结果何时交给调用者与共享互斥。应用只有在结果就绪前还能推进其他工作，或用回调衔接，才可能避免原地等候。",
  ],
  [
    "read-hb-java-2818da5181d4e1",
    [
      ["concurrency-execution", "是谁需要等到结果出来"],
      ["concurrency-pool", "画出四次提交"],
    ],
    "线程和数据库连接都可复用，为什么只加池容量有时让排队更严重？",
    "说明减少反复创建的收益与占用、回收、容量上限。上下游资源不匹配会排队，嵌套申请可能相互等待，还要规定满载策略。",
  ],
  [
    "read-hb-java-09b56d76023ccd",
    [["concurrency-pool", "让前三个任务先不要结束"]],
    "ThreadPoolExecutor 核心一、最大二、有界队列一，拒绝策略为 AbortPolicy。依次提交四个独立的阻塞任务，提交期间无人完成。谁可能越过排队者，第四个会怎样？",
    "第一项启动，第二项入队，第三项扩工作者，可能在第二项之前开始。第四项提交会抛出 RejectedExecutionException。换队列或拒绝策略需重新推断。",
  ],
  [
    "read-hb-java-69c5634406657a",
    [["concurrency-pool", "把工厂名称换成实际约束"]],
    "任务长期阻塞时，固定池和缓存池更可能分别积压什么？",
    "固定池常积压任务，缓存池可能增加大量线程。能比较单线程、定时、工作窃取等入口，并说明容量与顺序条件。",
  ],
  [
    "read-hb-java-c9d2a9032bdedb",
    [
      ["concurrency-pool", "把结果交给下一步"],
      ["concurrency-execution", "是谁需要等到结果出来"],
    ],
    "两项独立计算和一项依赖上个结果的计算，怎样组织，失败交给谁？",
    "说明供给、thenApply 转换、thenCombine 合并、thenCompose 衔接下一异步结果与异常路径。join 仍可能让调用线程等待。",
  ],
  [
    "read-j-basics-0924",
    [
      ["concurrency-locks", "先认出同一把锁"],
      ["concurrency-coordination", "给临界区加锁"],
    ],
    "甲持有对象的实例监视器。乙分别调用同一对象的普通方法、同步实例方法与同一类的静态同步方法。没有其他锁和竞争时，哪一次要等？",
    "同一监视器的同步段才互斥。普通方法可进入但内部仍可能再锁，静态同步通常锁声明类的 Class，另一实例也有不同监视器。",
  ],
  [
    "read-j-basics-0944",
    [
      ["concurrency-coordination", "给临界区加锁"],
      ["concurrency-locks", "先认出同一把锁"],
    ],
    "一段操作想限时取锁并在失败后做其他工作，该选哪种方式？",
    "两者都能互斥。synchronized 离开同步段自动释放，Lock 可尝试、限时或中断获取。只在成功后进入对应的 finally 解锁。",
  ],
  [
    "read-j-basics-0842",
    [
      ["concurrency-wait", "等待和通知"],
      ["concurrency-threads", "读懂六个状态"],
    ],
    "线程持有两把锁，在其中一把上等待通知，另一把也会交出去吗？",
    "wait 要求持有对应监视器，只释放该监视器，返回前还需重获并检查条件。sleep 只暂停当前线程，不代替通知协议。",
  ],
  [
    "read-hb-java-7467b0b3be5dd8",
    [
      ["concurrency-locks", "同一把锁还能从哪些角度看"],
      ["concurrency-coordination", "比较并交换"],
    ],
    "“公平”和“可重入”能否同时成立？读多写少与单键计数如何选？",
    "按不同维度比较公平性、重入、共享互斥、乐观检测和悲观保护。读写锁与单值 CAS 的适用范围不同，指出重试或管理成本。",
    ["read-j-locks-0014", "read-j-locks-0049"],
  ],
  [
    "read-hb-java-4c7ed77bafe98a",
    [["concurrency-locks", "先认出同一把锁"]],
    "同一个类的两个实例分别锁 this，能保护共用的静态总数吗？",
    "两个实例监视器不同。共享字段需要所有访问方用同一保护对象，如同一 Class 监视器，说明静态同步和实例同步各锁什么。",
  ],
  [
    "read-hb-java-590f525396a070",
    [["concurrency-locks", "同一把锁还能从哪些角度看"]],
    "开了公平模式就能保证每次先排队的人一定先执行业务吗？",
    "默认非公平。公平模式倾向较早的等待者，可能牺牲吞吐。区分无时限 tryLock 的例外与操作系统调度，不能承诺绝对顺序。",
    ["read-j-locks-0106"],
  ],
  [
    "read-hb-java-e70583cb5188ea",
    [
      ["concurrency-locks", "从两条记录找出等待环"],
      ["jvm-evidence", "核对等待与占用处理器"],
    ],
    "两个线程都在等，怎样从快照判断是慢操作还是互相等到无法前进？",
    "在同一进程和时段比对锁身份、持有者与等待者，连出闭环，复核超时和进展。调整锁顺序或减少嵌套，再复现验证。",
  ],
  [
    "read-j-basics-1008",
    [
      ["concurrency-memory", "同时核对写入次数和最终结果"],
      ["concurrency-coordination", "比较并交换"],
    ],
    "共享总数初始为 0，四条线程各做一千次，步长分别是 +1、+1、−1、−1。总数为零能证明做完了吗？最后一条改为 +1 又怎样？",
    "能写出共同保护或原子加减、启动及等待全部结果的程序。核对 4000 次更新与合计零，改变一个步长后应为 2000。",
  ],
  [
    "read-j-basics-1088",
    [
      ["concurrency-wait", "检查五十轮交替的每一个位置"],
      ["concurrency-locks", "先认出同一把锁"],
    ],
    "要重复五十轮，每轮工作线程写十个 W，主线程再写一百个 M。即使主线程先拿到锁，如何保证顺序并核对结果？",
    "共享轮次在同一监视器下用 while 检查，每批完成切换并通知。等待双方结束，逐位验证五十轮各十个 W 接一百个 M，不能只看总数。",
  ],
  [
    "read-hb-java-1e26c33a100eb7",
    [
      ["concurrency-isolation", "两次任务用同一条线程"],
      ["concurrency-tools", "线程局部值"],
    ],
    "线程池先处理 A 再处理 B，哪些请求数据最容易被误用？",
    "解释按线程隔离的上下文适用范围和线程复用。正常、异常都在同一工作线程清除，不能把字段当作自动按请求隔离。",
  ],
  [
    "read-hb-java-d15fee8ed1e3e2",
    [
      ["concurrency-isolation", "画一条保留路径"],
      ["concurrency-threads", "追踪两次打印"],
    ],
    "两个线程使用同一个 ThreadLocal，各自写不同内容，谁保存映射，谁作键？",
    "以常规 OpenJDK 实现说明每条线程按需持有内部映射，ThreadLocal 用作键，对应值归各自的条目。共享键不等于共享一份值。",
    ["read-j-threadlocal-0159", "read-j-threadlocal-0208"],
  ],
  [
    "read-hb-java-5968f6409e8563",
    [
      ["concurrency-isolation", "画一条保留路径"],
      ["jvm-gc", "四种引用能保留什么"],
    ],
    "让 ThreadLocal 变量本身失去强引用，池里的大对象能立刻释放吗？",
    "弱键避免条目一直强留键，值却可能仍由长寿线程的映射持有。不能指望立即清理，使用结束应在工作线程 finally 中 remove。",
    ["read-j-threadlocal-0159", "read-j-threadlocal-0208"],
  ],
];
