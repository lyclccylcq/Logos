# 页面的创建、返回与恢复

## 1. Activity 已经 onPause，用户还看得见它吗？

要把可见、可交互和拥有窗口焦点拆开。假设 A 打开正常不透明的 B。在传统单窗口的常见路径中，A 先暂停，B 完成创建、开始和恢复，A 完全不可见后停止。若 B 是半透明的 Activity，A 仍可见，可能只走到暂停。若只是 A 自己弹出一个 Dialog，Activity 本身未必暂停。

多窗口下可能同时存在处于 RESUMED 的页面，抢占独占资源时不能只根据一次 onResume 判断唯一所有权。按使用目的选择回调。只要用户可见就应更新的比分牌，可以在 STARTED 时订阅，低于该状态时停止。与窗口焦点有关的工作还应观察对应的焦点变化。

### 追问 · 用户点击了 Home，是否应该在 onPause 把整份草稿写完？

不应把大量持久化工作推迟到这个回调。暂停通常在主线程，它的耗时还可能影响下一个页面的进入。让编辑过程持续产生可恢复的草稿，保存结果与失败都可观察。离开时再安排必要的收尾，并正确区分主动放弃与暂时切换。

核对依据　[Activity 生命周期](https://developer.android.com/guide/components/activities/activity-lifecycle) · [Activity 回调契约](https://developer.android.com/reference/android/app/Activity) · [生命周期感知的收集](https://developer.android.com/topic/libraries/architecture/coroutines)

## 2. 旋转和进程死亡后，ViewModel 与 SavedStateHandle 各能恢复什么？

先问所指的是同一任务还是新打开的一次操作。以详情编辑页为例，ViewModel 存在于某个 ViewModelStoreOwner 的作用域。常规配置变更时旧 Activity 被替换，但系统和库可以保留这份存储，同一作用域与键能取回原 ViewModel。进程被回收后，旧对象不复存在。

| 状态 | 常规旋转 | 进程回收后从已保存任务恢复 | 主动结束后新开 |
| --- | --- | --- | --- |
| Activity 普通字段 | 重新初始化 | 重新初始化 | 重新初始化 |
| 同一作用域的 ViewModel 实例 | 通常保留 | 新建 | 新建 |
| 上次保存的轻量参数 | 可恢复 | 取决于保存是否发生、任务是否仍在 | 不应依赖 |
| 已提交的本地草稿 | 重读 | 重读 | 重读 |

SavedStateHandle 可以在重建时向新 ViewModel 提供保存过的编号、查询词等参数。它无法保存网络连接、协程或整棵视图。保存后才发生的修改未必进入恢复快照。

### 追问 · 恢复时先显示旧值还是直接发网络请求？

先凭账号与记录编号确认本地是否有可展示的草稿。若有未提交修改，不能让远端旧版本直接覆盖。可以先显示本地版本并标出同步状态，再根据版本比较、用户选择或合并策略处理冲突。

核对依据　[保存界面状态](https://developer.android.com/topic/libraries/architecture/saving-states) · [保存状态模块](https://developer.android.com/topic/libraries/architecture/viewmodel/viewmodel-savedstate) · [ViewModel 作用域](https://developer.android.com/topic/libraries/architecture/viewmodel)

## 3. 如何验证进程重建，为什么只旋转屏幕不够？

把“同一页面重建”和“同一任务换了进程”做成两组实验。在测试环境给每个进程启动、页面实例和 ViewModel 分配临时标识，只记录测试编号。输入同样的查询并让页面进入可恢复状态。

第一组用 ActivityScenario.recreate 或触发会重建页面的配置变化。期望看到新页面实例、同一个进程，同一作用域的 ViewModel 一般仍在。它能暴露把值仅放在页面字段里的问题，无法验证真正从磁盘和保存状态恢复。

第二组在独立测试设备上先按 Home，让测试应用进入后台且任务仍在。用系统提供的后台进程终止操作，例如对测试包执行 `adb shell am kill com.example.notes`。确认原进程确实消失，再从最近任务返回。验证新进程和新 ViewModel 能凭恢复参数找回同一份草稿。若系统仍认为进程活跃，命令可能没有结束进程，不能把这次测试算成通过。

### 追问 · 用“强制停止”或打开“不保留活动”替代行不行？

前者会改变应用的停止和任务状态，后者主要强化页面销毁。两者可以补充其他边界，不能代替检查进程已换、任务仍可恢复的实验。还要覆盖主动返回后新开编辑页不应复活已放弃草稿的情况。

核对依据　[ActivityScenario.recreate](https://developer.android.com/reference/androidx/test/core/app/ActivityScenario) · [Activity Manager 命令](https://developer.android.com/tools/adb) · [保存界面状态](https://developer.android.com/topic/libraries/architecture/saving-states)

## 4. 已有 A、B、C，再打开 B，按返回会去哪？

把栈底写在左边，初始为 `[A, B₁, C]`。假设仍在同一任务，没有文档模式和额外亲和性配置。下标只表示实例身份。

| 请求方式 | 请求后可能的栈 | 再返回 |
| --- | --- | --- |
| standard | A、B₁、C、B₂ | C |
| singleTop | A、B₁、C、B₂ | C |
| standard 配合 CLEAR_TOP | A、B₂ | A |
| CLEAR_TOP 加 SINGLE_TOP | A、B₁，旧 B 接收新 Intent | A |

第二行的关键是 C 位于栈顶。singleTop 不能隔着 C 复用 B。第三行会清除 B 之上的页面，标准启动模式的旧 B 本身也会被替换。第四行允许把新请求交回已有实例。若涉及其他任务，必须重新考虑任务选择，不能直接套这张表。

### 追问 · 为何从通知打开了第 9 条笔记，仍显示第 7 条？

可能复用了旧实例，但代码只在 onCreate 消费参数。让 onCreate 与 onNewIntent 调用同一个解析函数，按需更新 Activity 保存的 Intent，并在目标编号改变时切换订阅、清理旧请求。最后检查系统返回的任务路径符合用户预期。

核对依据　[任务与返回栈](https://developer.android.com/guide/components/activities/tasks-and-back-stack) · [Activity 回调契约](https://developer.android.com/reference/android/app/Activity)

## 5. 外部链接进详情页，过滤器匹配后还要检查什么？

过滤器匹配只解决能否路由。自定义 scheme 可以被多个应用声明。HTTPS App Links 通过站点与应用的关联减少归属歧义。二者都不能替代业务授权。

例如入口接受某个已验证域名下的笔记链接。解析 URI 后，按约定分别检查协议、精确主机、路径段和参数。把编号转成允许范围的值，拒绝不满足格式的请求。登录完成之前只保留必要的导航目标。最终由数据层在当前账号下确认有权查看该记录。来源于通知、浏览器或其他应用的参数都按外部输入处理。

### 追问 · 用户从浏览器点开后，按返回和点应用内向上按钮应该一致吗？

应先确定这次请求是否开启独立任务，以及产品希望回到哪个上下文。系统返回沿实际历史退回，可能回到浏览器。应用内向上通常沿信息层级回到列表。分别测试应用未启动、列表已在前台、已有另一条详情和需要重新登录四种情况，确认既不会堆积重复页面，也不会展示旧账号数据。

核对依据　[Intent 与过滤器](https://developer.android.com/guide/components/intents-filters) · [验证 App Links](https://developer.android.com/training/app-links/verify-applinks) · [深层链接导航](https://developer.android.com/guide/navigation/design/deep-link) · [应用安全清单](https://developer.android.com/privacy-and-security/security-tips)

## 6. Fragment 返回后收到两次数据，为什么可能只创建过一个实例？

Fragment 实例与它的视图各有生命周期。一次 replace 加入返回栈后，旧 Fragment 可能仍留在管理器里，旧 View 已走完 onDestroyView。返回时又创建一棵新 View。如果每次 onViewCreated 都以 Fragment 本身为观察者的所有者，新观察者可能与尚未清理的旧观察者重复存在。

对于只用来渲染控件的数据，把订阅绑定给视图所有者。下面是 Fragment 的局部实现，省略布局和字段定义。

```kotlin
override fun onViewCreated(view: View, state: Bundle?) {
    super.onViewCreated(view, state)
    val owner = viewLifecycleOwner
    owner.lifecycleScope.launch {
        owner.repeatOnLifecycle(Lifecycle.State.STARTED) {
            viewModel.uiState.collect { value -> render(value) }
        }
    }
}
```

这会在视图离开 STARTED 时停止收集，并在该视图销毁时取消外层任务。若有可空 binding 字段，也在 onDestroyView 解除引用。长期业务工作由自己的作用域管理。

### 追问 · 每次返回都会收到当前值，这一定是泄漏吗？

不一定。StateFlow 重新订阅会提供当前状态。记录视图实例、订阅开始与取消时间，区分一个新订阅收到一次当前值和两个活跃订阅同时写界面。把重复支付、重复导航这样的动作与可重复渲染的状态分开处理。

核对依据　[Fragment 生命周期](https://developer.android.com/guide/fragments/lifecycle) · [Fragment 事务](https://developer.android.com/guide/fragments/transactions) · [可重复的生命周期订阅](https://developer.android.com/topic/libraries/architecture/coroutines)
