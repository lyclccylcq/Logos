// One package can support several lessons. Point to what matters on this run.
export const observations = {
  "os-files":
    "看 one file 和 two files 两行。同一个名字，换工作目录以后各能读到什么？",
  "os-processes":
    "先比较 child 与 parent 的字母，再看 lose_one 与 safe 两个计数。",
  "os-scheduling": "找时间线里的点。两种安排中，A 真正在运行的时间有没有改变？",
  "os-memory": "逐个核对地址。先分清页不在内存、没有写权限和越界。",
  "os-io": "留意 pending 里的半行。哪一条连接先交出一整行？",
  "algorithms-cost": "核对两次 index。目标不存在时，查找在哪一步可以结束？",
  "algorithms-linear": "只看最后的 stack 和 queue，比较同一批输入先取出谁。",
  "algorithms-hashing":
    "跟着同一个键读两次，检查覆盖旧值后不同键的数量是否改变。",
  "algorithms-trees":
    "看 ordered? 和 pop 两处。能取出最小项，能否保证整个数组已有序？",
  "algorithms-sort": "找到 merged 中两个同分项，按原编号核对谁先出现。",
  "algorithms-graph":
    "先看 path 里从 A 到 D 经过谁，再和 depth 的访问顺序比较。",
  "java-dispatch": "先看第二行的两个类型名。只改 ref 的声明类型，再编译比较。",
  "java-access":
    "先看第 9 组的两个结果，核对公开顶层类型和文件名是否一致。其他组可以后读。",
  "java-precision": "先核对平方的位数，再看分成三份后还有多少没分出去。",
  "java-iteration": "留意两次 hasNext 后读到的第一项，再确认移除空串后的列表。",
  "java-ordering":
    "先找 compare as Star，再比较去重结果和排序结果中的编号次序。",
  "java-cleanup":
    "先看 try、finally 后面返回哪个数。按说明打开断言，比较还能否走到 end。",
  "java-serialization":
    "比较读回的标题、预览和最后的身份判断，只用程序自己生成的数据。",
  "java8-lambda": "看第一行的两个长度。找出哪个字符串在创建引用时就已给定。",
  "java8-functions":
    "先看中间的 6 和 7，再看最后一行为什么能避免读取空值的长度。",
  "java-proxy": "对照三行开头，找出直接调用、固定代理与动态代理的区别。",
  "java8-stream":
    "只看最后两行。核对原列表里的感叹号，以及再次使用同一条流的结果。",
  "java8-collectors":
    "先看 letters，再比较下一行的两个数。给三项减法换一种加括号方式，结果还相同吗？",
  "java8-optional": "只看前四行末尾的数字，标出备用函数实际执行的时刻。",
  "jvm-areas": "记下本次运行打印的进程号，另开终端查该进程的启动参数和堆信息。",
  "jvm-loading": "先确认编译产生的两个类文件，再看运行时 Plugin 由谁定义。",
  "jvm-loaders": "重点看后四个真假值，同名的两个类型能否接收对方创建的对象？",
  "jvm-collectors":
    "按 README 对照 Heap 和 Heap big。累计字节相同时，最后一份数组有多大？",
  "jvm-diagnostics":
    "只观察本次 Observe 进程。在它退出前取得堆信息，再对照线程输出。",
  "jvm-evidence":
    "先圈出日志里的回收原因和回收后用量，比较多次读数，不要求暂停时长相同。",
  "concurrency-pool":
    "对照 workers、queued 和第四次提交的结果，数清哪些任务已经开始。",
  "concurrency-memory":
    "先比较 separate 和 whole，再解释 Four 中更新次数与最终总数的区别。",
  "concurrency-coordination":
    "核对 plain、stale、fresh。值又变回 A 后，哪次比较能发现版本已变？",
  "concurrency-locks":
    "先看另一线程能不能读和写，再核对锁的持有次数何时降到零。",
  "concurrency-wait":
    "看 actions 之外的轮次校验。若 W、M 次序错了，总数也会变吗？",
  "concurrency-tools":
    "把 remaining 和 successes 分开读。任务都结束时，有几项真正成功？",
  "concurrency-isolation":
    "对比 null、new2 和最后一项，区分设空、移除与异常后的清理。",
  "concurrency-collections":
    "对比分步写回和按键合并，核对两个任务读到旧值以后各保存了什么。",
  "git-model":
    "选做脚本的第一行模拟下一课的状态。本课只需在练习目录确认第一次提交写入 A。",
  "git-files": "找到 HEAD、index、file 三列。检查编辑 C 之后暂存区的字母。",
  "git-branches": "只看 handoff 一行。哪些分支跟着快进了，哪一个仍留在原处？",
  "git-sync": "比较 fetch 前后的两个字母，分开看远程跟踪位置和自己当前的内容。",
  "git-conflict": "找 UU 和最后一个副本读回的文字，再核对合并有几个父提交。",
  "git-recovery":
    "看 after stash 和 after apply。哪个文件留在原地，哪条临时记录还在？",
  "git-history": "先找 first failing value，再查这个坏结果前一次正常的版本。",
  "git-release": "看 detached 后面的版本内容，再核对归档里装的是哪一次提交。",
  "python-functions":
    "只看最后三个输入 3、0、x。比较零和转换失败会不会走同一条路。",
  "python-tasks":
    "把 batches 两项相加和 serial 比较。先检查结果，再谈是否更快。",
  "python-parallel":
    "按顺序读 skipped、answer 和 cleaned，分开判断最早结束、最早有效和清理。",
  "python-service": "按出现顺序抄下四行，只改返回的名字，再判断哪一行会变。",
  "networks-layers":
    "打开终端打印的网址。在地址中分出主机、端口和请求路径，不必先读服务代码。",
  "networks-address":
    "比较三行的 IP 和 link。把 /24 改成 /23，哪一行的下一跳会变？",
  "networks-transport":
    "先看 receive 后面的四次确认推演，再比较实际收到的 TCP 和 UDP 字节。",
  "networks-http":
    "在网络面板里分别找出主页和缺失路径的请求方法、路径与状态码。",
  "networks-session":
    "看两行 rejected 和一行 accepted。分清不信任签发者和主机名不匹配。",
  "networks-push":
    "先点“开始订阅”，在同一条请求里找 A 和 B，再试一次断线补发。",
  "database-sql":
    "打开 lab.py，找到插入 A 和 B 的两条数据。终端里的第一行先看名字，两项计数留到连接课。",
  "database-join": "对照 join 和 inner。哪一行在只保留两边匹配的记录后消失？",
  "database-transactions":
    "只看 pending 和 after rollback。先写出撤销前后同一条记录的值。",
  "database-isolation":
    "找 A starts 到 A next read 五行，把两个连接分列记录。这里只实测 SQLite。",
  "database-storage":
    "先找 after 中的 COVERING INDEX。这是 SQLite 对照，InnoDB 的回表另按课文验证。",
  "database-index":
    "对照 before 和 after，找出实际用到的索引名，再看命中的编号有没有变。",
  "database-plan":
    "找 SCAN 和 SEARCH。先说它们各走什么路径，再按正文核对 MySQL 的计划。",
  "database-scale":
    "看 write then read 和 wrong route，先区分旧值和路由到错误位置。",
  "database-routing":
    "记录 old shard 3 到 after replay 的变化。迁移前后，哪些编号未被带过去？",
  "spring-start":
    "先核对带编号的七行是否出现。找到第 3 行，再回到入口文件找它的来源。",
  "spring-container": "只改注入的标签实现。第 3 行和其余六行中，哪些会变化？",
  "spring-lifecycle":
    "按顺序找到 created、initialized 和 closed。哪里已经能使用传入的依赖？",
  "spring-wiring": "先看字段引用的两次结果，再和构造器互相等待的情况比较。",
  "spring-boot":
    "在测试报告中核对四种条件，特别看自己提供标签后默认对象是否仍然出现。",
  "spring-transactions":
    "把第 4 至 6 行的记录数写下来。两次抛异常后，哪一次数据库里多出一行？",
  "spring-mapping":
    "找到写入返回的行数，再看另一个会话读到的正文。按 README 只改一次提交动作。",
  "spring-service":
    "先确认测试通过，再追同一编号重复提交的响应。对照两张表中各保存了几次。",
  "redis-model":
    "只看第 1、2 组的长度和剩余时间。第 3 组的类型错误是刻意安排的。",
  "redis-types": "先查 unique viewers，再看同一成员改变分数后还占几个位置。",
  "redis-expiry":
    "对照 rejected 和 evicted。哪些设置会拒绝写入，哪些会腾出空间？",
  "redis-access":
    "只核对线程配置和 PONG。命令能应答，还需要什么信息才能比较速度？",
  "redis-durability":
    "对照每行 restored 后的值，列出重启之前已经保存和仍未保存的内容。",
  "redis-transactions":
    "先看最后的 pending、ack 和确认后待处理数量。事务命令的对照另运行 lab.py。",
  "redis-cache": "只看 source、cache 和 accepted，找出哪一次拦住了迟到的旧值。",
  "redis-failures":
    "比较 batches 各行的 peak 与 loads。错开到期改变了峰值还是总量？",
  "redis-cluster":
    "看 initial 和两行 ack。停掉一个副本以后，主库和另一个副本读到什么？",
  "kafka-messages":
    "只看 first 到 next。找出同一条保存通知再次到达时，哪次没有增加记录。",
  "kafka-log":
    "对照 replay 的位置和 next。这里只模拟一份日志，分配和真实副本在正文另做。",
  "kafka-delivery": "先标记 restart at，再数重复处理后实际留下的行数。",
  "kafka-rabbit":
    "只看 reachable，数还能互相联系的队列成员。路由与重启用 README 中的选做实验。",
  "kafka-backlog":
    "比较三行 consumers。消费者从三名加到六名后，积压为何没继续降？",
  "distributed-services":
    "看 /health 正常返回时的内容。停服务后再刷新，这次还有 HTTP 状态码吗？",
  "distributed-consensus":
    "只看 isolated c 和 after repair，记录隔离的副本在哪一步看到新版本。",
  "distributed-replication":
    "先看 Paxos 的两项选择，再看 term 和 commit index。别把不同规则的票混在一起。",
  "distributed-tracing":
    "看 ten windows 和 expected。平均每组应该留一条时，有几组实际一条都没有？",
  "distributed-metrics":
    "标出第一次 pending 和第一次 firing，检查阈值上的读数如何改变状态。",
  "distributed-search":
    "找 candidates、hits 和 missing，分别对照候选总数、合格结果和漏掉的结果。",
  "distributed-devices":
    "沿每行设备名往后看，分开记录离线、没有权限、不支持和结果未知。",
  "engineering-boundaries":
    "先查 first 输出，再把格式函数换成长格式，对照正文和入库数量。",
  "engineering-patterns":
    "对照 records、writes 和 events。记录尝试的次数变了，实际保存和通知的次数变了吗？",
  "engineering-design":
    "在 lab.py 找出保存、格式化和记录结果的位置，再把它们标到课文的图上。",
  "engineering-containers":
    "在浏览器分别核对 /health、/notes/7 和 /missing。长格式重启后哪一项会变？",
  "engineering-runtime":
    "只看 start、unready 和 wrong label。各有几个还活着，又有几个能接请求？",
  "android-start":
    "看两行 note 后的编号，把第二个编号改成 12，重新编译再运行。",
  "android-kotlin": "先看空值时的长度，再看修改原列表后，哪一份副本也多了 B。",
  "android-project":
    "先确认 BUILD SUCCESSFUL，再按 README 打开页面并输入 A。生成安装包是中间一步。",
  "android-app": "构建后先查清单里的入口，启动应用并在日志中对照页面所属进程。",
  "android-build":
    "在 app/build 里分别找到调试包与单元测试报告，标记各自从哪个任务生成。",
  "android-lifecycle":
    "在练习模拟器打开预览再返回，对比 NotesLab 中两次出现的页面实例标记。",
  "android-state":
    "输入 A 并收藏，开始模拟新旧请求后旋转。分别记录草稿、收藏和最后的请求结果。",
  "android-navigation":
    "输入两端有空格的文字。比较系统返回和预览确认返回后原页面中的内容。",
  "android-fragments":
    "在模拟器运行 PageTest。返回 A 时分别判断 Fragment 实例和视图是不是先前的那一个。",
  "android-components":
    "按 README 跑 TitleTest。改完标题收到通知，先比较保存的旧值和再查一次得到的新值。",
  "android-work":
    "用 UploadTest 对照允许执行前后的状态。丢失回执时，分别数一数发送次数与受理笔数。",
  "android-animation":
    "观察 OffsetTest 的三次命中位置，再把一半时间下的位移分别算成 40 和 20。",
  "android-queue":
    "命令只生成安装包。按 README 做设备测试，先查 QueueTest 里回调和两条消息的顺序。",
  "android-coroutines":
    "在模拟器点“模拟新旧请求”，记录先完成和最后完成的请求，再查界面采用了谁。",
  "android-binder":
    "构建后按 README 跑 BinderTest。先比进程号，再看改返回数组后原数组是否一起变。",
  "android-view":
    "按 README 运行 MeasureTest，比较父容器给出的限制和子项实际量出的宽度。",
  "android-input":
    "先看 InputTest 中最后一次输入到结果的间隔。触摸拦截另按 README 跑设备上的 GestureTest。",
  "android-recycling":
    "先读 ChangesTest 的条目复用测试，找出旧图片和旧编号如何被替换。这里用的是简化对象。",
  "android-compose":
    "在模拟器点一次收藏，转屏后再看。对照 Editor.kt 中状态是在哪儿保存的。",
  "android-network":
    "看连续两次读取 7 时，两种拦截器各增加几次。这个控制台程序只连本机。",
  "android-data":
    "先读 PagesTest 里旧翻页晚到的用例。旧表升级另按 README 在专用模拟器验证。",
  "android-architecture":
    "看 FeedTest。让收藏集合晚一点到，区分还没收到值和收到了空集合。",
  "android-modules":
    "先找到输出中的编号 7，再按 README 隐藏依赖，核对哪个模块编译失败。",
  "android-tests":
    "先让测试全部通过，再按正文改接收结果的判断。核对失败用例并恢复。",
  "android-memory":
    "构建后按 README 在专用模拟器运行 BitmapTest，比对文件、原始尺寸与采样后尺寸。",
  "android-interview":
    "选一次旧结果晚到的故障，保存复现步骤、实际显示和对应测试的名称。",
  "llm-math":
    "找 product 里第一个数。手算输入的第一行与权重的第一列，再对照 length。",
  "llm-probability": "只看 probabilities，把两个数相加，再比较它们的比例。",
  "llm-neurons":
    "看 relu，先把输入和权重逐项相乘再相加，最后检查负值会怎样处理。",
  "llm-text": "比较前三行的 ids 和 text。编号数量改变后，能否还原同一串字？",
  "llm-tokens":
    "对照 rules 里第一条和第二条合并，记录低层片段怎样成为新的编号。",
  "llm-prompts":
    "分开比较 valid 和 correct。改完规则后还有哪一行虽然格式对却答错？",
  "llm-position":
    "只看 relative。让两端位置一起移动后，重新算出的点积有变化吗？",
  "llm-normalization":
    "先看 centered 和 rms，再看输入各项相同的 constant 一行。",
  "llm-blocks": "对照 pre 和 post 的两项输出，再核对两种前馈层各用了多少权重。",
  "llm-gradient":
    "先手算两个目标的负对数平均值，再比较第二行的 PPL 和最后的 no targets。",
  "llm-training": "对照第 0、1、10 步的 train 和 unseen。哪一项始终没有变化？",
  "llm-schedule":
    "看 rates 中最大的值出现在哪一步，再用 clipped 的两项核对方向与长度。",
  "llm-tuning":
    "在同一行比较 separate 和 together，再数不同秩下需要更新的参数。",
  "llm-dataset":
    "先看 raw 到 usable 少了哪些记录，再对照 pairs 里第一个真正的目标。",
  "llm-alignment":
    "先看最后一行 groups。三次得分完全相同时，程序为何跳过相对比较？前两行留到后面。",
  "llm-policy": "只看 ppo，分别代入正优势和负优势，核对哪边留下未经裁剪的值。",
  "llm-preference":
    "对照 dpo 和 groups。一对回答的差异和同组内相对得分分别来自哪里？",
  "llm-rewards":
    "先数 generated 和 kept，再比较同一份结果按组与按整批计算的差别。",
  "inference-generation":
    "只看前三行。在原始分数不变时，调低温度后第二个候选的概率怎么变？",
  "inference-beam":
    "比较宽度为 1 和 2 时最终保留的组合。起步最好的分支能一直领先吗？",
  "inference-runtime":
    "只看 A slots。标出第一个换块的位置，检查旧位置是否需要跟着搬动。",
  "inference-paging":
    "对照 pages 和 empty，分清分给请求的块数与最后没用上的槽位。",
  "inference-acceleration":
    "只取三条 tile 结果对比。改变块的大小，数值是否仍一致？",
  "inference-quantization":
    "对照四行 quantize，分开记录 0.62 和 3 各自在哪种步长下误差更大。",
  "inference-serving": "只对比三行 all，分开看格式合格数、做对数和付出的代价。",
  "rag-pipeline":
    "从 visible 开始，沿着一个问题找到时间、版本与页码，再试证据不足的情况。",
  "rag-sources":
    "看最终引用中的公告、版本和页码。想回到原文核实时间，还需要哪项条件？",
  "rag-retrieval":
    "比较两种问法的三张候选表，找出哪一次关键词没有命中，合并后仍能找到证据。",
  "rag-ranking":
    "只看开头两行的 next。把相关性权重调高后，副本和新证据谁先入选？",
  "rag-indexes":
    "先用编号和版本找回两份原文，再对比只看一个词和同时看两个词的排名。",
  "rag-evaluation":
    "对照 at 5 与 at 2。取回更多证据后，三个指标里哪个没有变化？",
  "rag-updates":
    "顺着 old、new、limited 和 removed 读，分别记录换版、撤权和删除后的依据。",
  "agents-loop": "只看周日和周六两行，检查哪一轮需要 read，哪一轮应该提前停。",
  "agents-planning":
    "对比 old 和 new 里的 use-old，再数 checked 中有几份通过了完整核对。",
  "agents-tools":
    "先看 arrived 的顺序，再按 q1 到 q5 逐条归位，最后查哪批回执必须停止处理。",
  "agents-routing": "先看前三行有几个 ask。提高阈值后，哪些请求改为先澄清？",
  "agents-protocol":
    "先看 loop.py 中的 search 和 read 顺序。核对真实初始化和协议消息要选做 mcp_lab.py。",
  "agents-skills": "对照 limit 3 和 limit 4。装入多少份定义后才包含目标工具？",
  "agents-memory":
    "看 one turn 和 next，再看 deleted 之后，迟到的旧写入能不能恢复偏好。",
  "agents-sessions":
    "先在输出中找到 duplicate 和 gap，分清重复收到一条与中间漏掉一条。",
  "agents-context":
    "从 available 开始，逐次核对 free。到哪一次才真的可以放下？",
  "agents-teams":
    "比较 rollback 和 retry，再看接手后 automatic writes 的两项写入结果。",
  "agents-coordination":
    "从 accepted 开始，看迟到、旧版本和重复结果分别会不会改写已知时间。",
  "agents-framework":
    "看两种历史格式为什么都显示 18:05。再分开查看 denied 和 unknown，各是哪一步拒绝了输入。",
  "agents-graph":
    "先看 timeout、replay 与 late retry。实际暂停、落盘和重开进程另做图实验。",
  "agents-reliability":
    "对照第 3、8 和 13 秒的状态，找出哪次探测仍然失败、何时才能恢复。",
  "safety-permissions":
    "比较 outdated copy 和 after review。权限变化以后，哪一项必须消失？",
  "safety-queries":
    "比较前两次成功查询和后面的拒绝、格式错误与资料不足，解释它们各自的条件。",
  "safety-evidence": "对照同一编号的读数，再查单位和出处。哪项只能交给人复核？",
  "safety-evaluation":
    "先取 old 和 new 各自的第一行 success，再对照同一行的 violations。",
  "safety-metrics":
    "比较 initial、repeated 和 fixed。重复查同一份材料能不能补足另一项遗漏？",
  "frontier-models":
    "先按四行 routed 数分派次数，再对照 loads 中最忙的专家与平均值。",
  "frontier-versions":
    "只看 all 和 active。这个小例子帮助区分计数口径，产品数字还要回到对应报告。",
  "frontier-budget":
    "先看 covered 和 selected 差了几题，再核对两种方案的每次成功成本。",
  "frontier-context": "对比两行 groups。合计没变时，负担较重的一组变化了多少？",
  "frontier-multimodal":
    "对照 raw 和 features，再看 joined 和 cropped，标出裁剪丢掉的两块。",
  "frontier-integration":
    "先看重复 r1 后的状态与 receipts，再按正文选做带 Java 客户端的回环实验。",
  "frontier-transfer":
    "先看两条 change，再核对 reuse 和 expand 的四种组合各能做对几题。",
  "coding-complexity":
    "看第一个例子返回哪一个重复值的位置，再查空数组和找不到时的返回值。",
  "coding-containers":
    "先跟踪 read A 后谁被移走。确认看懂这一项，再分开做 top、merge 和 window。",
  "coding-traversal":
    "先画 layers，再核对 islands。最后单独检查公共子序列长度和两种排序的输出。",
  "coding-ranking": "先找两个同分项的原下标，再看零向量和负分分别怎样处理。",
  "coding-tokenizer":
    "按 learn 中的顺序逐条合并。再看 rank 和 overlap，为什么不能随便挑相邻两项？",
  "coding-shapes":
    "把每行拆成可见位置、权重和输出三组，先找整行都被屏蔽时的结果。",
  "coding-heads":
    "手算每个头的两步结果，用 heads 后的两行数字核对拼回后的次序。",
  "coding-positions":
    "从第一对坐标开始，只算一步旋转，再核对走完四步时回到了哪里。",
  "coding-cache":
    "观察第一行最后一格是否可见，对照已有缓存长度推算两个新位置的输出。",
  "coding-beam":
    "比较宽度 1 和 2 的最终得分。已经结束的候选还会不会被继续扩写？",
  "coding-lora": "用输入向量分别走原层和低秩旁路，把两个结果相加再对照 lora。",
  "coding-flops":
    "用第一行作基准，后面三行各只改一个条件，找出哪一项运算量跟着变化。",
  "systems-design":
    "先看 first token 与 mean，再对照第 5、6 秒，找第一次需要拒绝的时刻。",
  "systems-parallel":
    "对照前两行 gradient 的符号，核算两边样本数量不同时应该怎样取平均。",
  "systems-compute":
    "看 ring 后三份结果是否一致，再查 equal update 和 sectors 各在比较什么。",
};
