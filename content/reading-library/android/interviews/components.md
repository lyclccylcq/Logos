# 组件、授权与后台执行

## 1. Service 与线程有什么区别，同时 start 和 bind 后何时结束？

Service 是受系统管理的组件，线程是执行代码的载体。Service 即便运行在另一个进程，其生命周期回调默认也在那个进程的主线程。耗时计算或阻塞 I/O 必须交给合适的执行环境。绑定服务的业务方法还要看是在本地直接调用还是通过远端 Binder 调用。

用音乐播放举例。用户开始播放后需要离开界面仍继续听，控制页又需要绑定服务读取播放状态。服务第一次创建会收到 onCreate，启动请求触发 onStartCommand。多个客户端绑定同一接口时可以共享返回的 IBinder。仅仅退出控制页会解除绑定，不会自动撤销启动状态。

### 追问 · 如果先停止服务，页面还有一个自动创建式绑定呢？

结束启动状态后，仍有维持服务的绑定时，服务可以继续存活。最后一个绑定解除且没有启动状态后，系统才可正常销毁它。多个启动请求也不能简单配对成若干次 stop，较早请求完成时可用相应 startId 判断是否还有更新的请求。进程被回收则是另一条路径。真实媒体播放还应按平台要求处理媒体会话、前台服务类型和通知。

核对依据　[服务概述](https://developer.android.com/develop/background-work/services) · [绑定服务](https://developer.android.com/develop/background-work/services/bound-services) · [Service 返回值](https://developer.android.com/reference/android/app/Service) · [前台服务类型](https://developer.android.com/develop/background-work/services/fgs/service-types)

## 2. 上传日志，应该用协程、WorkManager、闹钟还是前台服务？

先问四件事。用户离开后是不是仍需完成，什么时候最迟开始，有无网络或充电约束，用户是否正在感知这项操作。

仅给当前页生成一份预览，页面消失便不再有价值，可以用界面作用域协程。用户确认后允许稍后在合适网络上传，适合将待处理项持久化，用 WorkManager 添加网络约束与退避策略。系统可以根据电量和资源情况安排执行，不能承诺精确秒数。

闹钟适合时间本身就是需求的场景，例如用户设定的提醒。精确闹钟还有相应权限和使用限制，它不提供大文件传输的完成保证。符合类型和启动条件、用户可感知且需要持续执行的操作，才考虑对应的前台服务或专用传输 API。不能因为担心进程退出就把普通同步全部提升到前台。

### 追问 · 三个页面同时安排同一附件，会不会上传三次？

可按账号与附件编号指定唯一工作名，按业务选择 KEEP 或替换策略，减少重复排队。这个策略管的是本地工作图。若服务端处理完成后响应丢失，工作仍可能重试。请求的去重标识、上传断点与最终确认还要单独设计。

核对依据　[持久任务调度](https://developer.android.com/develop/background-work/background-tasks/persistent) · [唯一工作和取消](https://developer.android.com/develop/background-work/background-tasks/persistent/how-to/manage-work) · [定时任务](https://developer.android.com/develop/background-work/services/alarms/schedule) · [前台服务启动限制](https://developer.android.com/develop/background-work/services/fgs/restrictions-bg-start)

## 3. 收到广播后开线程就返回，为什么偶尔漏处理？

系统知道的是接收器正在执行回调。onReceive 返回后，如果没有其他重要组件，进程的重要性可能降低。你在回调里启动的普通线程不会自动替你保留一次受系统管理的工作。进程一旦消失，尚未落盘的事件也会丢失。

短暂异步处理可用 goAsync 取得 PendingResult，并确保所有结束路径最终调用 finish。下面是示意片段，executor 是应用已管理的执行器，recordSmallEvent 只处理很小的本地记录。

```kotlin
val pending = goAsync()
try {
    executor.execute {
        try {
            recordSmallEvent()
        } finally {
            pending.finish()
        }
    }
} catch (e: RejectedExecutionException) {
    pending.finish()
    throw e
}
```

异步并没有取消广播时限。排队等待也消耗窗口。生产实现要记录提交失败并提供恢复策略，不能依靠抛出异常让系统重发。真正的长任务应转交适当的持久调度机制。

### 追问 · 为什么动态注册在 onStart，却只在 onDestroy 注销，旋转和切后台后容易乱？

可见期和实例寿命不同。每次重新进入可见期都可能再次注册。若只想在可见时响应，就在对应停止点注销。还应明确导出范围、来源权限和系统版本对隐式广播的限制。

核对依据　[广播机制与版本限制](https://developer.android.com/develop/background-work/background-tasks/broadcasts) · [接收器与 PendingResult](https://developer.android.com/reference/android/content/BroadcastReceiver) · [持久任务调度](https://developer.android.com/develop/background-work/background-tasks/persistent)

## 4. ContentProvider、ContentResolver 与 ContentObserver 如何协作？

假设另一个工具需要读取某个共享笔记的标题。提供方定义一套 content URI，authority 帮助系统找到提供者，路径表达集合或单项。调用方通过 ContentResolver 查询，只申请所需列。提供方解析 URI，核对访问权限和查询参数，在后台完成适当的读写并返回 Cursor。

ContentObserver 可以收到所观察数据变化的通知。提供方更新成功后调用 notifyChange，客户端收到通知后按照需要重新查询。通知只表示某处数据可能改变，不能当作每一条业务修改都严格送达的事件记录。

### 追问 · 同一个 Provider 里的查询一定串行吗？

不能这样假设。来自其他进程的调用可能并发进入。共享可变状态要有同步策略，关联写入用事务维护一致性。一次读取的 Cursor 应及时关闭，还要支持取消不再需要的查询。大文件可以通过受控的文件接口提供，避免把内容塞进一次跨进程消息。

若只需短暂分享一个导出文件，可使用配置受限路径的 FileProvider，向接收方授予指定 URI 的临时读取权限。通常无须为了一个文件开放整个数据提供者。

核对依据　[数据提供者](https://developer.android.com/guide/topics/providers/content-provider-basics) · [ContentProvider API](https://developer.android.com/reference/android/content/ContentProvider) · [FileProvider 文件授权](https://developer.android.com/reference/androidx/core/content/FileProvider)

## 5. 只选一张照片，如何设计授权和失败恢复？

把权限与用户动作绑定。用户点添加封面时，先判断系统照片选择器是否适合。只需要一张用户指定的图片，通常无需读取整个图库。使用 Activity Result API 注册选择回调，区分用户取消、返回不可读的 URI 和真正得到可打开资源三种结果。

展示小图可以在读取许可有效时按显示尺寸解码。若稍后还要在后台上传，检查来源是否支持持久访问授权。按需要保留和释放授权，或者在当前授权内把必要内容复制到受控私有目录，再把本地记录交给后台工作。不要把 URI 字符串当成永久有效的权限。

### 追问 · 用户拒绝后，为什么不能反复弹权限请求？

先保留其他功能，说明哪一步因何不可用，等用户主动重试或选择替代方案。确实需要运行时权限时，在每次执行敏感操作前重新检查，处理撤权和自动重置。仅凭一次 shouldShowRequestPermissionRationale 返回 false 不能断言用户永远拒绝，它也可能是首次请求之前的状态。

验证时覆盖首次选择、取消、进程重建、文件移除、授权撤销以及切换账号。附件权限属于一次资源访问，业务上还需确认当前账号拥有这条待上传记录。

核对依据　[照片选择器](https://developer.android.com/training/data-storage/shared/photo-picker) · [运行时权限](https://developer.android.com/training/permissions/requesting) · [缩小权限范围](https://developer.android.com/privacy-and-security/minimize-permission-requests) · [Activity Result API](https://developer.android.com/training/basics/intents/result)
