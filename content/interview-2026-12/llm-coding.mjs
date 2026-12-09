import { card } from "./card.mjs";

export const codingCards = [
  card({
    id: "ig-causal-attention-code", topic: "ig-ai-coding", title: "实现因果 Attention 与缓存位置对齐",
    summary: "用一个可检查的小实现验证掩码、数值稳定和缓存一致性。",
    body: "下面是非空二维列表上的单头教学实现，输入已完成 Q/K/V 投影，不含 batch、dropout、RoPE 与 GPU 优化。past 表示缓存中的历史 token 数，当前第 i 个查询只可看见 past+i+1 个键位置。",
    why: ["位置对齐：完整前向与分步缓存前向应在相同模型状态下给出相容结果。", "稳定归一化：指数前减去可见分数最大值，避免可避免的指数溢出。", "测试不变量：修改未来 K/V 不应影响更早查询的输出，分步计算应与对应完整计算一致。"],
    example: "先对三个 token 做完整因果注意力，再用前两个 K/V 作为历史计算第三个查询，应得到相同的第三个输出。",
    pitfalls: ["原仓库的 KV 示例没有完整处理因果 mask，不能直接当成完整 decoder 实现。", "真实系统还需要正确的投影、位置机制、缓存隔离、padding 和生命周期管理。"],
    q: "实现单头因果 Attention，并说明增量查询与完整前向应满足哪些不变量。",
    follow: ["如何用测试发现缓存 mask 的偏移错误？", "比较完整因果前向与使用不同 past length 的分段前向，再改变未来值检查早期输出不变；仅检查形状或执行不报错不足以证明正确。"],
    refs: ["a-coding#L3-L39", "a-coding#L244-L286"], level: "advanced", language: "python",
    code: `import math

def causal_attention(q, k, v, past=0):
    if not isinstance(past, int) or past < 0 or not q or len(k) != len(v) or len(k) != past + len(q):
        raise ValueError("non-empty query and aligned cache required")
    d = len(q[0])
    if d == 0 or any(len(row) != d for row in q + k):
        raise ValueError("unaligned query/key dimensions")
    if not v[0] or any(len(row) != len(v[0]) for row in v):
        raise ValueError("unaligned value dimensions")
    output = []
    for i, query in enumerate(q):
        end = past + i + 1
        scores = [sum(a*b for a, b in zip(query, key)) / math.sqrt(d)
                  for key in k[:end]]
        peak = max(scores)
        weights = [math.exp(score - peak) for score in scores]
        total = sum(weights)
        output.append([sum(w * row[j] for w, row in zip(weights, v[:end])) / total
                       for j in range(len(v[0]))])
    return output`,
  }),
  card({
    id: "ig-bpe-code", topic: "ig-ai-coding", title: "实现按学习顺序合并的 BPE 编码",
    summary: "把已经学到的合并规则应用到基础符号，而不是重新统计输入。",
    body: "教学实现可以接收已预处理的基础符号和有序合并规则，依学习顺序合并相邻、非重叠的符号对。完整分词器还需要归一化、预分词、未知字符和特殊符号等一致约定。",
    why: ["输入契约：symbols 已是训练使用的基础符号表示，不能把字符级示例直接当作字节级 tokenizer。", "规则顺序：较早学习的可用合并先执行，改变规则排名可能改变编码结果。", "边界管理：词或预分词边界、空格与特殊 token 都要在训练和编码中保持一致。"],
    example: "对 a,b,c，先学到 (a,b) 再学到 (b,c) 可得到 ab,c；顺序相反可能得到 a,bc。",
    pitfalls: ["词表存在某个长字符串，不证明当前输入就应直接最长匹配成它。", "重新训练时需重置状态，并保证训练与编码采用相同的边界规则。"],
    q: "实现应用已学习 BPE 合并规则的编码函数，并用冲突合并说明顺序为何重要。",
    follow: ["代码对单词有效，对含空格整句却与参考 tokenizer 不同，先检查什么？", "检查预分词、空格和边界符、字节与字符表示、归一化与特殊 token 的处理；合并循环正确不代表整套 tokenizer 完全一致。"],
    refs: ["a-coding#L127-L190", "v-bpe"], language: "python",
    code: `def apply_bpe(symbols, merges):
    tokens = list(symbols)
    for left, right in merges:
        merged = []
        i = 0
        while i < len(tokens):
            if i + 1 < len(tokens) and (tokens[i], tokens[i+1]) == (left, right):
                merged.append(left + right)
                i += 2
            else:
                merged.append(tokens[i])
                i += 1
        tokens = merged
    return tokens`,
  }),
  card({
    id: "ig-beam-code", topic: "ig-ai-coding", title: "Beam Search 的 EOS、评分与状态隔离",
    summary: "维护候选序列时同时维护终止状态和各自的模型状态。",
    body: "Beam Search 扩展未完成候选，将新候选与已完成候选一起按定义好的得分截断。下面实现仅演示有限宽搜索，next_logprobs 返回给定前缀下各 token 的 log 概率，不包含模型缓存和批处理优化。",
    why: ["概率累计：在 log 空间累加避免连续相乘下溢，明确长度惩罚是否包含特殊符号。", "终止管理：已经生成 EOS 的候选不应继续扩展，达到步数上限时应说明可能未终止。", "状态隔离：接入 KV Cache 时要随 beam 的选择重排或复制状态，不能让分叉共享可变状态。"],
    example: "两个 beam 共享前缀后生成不同 token，其后续缓存不同；复用同一个可变缓存会让概率计算串线。",
    pitfalls: ["有限 beam 不保证全局最优，也不天然适合所有开放式对话。", "长度归一化策略属于搜索定义，评测时应保持一致。"],
    q: "实现包含 EOS 和 log 概率累计的 Beam Search，并解释接入 KV Cache 时的状态问题。",
    follow: ["为什么一个已完成的候选可能仍要留在 beam 中比较？", "它可能拥有比继续扩展的其他候选更好的最终得分；应保留其完成状态参与合理比较，而不是再次调用模型为它生成 token。"],
    refs: ["a-decoding#L14-L23", "a-coding#L195-L242"], language: "python",
    code: `def beam_search(next_logprobs, bos, eos, width, max_steps, alpha=0.0):
    if width < 1 or max_steps < 0:
        raise ValueError("invalid search limits")
    beams = [([bos], 0.0, False)]
    def rank(item):
        tokens, score, _ = item
        return score / max(1, len(tokens) - 1) ** alpha
    for _ in range(max_steps):
        candidates = []
        for tokens, score, done in beams:
            if done:
                candidates.append((tokens, score, True))
            else:
                for token, logp in next_logprobs(tokens).items():
                    candidates.append((tokens + [token], score + logp, token == eos))
        if not candidates:
            break
        beams = sorted(candidates, key=rank, reverse=True)[:width]
        if all(done for _, _, done in beams):
            break
    return max(beams, key=rank)[0][1:]`,
  }),
  card({
    id: "lru", topic: "data-structures", title: "LRU 缓存设计",
    summary: "用哈希索引和双向链表维护最近使用顺序。",
    body: "LRU 把访问或更新视为使用事件。哈希表定位节点，双向链表把最近使用者移到一端，超过容量时从另一端淘汰。平均常数时间依赖哈希操作和已持有节点的常数时间摘链。",
    why: ["状态一致：插入、更新、访问、淘汰都要同步维护表与链表。", "边界条件：容量零、重复更新、唯一节点以及头尾哨兵需正确处理。", "工程边界：并发、过期、内存大小和访问模式会改变实际缓存策略需求。"],
    example: "容量为二，依次写 A、B，读 A，再写 C，应淘汰 B，而不是按最早写入淘汰 A。",
    pitfalls: ["普通 FIFO 与 LRU 不同。", "访问需要移动顺序，因此只保护写操作不足以保证并发安全。"],
    q: "LRU 的 get 为什么也可能修改状态？怎样保证哈希索引和链表在更新与淘汰后保持一致？",
    follow: ["如果容量按字节而非条数控制，设计要加什么？", "记录条目成本与总成本，更新时处理大小差异，可能连续淘汰多个条目，并定义单条超限和元数据开销的处理。"],
    refs: ["a-coding#L374-L387", "a-questions#L28-L41"],
  }),
  card({
    id: "ig-top-k", topic: "ig-algo-problems", title: "Top-K：堆、排序与快速选择",
    summary: "按 K、输入规模和是否流式决定算法。",
    body: "求最大的 K 个元素时，可以维护大小 K 的小顶堆，让堆顶代表当前入选集合中最小值。排序适合需要完整次序的场景；快速选择可定位分界，但平均和最坏复杂度要区分。",
    why: ["堆不变量：新元素只在优于堆顶时替换，始终只保留当前最大 K 个。", "复杂度：堆法约 O(n log K) 时间、O(K) 空间，最终有序输出可能还要排序这 K 个元素。", "接口边界：定义 K=0、K>n、重复值、稳定次序和流式输入的行为。"],
    example: "数据持续到来且 K 很小时，维护有限堆通常比每次重新排序所有历史数据更合适。",
    pitfalls: ["找最大 K 个常用的是小顶堆，不是把每个元素塞入同样大小的大顶堆。", "快速选择的平均线性不能直接当作无条件最坏线性。"],
    q: "流式数据中如何维护最大的 K 个数？与全排序和快速选择怎样比较？",
    follow: ["要求结果有序且 K 接近 n，堆法一定更好吗？", "不一定。堆维护与最终排序的总成本可能接近完整排序，应依据 K/n、输入方式、常数和输出要求选择。"],
    refs: ["a-coding#L374-L387", "a-questions#L58-L71"], level: "basic",
  }),
  card({
    id: "ig-merge-k-lists", topic: "ig-algo-problems", title: "合并 K 个有序链表",
    summary: "用堆或分治利用各输入已经有序的条件。",
    body: "小顶堆保存每条非空链表当前头节点，每次取最小节点并放入其后继。也可两两分治合并。总节点数为 N 时，两种思路通常达到 O(N log K) 时间，具体空间与是否复用节点有关。",
    why: ["候选集合：任何链表当前最小未消费节点一定在其头部，堆只需维护至多 K 个候选。", "比较规则：值相同时要有合法的并列处理，避免让运行时比较不可排序的节点对象。", "结构维护：明确是否修改原链表，并正确处理空链表、尾指针和意外共享节点。"],
    example: "Python 中把 (value, tie_id, node) 放入堆，可避免相同 value 时继续比较 node 对象。",
    pitfalls: ["反复把所有链表头线性扫描一次，会变成约 O(NK)。", "复用节点时，应明确输入无环且不共享节点的前提。"],
    q: "怎样以 O(N log K) 合并 K 条有序链表？堆里应该放哪些信息？",
    follow: ["只有一条链表有大量节点，其余都为空，算法应怎样处理？", "过滤空输入，只维护实际非空候选；也可直接处理 K=0 或 K=1 的边界。复杂度应按有效 K 解释，而不是强行增加不必要工作。"],
    refs: ["a-coding#L374-L387", "a-questions#L73-L86"],
  }),
  card({
    id: "ig-tree-bfs", topic: "ig-algo-problems", title: "二叉树层序遍历与队列边界",
    summary: "用层边界保持广度优先的输出分组。",
    body: "层序遍历用队列保存待处理节点。在每一层开始时记录当前队列长度，只处理这批节点，并把它们的子节点加入下一层。每个节点进出队一次，时间 O(N)，队列峰值取决于最大层宽。",
    why: ["层不变量：固定当前层数量，避免把刚加入的下一层节点混入同一层。", "复杂度：辅助空间为树的最大宽度量级，不总是树高量级。", "容器选择：使用支持常数时间队首操作的队列，避免数组反复整体搬移。"],
    example: "根节点的一层处理结束后，队列里只有下一层的节点，可以直接以队列长度定义下一轮边界。",
    pitfalls: ["空树应返回空结果。", "把树算法用于一般图时需要额外的访问标记，避免环与重复访问。"],
    q: "按层返回二叉树节点时，如何确定层边界并分析时间与空间？",
    follow: ["为什么用列表每次删除第一个元素可能影响复杂度？", "某些数组列表的队首删除要搬移其余元素，多次执行会显著增加成本。可用双端队列或带读取下标的数组。"],
    refs: ["a-coding#L374-L387", "a-questions#L88-L101"], level: "basic",
  }),
  card({
    id: "ig-lcs", topic: "ig-algo-problems", title: "最长公共子序列的状态定义",
    summary: "从前缀最优解推导转移，并区分子序列与子串。",
    body: "令 dp[i][j] 为两个序列前 i、j 个元素的最长公共子序列长度。末尾元素相同可从 dp[i-1][j-1]+1 转移，否则取 dp[i-1][j] 与 dp[i][j-1] 较大值。子序列保持相对顺序，但不要求连续。",
    why: ["状态与边界：空前缀对应零，先定义含义再确定下标和循环范围。", "复杂度：基础二维 DP 为 O(mn) 时间与空间；只求长度时可压缩到 O(min(m,n)) 空间。", "压缩依赖：滚动更新需要保留旧的左上值，避免把本轮数据误当上一轮。"],
    example: "ABC 与 AC 的公共子序列长度为 2，但最长公共子串不能跨过中间 B 直接拼接。",
    pitfalls: ["子串问题的转移不同，不能照搬。", "只存长度的压缩数组通常不能直接恢复完整路径。"],
    q: "定义 LCS 的 DP 状态并推导转移，如何压缩空间？",
    follow: ["如果还要输出一条最优子序列，需要考虑什么？", "保留可回溯的状态或使用专门的分治恢复方案；并列转移可能存在多个最优结果，接口应允许或定义确定的选择规则。"],
    refs: ["a-coding#L374-L387"],
  }),
  card({
    id: "ig-islands", topic: "ig-algo-problems", title: "网格连通分量与岛屿数量",
    summary: "用 DFS、BFS 或并查集处理连通性，并明确访问与邻接规则。",
    body: "遍历网格，遇到尚未访问的陆地时计数一次，再通过 DFS/BFS 标记其连通区域。每个位置只需处理有限次数，标准四邻接条件下时间 O(行×列)，辅助空间取决于队列、递归栈或访问数组。",
    why: ["邻接定义：四邻接与八邻接可能给出不同答案，必须先明确题意。", "标记时机：在入队或进入递归时标记，避免同一格被多次加入待处理集合。", "输入契约：原地修改可减少额外标记空间，但会改变调用者的网格；深递归还可能栈溢出。"],
    example: "仅对角相连的两块陆地，在四邻接下是两个岛，在八邻接下可能是一个。",
    pitfalls: ["标记数组和队列峰值都要计入空间。", "扫描发现的每个陆地都直接加一，会重复计算同一连通分量。"],
    q: "如何统计网格中的岛屿？解释标记时机、邻接规则和复杂度。",
    follow: ["输入是一条极长的陆地链，递归 DFS 有什么风险？", "递归深度可能接近陆地数，导致调用栈溢出。可改为显式栈或 BFS，并继续保持入队即标记的不变量。"],
    refs: ["a-coding#L374-L387"], level: "basic",
  }),
  card({
    id: "ig-sort-comparison", topic: "ig-algo-problems", title: "快速排序与归并排序的取舍",
    summary: "比较平均与最坏复杂度、稳定性和额外空间。",
    body: "快速排序通过枢轴分区递归处理，典型平均时间 O(N log N)，不良分区可退化为 O(N²)。归并排序递归拆分后合并，通常有 O(N log N) 的最坏时间保证；数组实现一般需要线性合并空间。",
    why: ["分区质量：随机或合适的枢轴可降低退化风险，大量重复值可考虑三向分区。", "稳定性：常见原地快排不稳定；归并在相等时优先左侧元素可保持稳定。", "工程选择：输入形态、内存、缓存局部性、最坏保证和实现方式都影响选择。"],
    example: "需要保持相同业务键原有顺序时，应选择稳定方案或明确加入次级排序键，而不能只看平均复杂度。",
    pitfalls: ["“原地”也可能仍有递归栈成本。", "库排序可能采用混合算法，不能把某个简化教学实现直接等同于语言标准库。"],
    q: "比较快排与归并的平均和最坏复杂度、稳定性、空间及适用输入。",
    follow: ["已有序数组总选第一个元素为枢轴，可能发生什么？", "分区可能高度不平衡，时间退化并造成很深的递归。可采用随机化、三数取中或具有退化保护的混合设计。"],
    refs: ["a-coding#L374-L387"],
  }),
  card({
    id: "ig-sliding-maximum", topic: "ig-algo-problems", title: "滑动窗口最大值与单调队列",
    summary: "保存仍可能成为窗口最大值的候选下标。",
    body: "维护值单调不增的下标双端队列。新元素到来时移除尾部不再有竞争力的候选，再加入新下标；移除已经离开窗口的队首。队首对应当前最大值，每个下标最多进出队一次。",
    why: ["单调不变量：较新且更大的值会让较旧的小值在后续共同出现的窗口中失去竞争力。", "过期判定：保存下标而不只保存值，才能判断窗口范围。", "摊还分析：虽然某次可能连续出队，总进出次数仍为 O(N)，辅助空间 O(K)。"],
    example: "旧最大值离开窗口时，队列中下一候选会成为最大值，无须重新扫描整个窗口。",
    pitfalls: ["相等元素采用保留或替换策略都需与过期处理一致。", "应明确窗口为零、超过输入长度和空输入的行为。"],
    q: "单调队列为什么能在线性时间求所有窗口最大值？为什么存下标？",
    follow: ["一个新值让队尾连续删除 K 个元素，为什么总体不是 O(NK)？", "每个旧下标被删除后不会再次进入；把成本归摊到每个下标的唯一入队和出队，总操作数仍是线性的。"],
    refs: ["a-coding#L374-L387"], level: "advanced",
  }),
];
