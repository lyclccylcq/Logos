// Section ID, lesson/heading pairs, independent prompt, self-check, further reading.
export default [
  [
    "read-hb-llm-bcc80cd460e376",
    [
      ["python-functions", "一份有名字的参数表"],
      ["python-service", "在进程内真的请求四次"],
    ],
    'TypedDict 要求 count 是整数。现在传入字符串 "2"。开启类型检查的编辑器、只带注解的普通函数和要求严格整数的 FastAPI 接口，各自会怎样？',
    "TypedDict 给静态检查线索，类型提示本身不拦入参。入口先检查类型与范围，严格整数模型应以 422 拒绝该值。",
    ["read-foundation-python-profile"],
  ],
  [
    "read-hb-llm-7cda26c23d7806",
    [
      ["python-service", "在进程内真的请求四次"],
      ["python-parallel", "不让一个超时吃掉所有结果"],
    ],
    "输入为空、调用超时和返回结构缺字段都给空串，调用方会失去什么？",
    "先区分输入错误、预期超时与响应结构错误。校验边界，给失败带上字段或任务标识，说明哪些可重试或保留部分成功。",
  ],
  [
    "read-hb-interview-26b46d8d78f9df",
    [
      ["python-objects", "需要固定位置还是继续追加"],
      ["python-iteration", "画出共享的内层"],
    ],
    "坐标用两个整数，历史操作要追加。改成含列表的元组能放心当字典键吗？",
    "坐标可用元组，历史用列表。元组不能替换格子，内部列表仍可变且不可哈希，这种元组不能当字典键。",
  ],
  [
    "read-hb-interview-010dea3a2e6c42",
    [
      ["python-objects", "从引用关系推断结果"],
      ["python-iteration", "画出共享的内层"],
    ],
    "原表 rows = [[1]]。先做直接赋值、外层浅复制和 deepcopy，再给 rows 末尾加 [2]，给第一行加 3。三份结果各是什么？",
    "直接赋值共享整个对象，得到 [[1,3],[2]]。浅复制只共享内行，得到 [[1,3]]。这个例子的深复制连内行都分开，仍为 [[1]]。",
  ],
  [
    "read-hb-interview-3bd0dd44dc7411",
    [["python-resources", "先让操作失败"]],
    "在 with open(...) as f 中把坏文本转整数，外层 try 捕获 ValueError。进入 except 时文件是否还开着？先说调用顺序。",
    "进入上下文后转换失败，先调用退出逻辑再到外层捕获。本例文件已关闭。退出方法如何处理异常要看管理器的实现。",
    ["read-foundation-python-profile"],
  ],
  [
    "read-hb-interview-04e46a56721920",
    [
      ["python-resources", "把函数当作参数"],
      ["python-profile", "声明和包装函数"],
    ],
    "要给三个函数加计时，怎样让调用点保持原状？调用抛异常时呢？",
    "装饰时接收原函数，返回包装函数并重新绑定。包装时转交参数与返回值，结束计时放进 finally，别吞原异常。",
  ],
  [
    "read-hb-interview-57ce18f8b51553",
    [["python-iteration", "谁保存读到了哪里"]],
    "同一列表生成两个游标，先读完第一个，再读第二个。换成同一个生成器会怎样？",
    "列表可产生独立迭代器，第二个从头开始。生成器对象本身是迭代器，保存暂停点，耗尽后再取会遇到 StopIteration。",
  ],
  [
    "read-hb-interview-52a46e55c1b74b",
    [
      ["python-parallel", "基本原理"],
      ["python-tasks", "选择执行方式"],
    ],
    "常规启用 GIL 的 CPython 里，四个线程分别做纯 Python 求和，再换成各等一个网络响应，哪组更可能缩短总耗时？",
    "说明常规 CPython 同一解释器执行字节码的限制、阻塞等待与释放锁的扩展。自由线程构建或多进程要另测。",
  ],
  [
    "read-hb-interview-e8924696240884",
    [
      ["python-tasks", "创建和等待协程"],
      ["python-parallel", "给等待设置截止时间"],
    ],
    "在同一 asyncio 事件循环中，一个协程直接执行很久的同步计算。另外两个已就绪的协程还能准时恢复吗？",
    "同一事件循环可能一直等它让出执行机会。协程由等待点协作切换，线程另受系统调度。按负载选择移出线程或进程。",
  ],
  [
    "read-hb-interview-e025f71e0ed3ab",
    [
      ["python-parallel", "子进程与父进程的边界"],
      ["python-tasks", "创建和等待协程"],
    ],
    "要取得另一个程序的输出，能否把它的名字交给 await 就结束？",
    "subprocess 可启动独立进程并收集输出、退出状态和超时。协程可以在进程中暂停恢复，await 接受可等待对象。",
  ],
  [
    "read-hb-interview-14767fbd16a7f0",
    [
      ["python-tasks", "两批文件到底用了多少人"],
      ["python-parallel", "用脚本启动子进程"],
    ],
    "每个进程有一个三线程的读文件池，两个进程都要读完再计算。最多有多少条读线程并行等待？还要预留哪些资源？",
    "文件等待可用有限线程重叠，计算分给进程。最多同时用六条读文件的工作线程，另算主线程和进程开销，控制队列、内存与传输，再测吞吐。",
  ],
  [
    "read-hb-interview-c0563117f0a542",
    [
      ["python-parallel", "不让一个超时吃掉所有结果"],
      ["python-tasks", "创建和等待协程"],
    ],
    "慢任务排在第一个，怎样先展示后一个成功结果，最终仍按输入位置汇总？",
    "给任务打标并设单独超时，as_completed 先取就绪结果，gather 按输入位置汇总。说明异常传播和保留部分成功的选择。",
  ],
  [
    "read-hb-interview-29774220f6c574",
    [["python-profile", "读取性能报告"]],
    "函数自己的时间很少，但它所在那行的累计时间很高。下一步看什么？",
    "在相同输入上用 cProfile 看累计时间、子调用的自身时间和调用次数，分清单次慢与重复多。改一项后复测结果和用时。",
  ],
  [
    "read-hb-interview-87b72231fef1d8",
    [["python-service", "在进程内真的请求四次"]],
    "用 FastAPI 写接口。全站记录耗时，只有一个路由需要用户对象。两种逻辑分别放哪里，测试怎样换成虚构用户？",
    "公共计时放中间件并说明起止点。路由用 Depends 获取用户，测试时覆盖该依赖。检查名字改变而正文与响应头仍符合预期。",
  ],
];
