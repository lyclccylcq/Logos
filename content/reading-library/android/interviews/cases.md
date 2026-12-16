# 综合面试六场 · 从约束到验证

## 1. 搜索页总显示上一次结果。加上旋转、退回和切账号，你会怎样设计？

**题设**　查询支持输入停顿后自动发起、手动重试、离线缓存与横竖屏切换。账号 A 退出后，账号 B 不能看到 A 的任何结果。请先说清允许展示旧数据的条件，再画请求时序。

页面展示的数据必须属于当前账号、查询词与筛选组合。同一组合若发起多次请求，还要区分哪一次仍有资格更新当前加载状态。这里把账号会话、规范化查询词和筛选条件组成查询键，每次真正改变目标或显式重试时产生新的代次。用户输入一改变，先让旧代次失效，再进入防抖等待。相同查询是否复用缓存由有效期和产品要求决定。

屏幕状态由 ViewModel 持有，界面只在合适生命周期收集。请求结果如果会写入本地，缓存表也按查询键隔离，并在写入时核对实体版本与账号有效性。只在界面末端过滤过期响应，下一次进入时仍可能从缓存拿到旧数据。

### 第一轮追问 · 关键词从 A 变成 B 又回到 A，比较文本够吗？

不够。下面是可运行的 Kotlin/JVM 推演。示例限定同一个串行执行者，真实并发环境要在同一临界区内核对和提交。第一次 A 的迟到响应不能更新第二次 A。

```kotlin
data class Ticket(val account: Int, val query: String, val seq: Long)

fun main() {
    var current = Ticket(1, "A", 1)
    val old = current
    current = Ticket(1, "B", current.seq + 1)
    current = Ticket(1, "A", current.seq + 1)
    val latest = current
    fun accept(ticket: Ticket) = ticket == current
    println(accept(old))
    println(accept(latest))
    current = Ticket(2, "A", current.seq + 1)
    println(accept(latest))
}
```

输出 false、true、false。示例用账号数字体现切换，真实场景还应防止退出后重新登录同一个账号时重用上一会话的身份。

### 第二轮追问 · 怎样证明旋转没有多发请求？

用可控仓库记录实际发起次数。令输入稳定后触发一次请求，在等待响应期间重建视图，确认屏幕依旧订阅同一份状态。随后按倒序交付旧新结果，再切换账号。记录每一步显示的查询键和最终数据库内容。若产品允许过期缓存先显示，也要明确标记刷新中，并在切换账号时立即移除上一账号可见内容。

核对依据　[StateFlow 与 SharedFlow](https://developer.android.com/kotlin/flow/stateflow-and-sharedflow) · [生命周期与协程](https://developer.android.com/topic/libraries/architecture/coroutines) · [SavedStateHandle](https://developer.android.com/topic/libraries/architecture/viewmodel/viewmodel-savedstate) · [测试数据流](https://developer.android.com/kotlin/flow/test)

## 2. 万条图文列表快速滑动时偶发错图和掉帧，先改哪个？

**题设**　列表有本地分页和远程图片，允许用户收藏，服务端会把置顶记录插到最前。线上反馈滑动后标题正确、封面短暂错误，同时偶尔掉帧。只有一次迭代时间。

我会先把内容正确性和性能拆成两个可复现的问题。错图影响用户对内容的判断，涉及不同账号时还可能越过数据边界。先建立图片交付的不变量。每次绑定记录账号、记录编号、封面版本和本次绑定身份。重新绑定时清空旧图与占位状态，替换旧请求。交付前核对目标仍然属于这次绑定。没有封面的条目也必须执行清理。

假设持有者 H 先绑定记录 7 的旧封面，随后绑定 9，再绑定记录 7 的新封面。用假加载器按 9、新 7、旧 7 返回。即使 ID 相同，旧版本也不能覆盖新图。列表差分还应比较封面版本，否则 Adapter 可能根本收不到应有的更新。

### 第一轮追问 · 缓存键只有 URL，后端会在原地址更新图片呢？

若加载库支持版本签名，将由后端提供的修订信息加入键。没有版本时先明确缓存校验和过期协议，不能每次加随机数换取表面正确，否则缓存复用和流量成本都会恶化。若图片需要授权，还要核对不同用户之间的缓存隔离策略。

### 第二轮追问 · 修了错图，卡顿怎么办？

固定同一条长列表、相同滑动路径和同一台设备，区分冷缓存与预热缓存。通过系统跟踪找出慢帧附近的创建、绑定、布局、解码交付和绘制开销。若十余张原图同时解码，先限制图片请求尺寸与并发。若每次收藏导致全量刷新，检查稳定身份与局部更新。更改后比较超期帧分布、峰值内存和请求次数，再跑前面的复用顺序。性能提升不能以错图回归为代价。

核对依据　[DiffUtil API](https://developer.android.com/reference/androidx/recyclerview/widget/DiffUtil) · [RecyclerView API](https://developer.android.com/reference/androidx/recyclerview/widget/RecyclerView) · [Glide 目标与取消](https://bumptech.github.io/glide/doc/targets.html) · [大图采样](https://developer.android.com/topic/performance/graphics/load-bitmap) · [Macrobenchmark 指标](https://developer.android.com/topic/performance/benchmarking/macrobenchmark-metrics)

## 3. 离线编辑了同一条笔记，两个设备恢复网络后谁覆盖谁？

**题设**　设备甲和乙都持有版本 10。甲离线改标题，乙离线改正文。两端都可能在发送后、收到响应前退出。用户需要在无网络时继续编辑，也希望找回没有合并成功的内容。

本地保存要把最新可见草稿、基准版本、编辑范围和待同步操作一起持久化。每次逻辑修改有稳定操作 ID。远端协议需要支持基准版本校验和重复操作识别，不能仅根据设备时钟决定最终结果。页面从本地观察状态，区分已保存在本机、等待同步和需要解决冲突。

甲带着基准 10 成功写入，服务器产生 11。乙仍基于 10，服务器拒绝直接覆盖并返回当前版本。若系统保存了共同基准，就可以比较甲和乙各自改动的字段。甲只改标题，乙只改正文，可以把乙的正文合入 11，重新提交一条针对 11 的操作。若双方都改了同一段文字，保留两版并提供冲突界面，不能让静默覆盖造成不可恢复的数据丢失。

### 第一轮追问 · 甲的请求重试时，服务端已经是 12，还会再改一次标题吗？

服务端应在约定的去重期限内，按账号、操作 ID 和请求内容识别已处理操作，返回可确认的处理结果。客户端即使拿到历史确认，也不能用 11 的整份旧内容覆盖当前 12。确认负责清理对应待发送记录，实体更新则要遵守版本比较。超过去重期限时，需通过操作状态或新快照重新确认。

### 第二轮追问 · 如果用户在重试前又编辑了一次呢？

为后续修改保留新的身份和依赖关系。旧确认只能移除旧记录，不能清掉新草稿。测试时分别在事务提交后、发送后、服务端提交后和收到确认后模拟进程中断，恢复后验证两端内容、最终版本和剩余待发项。这个方案依赖服务端协议。若服务器只接受盲写，客户端单独无法承诺无冲突合并。

核对依据　[离线优先架构](https://developer.android.com/topic/architecture/data-layer/offline-first) · [Room 事务](https://developer.android.com/reference/androidx/room/Transaction) · [唯一工作和取消](https://developer.android.com/develop/background-work/background-tasks/persistent/how-to/manage-work) · [数据层](https://developer.android.com/topic/architecture/data-layer)

## 4. 附件上传到 90% 后进程被回收，如何避免重复上传与永久卡住？

**题设**　用户选择较大的文件，允许在合适网络条件下完成。要求能查看进度、取消重试、在退出账号后不再以新账号继续发送。服务端支持分块会话。

先定义什么叫进度。客户端已经从文件读取的字节、已经写入网络的字节和服务端确认接收的字节不同。持久恢复应依赖服务端确认的位置和会话标识。本地记录账号、任务 ID、来源文件身份、授权有效性、会话、已确认分块与当前状态。创建工作只传任务编号，避免把大内容放入参数。

可延后任务可使用带网络约束的 WorkManager，按账号与任务编号建立唯一工作。若用户要求立即开始并持续可见，要按平台版本、传输特点和启动资格选择专用传输方案或符合条件的前台执行方式。调度只能提供执行机会，业务协议负责中断后的正确性。

### 第一轮追问 · 本机显示 90%，服务器只确认 80%，从哪开始？

先向服务器核对相同会话和同一文件版本的已确认块。按协议补传缺失范围，不能无条件从本机 90% 继续。若会话已过期，重新协商。若资源被替换、授权失效或私有副本被清理，停止并提示用户重新选择。对临时网络故障退避重试，永久错误不应无限排队。

### 第二轮追问 · 取消和最后一块完成同时发生，怎么处理？

把取消作为可持久记录的意图。每次提交结果都核对账号、会话、任务版本和当前状态。若远端已经完成，按产品规则查询实际结果并决定保留或执行补偿。不能仅依据本地 Worker 被取消就宣布服务器没有保存任何数据。验证时刻意让最后一块的确认迟到，覆盖断网、进程重启、重复调度和退出登录。

核对依据　[工作约束与退避](https://developer.android.com/develop/background-work/background-tasks/persistent/getting-started/define-work) · [唯一工作和取消](https://developer.android.com/develop/background-work/background-tasks/persistent/how-to/manage-work) · [后台任务选择](https://developer.android.com/develop/background-work/background-tasks) · [照片选择授权](https://developer.android.com/training/data-storage/shared/photo-picker) · [前台服务类型](https://developer.android.com/develop/background-work/services/fgs/service-types)

## 5. 新版本首屏更早出现，输入 ANR 反而增加，如何排查？

**题设**　新版本把三个初始化模块推迟到第一帧以后。数据显示冷启动 TTID 下降，但部分老设备第一次点击搜索常常长时间无反应。报告中的主线程栈有时停在 Binder，有时停在队列等待。

我会先确认样本可比性，按版本、设备能力、系统版本、冷暖启动和是否首次安装分组。核对具体 ANR 类型、前台窗口状态和时间。首帧指标与响应用户操作是两个目标。延迟初始化若一次性阻塞主线程，或者工作线程持有首次点击所需的资源，都可能导致响应变差。

设计三组对照。旧版保留原启动顺序。新版按当前策略执行。在同一新版上只改变可疑模块的初始化时机，记录从启动请求、第一帧、第一条输入到显示搜索框的时间。对比系统跟踪中的主线程运行与等待、Binder 对端、磁盘 I/O 和锁持有者。若启动时还没有可接收输入的窗口，需要检查窗口创建和焦点路径。

### 第一轮追问 · 某次主线程栈很空，是不是系统误报？

先看抓栈时刻是否晚于故障窗口。对照输入事件、线程状态、窗口和慢事务。若只拿到恢复后的截面，就把根因保留为待验证假设，不能从空闲栈直接推断没有发生超时。

### 第二轮追问 · 确认是延迟初始化抢锁，怎样修？

先区分搜索必需依赖和其他模块。把慢准备移到锁外，用短临界区发布结果。搜索依赖未准备好时要有明确的等待或降级界面，不能让主线程同步等后台任务。分别验证 TTID、TTFD、首次输入延迟、慢帧与业务结果。追踪上线效果时对照同类设备与相近使用路径，不用一次实验的平均值宣称故障消失。

核对依据　[ANR 诊断](https://developer.android.com/topic/performance/anrs/diagnose-and-fix-anrs) · [查找无响应线程](https://developer.android.com/topic/performance/anrs/find-unresponsive-thread) · [启动时间](https://developer.android.com/topic/performance/vitals/launch-time) · [系统跟踪](https://developer.android.com/topic/performance/tracing) · [Macrobenchmark](https://developer.android.com/topic/performance/benchmarking/macrobenchmark-overview)

## 6. 旧页面逐步从 XML 迁到 Compose，如何保留状态并支持回退？

**题设**　编辑器包含输入框、附件列表、保存按钮和导航。团队准备分批替换成 Compose，要求转屏不丢草稿、保存不重复、可切回旧页面。现有 Fragment 和 ViewModel 已在使用。

先冻结界面契约。定义可观察的屏幕状态，包含笔记标识、草稿修订号、当前输入、附件状态和保存结果。旧 View 与新组合都只从同一拥有者读取，通过同一个事件接口上报。草稿仓库负责持久化和并发版本。给功能切换规定生效边界，例如只在进入新页面时选择实现，避免用户输入途中无理由替换控件。

第一步只迁移无业务副作用的只读区域，确认布局、字体缩放、主题和无障碍语义。接着迁移交互项，由宿主保留唯一导航入口。Fragment 的 ComposeView 按视图生命周期释放，避免重复监听。最后迁移输入区域，单独处理光标、选区、输入法组合文本和未完成的异步校验。不能在每次数据刷新时无条件把用户输入重置为服务器旧值。

### 第一轮追问 · 旋转恰好发生在保存提交后，谁负责保证不再提交？

保存由事件处理路径发起，重组只反映当前状态。用稳定操作 ID 记录已经提交但未确认的工作。新界面重新观察状态，必要时查询结果。不要把进入组合当成再次保存的触发条件。已保存提示和真正提交分开去重。

### 第二轮追问 · 怎么知道可以扩大替换范围？

在两种实现上执行同一组业务测试，检查文字、选区、重复点击、离开返回、进程重建和撤销修改。再用相同路径对比帧耗时、输入延迟、旧视图残留和崩溃情况。切回旧界面时，它必须能读取同一份持久草稿，切换界面实现不要求回滚数据库。如果必须改数据格式，先做兼容读取和独立的迁移验证。

核对依据　[在 View 中使用 Compose](https://developer.android.com/develop/ui/compose/migrate/interoperability-apis/compose-in-views) · [副作用 API](https://developer.android.com/develop/ui/compose/side-effects) · [Compose 状态保存](https://developer.android.com/develop/ui/compose/state-saving) · [界面事件](https://developer.android.com/topic/architecture/ui-layer/events) · [测试基础](https://developer.android.com/training/testing/fundamentals)
