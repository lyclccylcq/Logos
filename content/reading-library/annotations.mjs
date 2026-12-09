import registry from "../interview-2026-12/source-registry.json" with { type: "json" };
import { repositoryKnowledgePack } from "../interview-2026-12/index.mjs";
const links = Object.fromEntries(
  registry.verification.map((item) => [
    item.id,
    { title: item.title, url: item.url },
  ]),
);
const note = (text, refs = [], kind = "阅读校正") => ({
  kind,
  text,
  sources: refs.map((id) => links[id]),
});
export function annotations(sourceId, heading) {
  const output = [];
  if (sourceId === "a-transformer" && /整体架构/.test(heading))
    output.push(
      note(
        "原表的“完全并行”和“O(1) 步”需要限定为层内训练等具体计算路径；自回归生成通常仍按 token 推进。不要把并行路径长度等同于总算术量。",
        ["v-transformer"],
      ),
    );
  if (sourceId === "a-transformer" && /归一化/.test(heading))
    output.push(
      note(
        "原文的 Post-Norm 残差公式位置有误。标准残差子层：Post-Norm 为 LN(x + F(x))，Pre-Norm 为 x + F(LN(x))。原式保留用于核查，请按此处校正理解。",
        ["v-norm"],
      ),
    );
  if (sourceId === "a-optimization" && /优化器/.test(heading))
    output.push(
      note(
        "Adam 的一、二阶矩基于梯度；AdamW 将权重衰减从自适应梯度更新中解耦。原文的简写公式没有完整展示偏差修正与衰减位置，不能直接照抄成实现。",
      ),
    );
  if (sourceId === "a-inference" && /KV Cache/.test(heading))
    output.push(
      note(
        "KV 显存公式中的 head 数应按实际保存的 KV heads 计算，并计入层数、batch、token 数和元素字节数；MQA、GQA、MLA 的缓存布局不同。",
        ["v-cache"],
      ),
    );
  if (sourceId === "a-inference" && /Flash/.test(heading))
    output.push(
      note(
        "FlashAttention 主要优化精确注意力的 I/O 与中间张量物化，不把一般全注意力的算术复杂度整体变成关于序列长度的线性。",
      ),
    );
  if (sourceId === "a-inference" && /Paged/.test(heading))
    output.push(
      note(
        "分页缓解连续分配与外部碎片，不代表完全没有内部碎片；最后一个未填满块仍可能有浪费。",
      ),
    );
  if (sourceId === "a-inference" && /Speculative/.test(heading))
    output.push(
      note(
        "精确投机采样使用目标 / 候选概率的接受规则及拒绝后的剩余分布修正。只做字符串或贪心结果匹配，不能保证随机采样分布保持。",
        ["v-speculative"],
      ),
    );
  if (sourceId === "a-quantization")
    output.push(
      note(
        "原文量化分类把 QLoRA 简单归为 QAT，需区分：QLoRA 冻结量化基座并训练适配器；GGUF 是容器格式，不能等同于某一种量化算法或“只能用于 CPU”。性能表仅代表原文当时的概括。",
        ["v-qlora"],
      ),
    );
  if (sourceId === "a-alignment" && /其他对齐/.test(heading))
    output.push(
      note(
        "DAPO 的全称应为 Decoupled Clip and Dynamic sAmpling Policy Optimization。原文全称展开错误，它不等于另一种 DPO。",
        ["v-dapo"],
      ),
    );
  if (sourceId === "a-agent" && /MCP/.test(heading))
    output.push(
      note(
        "标准传输以 stdio 和 Streamable HTTP 为主；旧 HTTP+SSE 的表述有版本背景。MCP 规定通信与能力表达，不自动提供安全沙箱、用户授权或工具执行隔离。",
        ["v-mcp"],
      ),
    );
  if (sourceId === "a-hot")
    output.push(
      note(
        "本章是原作者当时的模型与趋势整理。未公开模型的内部训练方法、比较表及未来趋势不能当作已证实事实；公开模型机制优先核对技术报告。",
        ["v-deepseek"],
        "版本与证据",
      ),
    );
  if (sourceId === "a-questions")
    output.push(
      note(
        "保留原文技术问题供交叉复习。公司、团队、日期、“真实面试”及频率统计没有独立核实，平台不以它们决定学习顺序。",
        [],
        "来源说明",
      ),
    );
  if (sourceId === "a-coding") {
    output.push(
      note(
        "代码保留原文，属于教学示例，不是完整生产模型。运行前需核对形状、掩码、设备、精度、边界与框架版本；不要把能执行视为语义已验证。",
        [],
        "代码阅读",
      ),
    );
    const corrected = /BPE/.test(heading)
      ? "ig-bpe-code"
      : /KV Cache/.test(heading)
        ? "ig-causal-attention-code"
        : /Beam Search/.test(heading)
          ? "ig-beam-code"
          : null;
    if (corrected) {
      const p = repositoryKnowledgePack.points.find((p) => p.id === corrected);
      output.push({
        ...note(
          p.explanation +
            (corrected === "ig-bpe-code"
              ? " 原示例编码的最长前缀匹配不能替代训练得到的合并排名。"
              : ""),
        ),
        code: p.code,
        language: p.language,
      });
    }
  }
  if (sourceId === "j-basics") {
    const q = Number(heading.match(/^(\d+)\./)?.[1]);
    const notes = {
      5: "switch 的可用类型随 Java 语言版本和模式匹配功能变化。原文按早期 Java 基础题理解，不能用来否定现代语言特性。",
      7: "char 是 UTF-16 代码单元；部分汉字可用一个 char 表示，辅助平面字符需要一对代理项。不能推导为“任何汉字都只占一个 char”。",
      8: "移位可能适合说明二进制语义，但“最有效率”需考虑编译优化、溢出和可读性，不能把固定写法当作普遍性能结论。",
      23: "Java 8 起接口允许 default 和 static 方法；Java 9 起还允许 private 方法。原文“接口不能有实现 / 静态方法”属于旧版本结论。",
      26: "Java 8 起局部捕获变量可以是 effectively final，不一定显式写 final；不能因此修改被捕获的局部变量。",
      39: "finalize 不保证及时执行，也不适合可靠释放资源。资源清理优先使用 AutoCloseable 与 try-with-resources；相关 API 还存在废弃及移除的版本背景。",
      71: "类身份通常由二进制名称与定义类加载器共同确定。双亲委派是常见加载策略，不是所有加载机制都必须遵循的唯一规则。",
      74: "现代常用追踪式 GC 主要依据可达性，而不是简单引用计数；循环引用不意味着必然无法回收。原文讨论的历史算法需区分实现。",
      75: "System.gc() 是请求，不能保证立即回收、回收哪些对象或一定触发某种收集过程。",
      80: "本节是代码查错练习，保留错误片段是题目本身的组成部分。请结合语言版本判定，而不是将所有片段作为可复制运行的范例。",
    };
    if (notes[q])
      output.push(
        note(notes[q], q === 23 ? ["v-java-interface"] : [], "版本与边界"),
      );
  }
  if (sourceId === "j-locks" && /锁升级|锁优化/.test(heading))
    output.push(
      note(
        "偏向锁、轻量级锁和锁升级图有历史 HotSpot 版本背景；偏向锁自 JDK 15 默认禁用。应根据目标 JDK 判断，不能把历史流程当成所有现代 JVM 的规范。",
        ["v-java-locks"],
        "历史实现",
      ),
    );
  if (sourceId === "j-jmm")
    output.push(
      note(
        "JMM 是语言层的可见性与排序约束，主内存 / 工作内存是理解模型；不要把它与硬件缓存层次或 JVM 堆栈区域逐一等同。",
      ),
    );
  if (
    sourceId === "j-redis-transaction" ||
    (sourceId === "j-redis-core" && /事务/.test(heading)) ||
    (sourceId === "j-redis-questions" && /事务|回滚/.test(heading))
  )
    output.push(
      note(
        "原文已区分隔离执行与 ACID 式全回滚。注意排队阶段错误、WATCH 失败和执行阶段命令错误的不同结果；Redis 不提供通常关系型事务的运行时回滚。",
        ["v-redis-transactions"],
      ),
    );
  if (sourceId === "j-redis-lock")
    output.push(
      note(
        "原示例存在不能直接运行的 Lua / Java 片段（如把保留字 in 作为变量名）。随机所有权 token 防误删锁，不等于 fencing；进程内计数和映射也不能单独证明全局库存安全。保留案例和代码供分析，不能作为已验证的解决方案照搬。",
        ["v-redis-locks"],
        "代码与安全边界",
      ),
    );
  if (sourceId.startsWith("j-kafka"))
    output.push(
      note(
        "这些文章有旧客户端和旧架构背景。producer.type 不是现代 Broker 刷盘开关；offset 的基本作用域是分区；日志追加、索引映射、页缓存与 sendfile 应分别分析。“百万 TPS”等数字需要消息、硬件、复制、acks 与延迟条件。",
        ["v-kafka"],
        "版本与测量条件",
      ),
    );
  if (sourceId === "j-zookeeper")
    output.push(
      note(
        "类比用于入门。正式协议中应区分选举逻辑轮次、peer epoch、zxid 与服务器标识；不能简化成“每投一票 epoch 加一”或“ID 最大总能当 leader”。",
        ["v-zookeeper"],
      ),
    );
  if (
    sourceId === "j-redis-replication" ||
    (sourceId === "j-redis-core" && /实战/.test(heading))
  )
    output.push(
      note(
        "原文 Docker 与 Redis 命令保留历史环境。操作前需按本机版本检查配置、认证、网络与持久化；主从复制不是自动故障切换，也不是备份的替代品。",
        [],
        "实验环境",
      ),
    );
  return output;
}
