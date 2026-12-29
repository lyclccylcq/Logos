import { cardGuides } from "../../shared/card-guides.mjs";
import { isQuestion } from "../../shared/reading-tracks.mjs";

// Keys are pinned topic IDs. Questions may share a topic with a technical article.
export const articleGuides = {
  // 推理框架对比
  "topic-b15cae093322": {
    definition:
      "推理框架负责加载模型、安排请求并生成结果。不同框架对模型结构、硬件和调度方式的支持不同。",
    usage:
      "先筛选兼容的模型与设备，再固定输入、输出长度和并发，比较首词耗时、吞吐、峰值显存与输出质量。",
  },
  // 解码与采样规则
  "topic-bc8781be3258": cardGuides["ig-decoding"],
  // 常用量化方法
  "topic-8a02d79c0e0d": cardGuides["ig-quantization"],
  // 量化对比
  "topic-045a9b16c498": {
    definition:
      "量化方案在数值精度、运行开销和存储空间之间取舍。位宽只决定每个编码占用的位数。",
    usage:
      "用同一模型、数据、硬件与批次对比原精度和量化版本，分别记录质量、峰值显存及每秒生成量。",
  },
  // 部署架构
  "topic-504a9b397965": cardGuides["ig-llm-serving"],
  // 其他 PEFT 方法
  "topic-54380c0ffa43": cardGuides["ig-peft-methods"],
  // Agent 开发框架
  "topic-c81e740758ef": {
    definition:
      "智能体框架把模型、工具、状态和执行循环组织在一起，提供运行和跟踪任务的接口。",
    usage:
      "先定义任务的输入、完成条件和可用操作，再检查框架是否支持所需的分支、暂停、权限校验和失败恢复。",
  },
  // 2025-2026 趋势
  "topic-4bfc2daded2c": {
    definition:
      "模型技术的变化可以分成模型结构、训练方法和推理时的计算方式。每类变化影响的成本不同。",
    usage:
      "先确认文章讨论的版本和时间。比较结论时对齐评测任务、数据范围和可用计算量，再看改进来自哪一环。",
  },
  // 引入服务注册与发现组件的原因
  "topic-336c91dd06c1": {
    definition:
      "服务实例是一个正在运行、可以接收请求的服务副本。实例随扩缩容或重启改变地址，调用方需要得到可用地址列表。",
    usage:
      "用稳定的服务名发起查询，把查到的实例交给负载均衡器选择。实例失效时刷新列表并限制重试。",
  },
  // 服务注册与发现基本原理
  "topic-bbe82ab01ae6": cardGuides["ig-service-discovery"],
  // 业界常用的服务注册与发现组件对比
  "topic-99491e0fdd9b": cardGuides["ig-discovery-consistency"],
  // Consul——值得推荐的服务注册与发现开源组件
  "topic-a9b35f1e8b67": {
    definition:
      "Consul 的服务目录保存服务实例的地址和元数据，健康检查反映各实例当前是否可用。",
    usage:
      "登记服务名、地址、端口和健康检查，按服务名查询健康实例。测试停止一个实例后查询结果如何更新。",
  },
  // Trace、Span 与上下文传播
  "topic-e8afe1241181": cardGuides["ig-tracing"],
  // 业界常用链路追踪系统
  "topic-b0323b2ce6e8": {
    definition:
      "链路追踪系统负责采集、传递、存储和查询分布在不同进程中的请求记录。",
    usage:
      "先确认应用使用的追踪协议和数据量，再比较采样方式、查询能力、数据保留时间与接入成本。",
  },
  // 分布式链路追踪系统Zipkin实现
  "topic-a6a927e075da": {
    definition:
      "Zipkin 按 Trace ID 汇集各服务上报的 Span，展示一次请求经过的操作和耗时。",
    usage:
      "在调用两端传递上下文，配置采集端点。按服务名或 Trace ID 查询，检查父子关系是否连贯。",
  },
  // 总结
  "topic-074d6fcb0bc6": cardGuides["ig-tracing"],
  // Leader 选举、日志与多数派
  "topic-4f3e8132773f": cardGuides["ig-zookeeper-election"],
  // 反射与注解实现
  "topic-77cc97e77455": {
    definition:
      "注解给程序元素附加元数据，反射让程序在运行时查询类、字段和方法。",
    usage:
      "用 @Retention(RetentionPolicy.RUNTIME) 保留运行时注解。取得 Class 或 Method 后调用 getAnnotation，先判断是否有结果。",
  },
  // Lambda 与函数式接口
  "topic-0fe679a9f5ce": cardGuides["ig-lambda"],
  // Optional 与空值建模
  "topic-c1339d70a5ce": cardGuides["ig-optional"],
  // 函数式重构完整案例
  "topic-2d6288181bb8": {
    definition:
      "函数式重构把可变化的条件和转换提取成函数，让主流程只负责组合这些操作。",
    usage:
      "先固定输入、预期输出和副作用。用 Predicate 表示判断，Function 表示转换，逐步替换后核对空值和顺序。",
  },
  // Stream 管道与操作语义
  "topic-751bf5fc2cf3": cardGuides["ig-stream"],
  // CountDownLatch 与任务协作
  "topic-268d3b553843": cardGuides["ig-countdown-latch"],
  // ThreadLocal、引用与生命周期
  "topic-a7163e8c142a": cardGuides["ig-threadlocal"],
  // 线程安全与 Java 内存模型
  "topic-851d43b927e5": {
    definition:
      "线程安全指多个线程交错执行时，程序仍然满足约定。内存模型规定不同线程如何观察彼此的读写。",
    usage:
      "找出共享字段，标出必须整体完成的操作，再核对锁、volatile 或线程启动与结束建立的可见性关系。",
  },
  // 活跃性问题
  "topic-c431940d7cb7": cardGuides["ig-concurrency-liveness"],
  // 性能问题
  "topic-5dc3c40ca5cf": {
    definition:
      "并发性能同时取决于可并行的工作量和线程协调的开销。等待、切换和竞争都可能增加延迟。",
    usage:
      "固定任务量逐步改变并发数，对照吞吐、慢请求耗时、锁等待和 CPU 利用率，确认性能瓶颈。",
  },
  // 有态度的总结
  "topic-b65d53cc93e6": {
    definition:
      "并发程序要同时保持结果正确、任务能完成，并在可接受的时间内交付结果。",
    usage:
      "分别检查共享状态是否出错、任务是否停滞以及延迟是否超过要求，再决定调整同步方式还是并发度。",
  },
  // 锁的性质与分类
  "topic-6d135084bcc4": cardGuides["ig-lock-classification"],
  // JVM 历史锁实现与优化
  "topic-01d32f5223fd": {
    definition:
      "锁优化是虚拟机在满足同步语义的前提下减少加锁、解锁和等待开销的做法。",
    usage:
      "先核对文章对应的 JDK 版本和实际运行参数，再用锁竞争和线程等待数据判断某项优化是否适用。",
  },
  // 原子类与并发计数
  "topic-3d493c642d28": cardGuides["ig-atomic-adder"],
  // CAS、ABA 与自旋边界
  "topic-f73c8c2f009d": cardGuides["ig-cas"],
  // 日志 I/O 与吞吐机制
  "topic-6bce82953eff": cardGuides["ig-kafka-storage"],
  // 日志 I/O 与吞吐机制
  "topic-a800ec3d07d6": cardGuides["ig-kafka-storage"],
  // 认识Kafka
  "topic-638d9ee2293c": cardGuides["ig-kafka-model"],
  // 消息投递与逐段可靠性
  "topic-8713649c7af7": {
    definition:
      "消息可靠性涉及生产者是否收到确认、服务端是否保存消息、消费者是否完成处理三个环节。",
    usage:
      "沿消息 ID 分别核对发送结果、分区写入和消费位点。处理重试时同时验证业务去重，避免重复产生效果。",
  },
  // 总结
  "topic-02279af4d70f": cardGuides["ig-kafka-durability"],
  // 数据类型、命令与应用
  "topic-8a10d4767ddb": cardGuides["ig-redis-types"],
  // 事务、WATCH 与错误处理
  "topic-b9537bd06362": cardGuides["ig-redis-transactions"],
  // 持久化：RDB 与 AOF
  "topic-7cf3fe6b936a": cardGuides["ig-redis-persistence"],
  // 过期、淘汰与内存管理
  "topic-ab7c7c8c6672": cardGuides["ig-redis-expiry"],
  // 缓存模式与数据库一致性
  "topic-0ec00de9ba6d": cardGuides["ig-cache-consistency"],
  // 缓存异常与流量保护
  "topic-9ae07b15df9f": cardGuides["ig-cache-failures"],
  // 复制、哨兵与集群
  "topic-551162aecfd9": {
    definition:
      "Redis 高可用依赖副本保存数据，并在主节点不可用时把服务切换到可用节点。",
    usage:
      "区分复制进度、哨兵的故障判断和集群的槽位路由。验证切换后的写入地址、数据缺口和客户端恢复情况。",
  },
  // 常见应用场景
  "topic-eb6eb1374b42": cardGuides["ig-redis-types"],
  // Redis 主从与哨兵实操
  "topic-b95bfad162ce": cardGuides["ig-redis-sentinel"],
  // 缓存雪崩的完整案例
  "topic-6f6637efcb03": {
    definition:
      "缓存雪崩是大量缓存同时失效或缓存服务不可用，导致请求集中涌向后端的现象。",
    usage:
      "对齐命中率、过期时间和后端请求量。限制回源并保护核心请求，恢复时分批预热、错开过期时间。",
  },
  // 租约锁与库存安全的完整案例
  "topic-3f9d10a4b176": cardGuides["ig-distributed-lock"],
  // Git简介
  "topic-2e198e567116": cardGuides["ig-git-model"],
  // 准备阶段
  "topic-60ce5a7b5d14": {
    definition:
      "Git 仓库保存项目版本。提交身份写入每次提交，远程访问身份用于连接托管服务。",
    usage:
      "用 git --version 确认工具可用，在项目里用 git config user.name 和 git config user.email 核对提交身份。",
  },
  // 常用操作
  "topic-ed61b3c56a00": cardGuides["ig-git-model"],
  // git clone
  "topic-ff4620a63b17": {
    definition: "克隆是将已有仓库复制到本地，同时建立指向原仓库的远程配置。",
    usage:
      "在目标父目录运行 git clone 仓库地址，进入新目录后用 git remote -v 检查来源，git status 查看当前分支和工作区。",
  },
  // git config
  "topic-593e11957556": {
    definition:
      "Git 配置保存用户身份和工具偏好。仓库级设置可以覆盖当前用户的全局设置。",
    usage:
      "用 git config --show-origin --get user.name 查看值和来源。只针对当前项目设置时在仓库内用 git config --local user.name 名字。",
  },
  // git branch
  "topic-1522c0238d43": {
    definition: "分支是指向某个提交的可移动引用，可以让一组修改独立发展。",
    usage:
      "用 git branch 查看本地分支，git branch 名称 创建分支。创建后要立即切换可用 git switch -c 名称。",
  },
  // git checkout
  "topic-9e5f8fc9ac5a": {
    definition:
      "检出会把指定版本的内容放入工作区。git checkout 同时支持切换分支和恢复文件。",
    usage:
      "先用 git status 核对未保存的修改。切换分支可用 git switch 分支名，还原文件前用 git diff 确认要放弃的改动。",
  },
  // git status
  "topic-f2b18364b680": {
    definition: "git status 汇总工作区、暂存区与当前提交之间的差异。",
    usage:
      "用 git status -sb 查看分支和文件状态。两列状态分别对应暂存区与工作区，随后用 git diff 或 git diff --cached 查看细节。",
  },
  // git add
  "topic-091ef4075956": {
    definition:
      "暂存是把选定的文件内容放入准备提交的快照，后续继续编辑的内容不会自动进入这次快照。",
    usage:
      "用 git add 文件名 选择文件，git add -p 逐块选择。用 git diff --cached 核对即将提交的内容。",
  },
  // git commit
  "topic-32dab62f2581": {
    definition: "提交是 Git 保存的一次项目快照，还记录作者、说明和父提交。",
    usage:
      "用 git diff --cached 核对暂存内容，git commit 创建提交，再用 git show --stat 查看刚保存的变更。",
  },
  // git push
  "topic-96e77659156d": {
    definition: "推送将本地提交传到远端，并请求更新远端分支指向。",
    usage:
      "先用 git branch -vv 确认上游，再用 git push -u origin 分支名 建立跟踪关系。遇到分叉时先获取远端历史并检查差异。",
  },
  // git pull
  "topic-5e28a39bb14d": {
    definition: "拉取先获取远端提交，再按选定的规则整合到当前分支。",
    usage:
      "用 git status 检查是否有未提交内容。只允许直接前移分支时用 git pull --ff-only，历史分叉后先查看双方提交。",
  },
  // git log
  "topic-19d5adff3712": {
    definition:
      "git log 按提交关系展示历史，可以按分支、作者、时间或文件缩小范围。",
    usage:
      "用 git log --oneline --graph --all 查看分支关系，用 git log -- 文件名 查看指定文件历史，git show 提交号 查看详情。",
  },
  // git tag
  "topic-7573a4c9a663": {
    definition:
      "标签为某个固定版本命名，常用来标识发布点。附注标签还保存说明和创建信息。",
    usage:
      "git tag 列出标签，git show 标签名 查看目标。需要附注时用 git tag -a 标签名 -m 说明，核对后再单独发布。",
  },
  // .gitignore
  "topic-9fef2786676d": {
    definition:
      ".gitignore 保存未跟踪文件的忽略规则，不会让已跟踪的文件自动退出版本管理。",
    usage:
      "在项目中按路径写入规则，用 git check-ignore -v 路径 定位生效的规则，再用 git status --ignored 查看结果。",
  },
  // 小结
  "topic-28b816dd5eaa": cardGuides["ig-git-model"],
  // 工作区（*Working Directory*）
  "topic-cfe40b6247fa": {
    definition:
      "工作区是磁盘上供编辑和运行的项目文件，内容可能与暂存区和当前提交不同。",
    usage:
      "git status 查看新增和修改的路径，git diff 比较工作区与暂存区，git diff HEAD 比较已跟踪文件和当前提交。",
  },
  // 本地版本库（*Local Repository*）
  "topic-fe2857a92084": {
    definition:
      "本地仓库保存对象、提交历史和引用，断开远程连接也能查阅已有版本和创建本地提交。",
    usage:
      "用 git rev-parse --show-toplevel 定位工作区根目录，git log 查看历史，git show HEAD 查看当前提交。",
  },
  // 暂存区（*stage*）
  "topic-4fb8c7902a53": {
    definition:
      "暂存区记录下一次提交准备采用的文件版本，可以只选择工作区改动中的一部分。",
    usage:
      "用 git add -p 选择修改，git diff --cached 核对内容。用 git restore --staged 文件名 取消暂存并保留工作区改动。",
  },
  // 远程版本库（*Remote Repository*）
  "topic-25eec2a48aef": {
    definition:
      "远程仓库是本地通过网络或其他路径访问的另一个 Git 仓库。origin 是常见的远程名称。",
    usage:
      "用 git remote -v 查地址，git fetch origin 更新远程跟踪引用，再用 git branch -r 查看已获取的分支。",
  },
  // 以上概念之间的关系
  "topic-4335ec3a615c": cardGuides["ig-git-model"],
  // 分支（*Branch*）
  "topic-8aea5d00f038": {
    definition:
      "分支保存一条开发历史当前指向的提交。在分支上提交时，这个指向会前移。",
    usage:
      "用 git switch -c 分支名 创建并切换，用 git branch --show-current 查看所在分支，用 git log --graph --oneline 检查历史。",
  },
  // 主分支（*Master*）
  "topic-3f0b05fea837": {
    definition: "主分支是项目约定用于集成的分支，具体名称由仓库决定。",
    usage:
      "用 git remote show origin 查看远端默认分支，根据项目约定选择合并目标，避免假定名称总是 master。",
  },
  // 标签（*Tag*）
  "topic-100eb865ad10": {
    definition:
      "标签是固定版本的名称，可以用来定位已发布代码。分支通常随新提交前移，标签通常保持不动。",
    usage:
      "用 git tag --list 查找版本，用 git show 标签名 核对提交，用 git diff 旧标签 新标签 比较两个版本。",
  },
  // HEAD
  "topic-6b998de6d648": {
    definition:
      "HEAD 表示当前检出的位置，通常指向本地分支，也可以直接指向某个提交。",
    usage:
      "用 git status 查看当前状态，git rev-parse HEAD 查看提交号。分离状态下要保留新工作时先创建分支。",
  },
  // git mv
  "topic-88f4f91ec0bc": {
    definition:
      "git mv 同时移动文件并把路径变化加入暂存区。Git 在比较版本时根据相似度识别重命名。",
    usage:
      "用 git mv 旧路径 新路径 移动，再用 git diff --cached --summary 检查暂存的路径变化。",
  },
  // git rm
  "topic-ff793a08e37c": {
    definition:
      "git rm 将已跟踪文件的删除加入暂存区。默认也会移除工作区中的对应文件。",
    usage:
      "先用 git rm -n 文件名 预览。只想停止跟踪并保留本地副本时用 git rm --cached 文件名，再核对忽略规则。",
  },
  // git merge
  "topic-c71469bd53d0": {
    definition:
      "合并将指定分支已完成的改动整合进当前分支。历史允许时可直接前移，否则可能产生合并提交。",
    usage:
      "先确认当前分支是接收方，再运行 git merge 来源分支。冲突时用 git status 列出文件，核对两边修改后再完成合并。",
  },
  // git stash
  "topic-a5db612feb52": {
    definition: "储藏把暂时不提交的修改保存到本地，方便切换工作。",
    usage:
      "用 git stash push -u 连同未跟踪文件一起保存，git stash list 查看，git stash apply 取回并保留储藏记录。",
  },
  // git cherry-pick
  "topic-764ffe2c2e37": {
    definition: "拣选把已有提交的改动应用到当前分支，通常生成一个新的提交。",
    usage:
      "先用 git show 核对目标，再用 git cherry-pick 提交号 应用。出现冲突时检查状态，选择继续或中止本次操作。",
  },
  // git reset
  "topic-e15a896cd4fb": {
    definition:
      "git reset 可调整当前分支指向，按模式决定是否同步更新暂存区和工作区。",
    usage:
      "先用 git status 和 git log 检查要保留的内容。--soft 保留暂存和工作区，--mixed 重置暂存区，--hard 可能丢失未提交修改。",
  },
  // git rebase
  "topic-c9b1ea499405": {
    definition: "变基把一系列提交的改动依次重放到新的起点，形成新的提交历史。",
    usage:
      "对尚未共享的分支先保留备份引用，再用 git rebase 目标分支。冲突时按状态提示处理，需退出时用 git rebase --abort。",
  },
  // git revert
  "topic-420a03680dd4": {
    definition:
      "git revert 创建一个反向提交来抵消已存在的修改，保留原提交及历史关系。",
    usage:
      "用 git show 检查目标和依赖，再用 git revert 提交号 生成反向修改。核对差异并重新运行相关测试。",
  },
  // git diff
  "topic-c39b09809d1e": {
    definition: "git diff 比较两份文件快照，显示发生变化的行。",
    usage:
      "不带参数看未暂存改动，加 --cached 看已暂存改动，指定两个提交号比较历史版本。用 -- 文件名 限定路径。",
  },
  // git reflog
  "topic-9f3c135626fe": {
    definition:
      "reflog 记录本地引用最近的移动历史，可用于找回暂时没有分支指向的提交。",
    usage:
      "用 git reflog 找到旧位置，git show 提交号 确认内容，git branch 恢复分支名 提交号 为其建立新的引用。",
  },
  // 远程版本库连接
  "topic-cd6ef9ac7252": {
    definition:
      "远程连接配置把本地名称映射到仓库地址，读取和推送的地址可以分别设置。",
    usage:
      "先用 git remote -v 核对地址，再用 git ls-remote origin 检查可见的远端引用，区分连接问题与分支问题。",
  },
  // git init
  "topic-a48bdb3c5cde": {
    definition:
      "初始化会为当前目录建立本地 Git 仓库，原有项目文件还需要自行选择是否纳入版本管理。",
    usage:
      "在项目根目录用 git init 建立仓库，git status 检查未跟踪文件，写好忽略规则后再选取首批文件。",
  },
  // git remote
  "topic-ba2ec2723a23": {
    definition: "git remote 管理远程仓库的名称与地址。它只改变本地连接配置。",
    usage:
      "用 git remote -v 查看连接，git remote add 名称 地址 添加连接，git remote get-url 名称 确认结果。",
  },
  // git fetch
  "topic-8c673cdfe408": {
    definition:
      "git fetch 下载缺少的对象并更新远程跟踪引用，当前分支和工作区保持原样。",
    usage:
      "运行 git fetch origin 后，用 git log HEAD..@{upstream} 查看上游新增提交，再决定如何整合。",
  },
  // git blame
  "topic-234cb18f8d1a": {
    definition: "git blame 将文件的每一行关联到最后修改该行的提交。",
    usage:
      "用 git blame -L 10,20 文件名 检查指定行，再用 git show 提交号 阅读修改原因和相关测试。",
  },
  // git bisect
  "topic-24de546075c1": cardGuides["ig-git-bisect"],
  // git submodule
  "topic-76947fe44cb8": {
    definition:
      "子模块让主仓库记录另一个仓库的路径和固定提交，便于复现依赖版本。",
    usage:
      "git submodule status 查看记录，git submodule update --init --recursive 初始化并检出约定版本，更新后核对主仓库中的指针变化。",
  },
  // git gc
  "topic-63f94e6b9864": {
    definition:
      "git gc 是 Git 的本地仓库维护命令，会整理对象存储，并按保留规则清理不再可达的对象。",
    usage:
      "先用 git count-objects -vH 检查空间。正常维护可用 git gc，想保留的历史先用分支或标签固定。",
  },
  // git archive
  "topic-6ed82936b789": {
    definition:
      "git archive 将指定版本中已跟踪的文件打包，通常不带版本历史和未提交的修改。",
    usage:
      "用 git archive --format=zip --output=release.zip HEAD 导出当前提交，解压到独立目录核对文件和版本。",
  },
  // 详解 Lambda 中 Predicate、Function、Consumer、Supplier 函数式接口
  "linked-topic-j-java8-functions": {
    definition:
      "函数式接口只要求实现一个抽象方法，可以用 Lambda 或方法引用提供实现。",
    usage:
      "判断条件用 Predicate.test，转换值用 Function.apply，消费输入用 Consumer.accept，按需产生值用 Supplier.get。",
  },
  // Java 学习路线与前置知识（2021 原文）
  "linked-topic-j-roadmap": {
    definition: "Java 学习路线按知识依赖安排语言特性、常用库和工程工具。",
    usage:
      "从变量、控制流、类和对象开始，再练习集合、异常和文件读写。查阅旧教程时对照本地 JDK 版本。",
  },
  // IntelliJ IDEA 开发工具实操
  "linked-topic-j-idea": {
    definition:
      "IntelliJ IDEA 是集编辑、运行、调试于一体的开发环境。插件为编辑器增加特定操作。",
    usage:
      "先确认项目使用的 JDK 和构建配置。需要附加功能时从设置中的 Plugins 查看兼容性与权限，安装后用小项目核对效果。",
  },
  // 原作者学习资源导航
  "linked-topic-j-resources": {
    definition:
      "学习资源导航把不同资料按目的分类，便于找到教程、参考文档或代码仓库。",
    usage:
      "学概念先查基础教程，核对方法参数和返回值查对应版本的 API 文档，阅读源码时固定发布版本。",
  },
  // 鸿蒙分布式软总线：历史架构案例
  "linked-topic-j-softbus-history": {
    definition:
      "分布式软总线把设备之间的发现、连接和数据传输组织成统一的通信能力。",
    usage:
      "按设备如何发现彼此、如何认证并建立连接、数据走哪条路径三个环节读架构图，注意文中讨论的系统版本。",
  },
  // Docker 不香吗？为什么还要用 k8s
  "linked-topic-x-containers": {
    definition:
      "容器把应用及其运行环境封装为可部署单元。Kubernetes 管理多个节点上的调度、扩缩容和故障恢复。",
    usage:
      "从镜像和启动参数确认单个容器怎样运行，再看 Pod 的组成、Deployment 的副本目标和 Service 的访问入口。",
  },
  // 代码提交与 Git 工作流
  "linked-topic-x-git-workflows": {
    definition:
      "Git 工作流约定修改从开发分支经过评审、检查和合并进入集成分支的过程。",
    usage:
      "从最新基线创建任务分支，小步提交并发起评审。合并前核对目标分支和当前提交的检查状态，合并后确认发布版本。",
  },
  // 从进程创建到首帧
  "topic-android-ipc-5": {
    definition:
      "应用冷启动是从系统收到启动请求，到新进程创建、界面初始化并显示首帧的过程。",
    usage:
      "按时间线标出进程创建、Application 初始化、Activity 创建与首次绘制，分别定位主线程计算和等待时间。",
  },
  // 列表复用与异步绑定
  "topic-android-views-4": {
    definition:
      "RecyclerView 复用离开屏幕的条目视图，把同一个 ViewHolder 重新绑定到其他数据。",
    usage:
      "在 onCreateViewHolder 建视图，在 onBindViewHolder 完整重置内容和状态。异步回调先核对条目标识，回收时取消无效任务。",
  },
  // 文本变化与延迟任务
  "topic-android-debounce-1": {
    definition: "防抖让连续输入只在暂停一段时间后触发最终操作，减少重复查询。",
    usage:
      "每次内容变化时移除上一个延迟回调，再安排新的回调。页面销毁时取消任务，结果返回时检查是否仍对应最新输入。",
  },
  // 官方案例中的数据流
  "topic-android-design-3": {
    definition:
      "单向数据流让仓库提供数据、ViewModel 生成界面状态、界面把用户操作作为事件传回。",
    usage:
      "从数据源沿仓库和 ViewModel 追踪到界面，再从一次用户操作反向检查更新入口与状态刷新。",
  },
  // 模块边界
  "topic-android-delivery-1": {
    definition:
      "模块是能单独组织代码和依赖的构建单元。模块边界规定可以从外部调用哪些能力。",
    usage:
      "按职责区分应用入口、功能和公共模块。查看构建依赖图，检查循环依赖、重复职责和不必要的公开接口。",
  },
};

export function articleGuide(section) {
  if (isQuestion(section) || !Object.hasOwn(articleGuides, section.topicId))
    return;
  return articleGuides[section.topicId];
}
