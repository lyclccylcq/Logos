# Jetpack 架构与真实项目数据流

## 1. 面试里说“用了 MVVM”，还需要把哪些关系讲清楚？

从一次点击讲起。用户在笔记列表点收藏。界面发送 noteId 和目标状态。ViewModel 接收意图，调用仓库或用例。仓库协调本地事务和远端同步。界面持续观察屏幕状态，数据显示已收藏或者明确标出失败。仅画三个方框，还看不出哪一层决定重试、谁处理冲突，或者旋转时会不会重复提交。

| 责任 | 适合的归属 | 可验证结果 |
| --- | --- | --- |
| 展示文案、转发按钮动作 | 页面或可组合组件 | 传入固定状态可以确定显示 |
| 聚合筛选条件、内容和加载状态 | 屏幕状态持有者 | 输入事件可以推导下一状态 |
| 多来源读写、缓存和同步规则 | 数据仓库 | 断网重试仍保持数据一致 |
| 多处复用的跨仓库规则 | 按需引入用例 | 可独立验证业务条件 |

### 追问 · Presenter 和 ViewModel 最重要的差别是类名吗？

看实际依赖关系。传统 Presenter 常持有一个界面接口并发出显示命令，需要处理视图附着与分离。状态驱动的 ViewModel 暴露可观察状态，新界面可从当前值重建。若 ViewModel 长期持有旧 Activity 或把全部工作变成一次性命令，即使名称正确也没解决原问题。

核对依据　[应用架构指南](https://developer.android.com/topic/architecture) · [架构实践建议](https://developer.android.com/topic/architecture/recommendations) · [ViewModel 作用域](https://developer.android.com/topic/libraries/architecture/viewmodel)

## 2. 加载中、空数据、刷新失败能不能只用一个布尔值？

先写出用户能同时看到什么。第一次加载没有任何可用内容，整个页面可以显示占位。已经有内容时下拉刷新，旧列表仍应可读，顶部出现刷新进度。刷新失败时，旧列表与错误提示可以同时存在。用一个 isLoading 无法表达这三个差异。

```kotlin
sealed interface Feed {
    data object Initial : Feed
    data class Failed(val reason: String) : Feed
    data class Content(
        val rows: List<NoteRow>,
        val refresh: Refresh = Refresh.Idle
    ) : Feed
}

sealed interface Refresh {
    data object Idle : Refresh
    data object Running : Refresh
    data class Error(val reason: String) : Refresh
}
```

这个示例采用支持 data object 的 Kotlin 版本，NoteRow 代表一条不可变展示记录。Content(emptyList()) 表示成功取得的空结果，Failed 表示缺少可展示数据时的失败。在 Content 里用互斥的子状态表达一次刷新，就不会出现刷新仍在运行、同时已宣告这次刷新失败的矛盾。

### 追问 · 两个刷新并发，老请求先结束怎么办？

为每个请求保留代次，只允许仍有效的请求改变当前刷新标志。数据结果是否可写回还需独立判断记录版本。把所有转换集中到同一个串行处理入口，或使用原子更新并保证转换不包含重复执行会有后果的副作用。

核对依据　[界面状态的产生](https://developer.android.com/topic/architecture/ui-layer/state-production) · [StateFlow 契约](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/-state-flow/) · [界面事件](https://developer.android.com/topic/architecture/ui-layer/events)

## 3. Now in Android 为什么要等两条流，先到的新闻能不能先展示？

示例中的新闻内容和用户偏好来自不同来源。新闻表有标题与主题，用户资料决定收藏、关注等显示信息。单独拿到一行新闻，还不能确定这一行对当前用户应该显示的所有标志。文章中的用例把两路输入合起来，ViewModel 再转换为屏幕状态。

假设新闻流先给出 [7, 9]，收藏流一直没有任何发射。combine 还缺少第二份输入，不会下发完整结果。若收藏流明确给出空集合，就能算出两行都未收藏。如果错误地把“偏好读取失败”改写成空集合，界面会暂时告诉用户收藏全没了。

### 追问 · 产品要求立刻可读，如何缩短等待又不显示错误？

可以显式增加“收藏状态尚未加载”的行状态。先显示文字、隐藏或暂时禁用收藏操作，等当前账号的偏好就绪再显示标志。还可利用有来源和版本的本地快照。测试最少覆盖新闻先到、偏好先到、偏好为空、偏好失败和账号切换。对比用户第一次能阅读内容的时刻和标志完全就绪的时刻。

注意 combine 关心最新组合，不承诺重放所有瞬时排列。若业务要求审计每一笔操作，就不能依赖界面渲染次数作为操作日志。

核对依据　[combine](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/combine.html) · [界面状态的产生](https://developer.android.com/topic/architecture/ui-layer/state-production) · [离线优先架构](https://developer.android.com/topic/architecture/data-layer/offline-first)

## 4. 仓库已经暴露 Flow，还需要显式 refresh 吗？

观察和刷新分别回答两个问题。observeNotes 告诉调用者本地目前有什么以及以后怎么变，refresh 表达希望与远端对齐的操作。它们可以有不同的寿命和错误通路。若每个订阅者开始收集都隐式刷新，多窗口和配置重建可能导致重复请求。

以下为仓库接口的例子，AccountId 与 Note 是项目中的领域类型。

```kotlin
interface NotesRepository {
    fun observeNotes(account: AccountId): Flow<List<Note>>
    suspend fun refresh(account: AccountId)
    suspend fun setSaved(account: AccountId, id: Long, desired: Boolean)
}
```

界面订阅当前账号的本地结果。刷新操作拉取远端变化，完成有版本检查的本地事务。数据流重新发出当前内容。即使网络刷新失败，原有订阅仍然能展示本地数据。若由持久工作执行刷新，接口还需区分“已提交工作”和“已完成同步”。

### 追问 · 页面退出后 refresh 是否继续？

若它只服务这次预览，跟随屏幕作用域结束即可。若它承载用户已经确认的跨会话写入，先持久化再由更适合的所有者执行。不能靠把工作悄悄交给全局协程来承诺可靠性。

核对依据　[数据层](https://developer.android.com/topic/architecture/data-layer) · [离线优先架构](https://developer.android.com/topic/architecture/data-layer/offline-first) · [Android 协程实践](https://developer.android.com/kotlin/coroutines/coroutines-best-practices)

## 5. 依赖注入到底消除了哪种耦合，为什么还要给对象划作用域？

假设 ViewModel 自己创建数据库、网络客户端和带系统时间的重试策略。一次普通单元测试就必须搭起所有依赖，也很难稳定制造“第二次请求超时”的分支。把仓库、调度器和时钟通过构造参数传进来，使用者只需要知道可调用的契约。生产组装与测试组装可以不同。

作用域回答何时创建、由谁保留、什么时候释放。应用级数据库可在多个页面间复用。当前账号的缓存要能随退出登录清除或隔离。一次编辑会话的未提交选择则可以跟随相应导航条目。把短寿命页面传进长寿命仓库，即使用了依赖注入框架，同样可能泄漏。

### 追问 · 只有一个实现也要抽接口吗？

不必机械增加层数。先看替换是否有价值，是否隔离了外部系统、可变时间、复杂数据源或昂贵操作。纯粹对数值排序的无状态函数直接调用通常更简单。对需要控制响应顺序的真实网络边界，即使只有一个生产实现，提供一个能手动交付结果的测试实现也很有价值。

核对依据　[依赖注入](https://developer.android.com/training/dependency-injection) · [测试替身](https://developer.android.com/training/testing/fundamentals/test-doubles) · [领域层](https://developer.android.com/topic/architecture/domain-layer)

## 6. 收藏成功提示应该是一次事件，还是界面状态的一部分？

先确定丢失和重复分别有什么后果。按钮被点击是输入事件，收藏已成功是业务事实。业务事实应反映在可恢复的数据和界面状态中。轻量反馈可以容忍错过，但要求用户确认的重要提示不能只在无人订阅时发送一次。

一种设计是在屏幕状态里保留待展示消息的 ID、类型和所需参数。界面处于合适生命周期时显示，完成后把已处理的 ID 返回给状态持有者。处理结果只移除同一个 ID，避免较早回调把较新的提示清掉。若有多条要保留，显式表示队列和优先级。

### 追问 · 旋转发生在提示已展示、确认尚未写入之间，能保证只显示一次吗？

界面展示和持久确认通常不能原子提交。先确认可能丢展示，后确认可能重复。根据产品语义选择可接受的偏差。对重要操作，以稳定业务 ID 让重复处理无额外后果，提示只是结果的表现，不应在重新渲染时再次发出业务请求。可以在展示前、展示中和确认后分别触发重建，检查实际承诺。

核对依据　[界面事件](https://developer.android.com/topic/architecture/ui-layer/events) · [界面状态的产生](https://developer.android.com/topic/architecture/ui-layer/state-production) · [SharedFlow 契约](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/-shared-flow/)

## 7. 面试官要你从项目里找三个设计模式，怎样证明它们真的起作用？

先说要隔离的变化，再说角色和调用过程。以笔记应用为例，服务端可能改变请求头、界面可能切换列表布局、收藏状态可能在其他页面变化。这三件事由不同对象负责，给它们统一套上“用过 MVVM”并不能解释细节。

| 具体变化 | 一次真实调用中的角色 | 应能验证的行为 |
| --- | --- | --- |
| 为请求附上应用版本 | OkHttp 拦截器接收请求，在合适位置修改请求，并把它交给后续处理者 | 模拟服务收到预期标记，异常正常返回上层 |
| 增加一种笔记行样式 | Adapter 把展示数据转换为列表容器需要的视图和绑定操作 | 同一视图复用后没有前一行残留的图片、点击对象或选中态 |
| 收藏状态变化 | 仓库暴露数据流，页面只按生命周期观察并渲染当前值 | 停止后不继续更新旧视图，回来后显示最新值 |

第一种接近责任链，第二种体现适配器，第三种有观察者关系。真实库还有缓存、调度、背压、生命周期等约束，仅凭模式名称推不出它们的行为。例如一个请求可以因命中缓存而完全没有网络交换。统计应用请求和统计实际网络交换时，拦截器位置就不能随意互换。

### 追问 · 项目里所有页面都继承 BaseActivity，能直接称作抽象工厂吗？

继承只能说明类型关系或复用方式。要证明抽象工厂，需要指出创建一组相关对象的接口、具体实现和使用这些对象的调用者。假设手机与平板分别需要成套导航控件和详情容器，客户端依赖统一的创建接口，才有讨论这种模式的具体依据。没有成套变化时，直接注入所需组件通常更容易测试。

核对依据　[OkHttp 拦截器](https://github.com/lysine-dev/okhttp/blob/parent-5.1.0/docs/features/interceptors.md) · [RecyclerView.Adapter](https://developer.android.com/reference/androidx/recyclerview/widget/RecyclerView.Adapter) · [生命周期与协程](https://developer.android.com/topic/libraries/architecture/coroutines)
