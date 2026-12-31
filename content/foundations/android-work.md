# 后台工作交给谁，何时算完成

## 基本原理

Service 是应用组件。启动状态和客户端绑定关系共同影响它的寿命。系统执行组件回调时通常仍在所属进程主线程上，耗时操作要另行调度。把工作放进服务也不能保证进程永远不被终止。

## 把启动和绑定分两列

假定环境允许启动。甲 startService，乙 bindService。此时“已启动”为是，绑定数为 1。乙解绑后是、0，仍有启动状态。收到合适的停止请求后变成否、0，才不再因这两项需要存活。反过来先停止启动状态，还有绑定者时仍可继续服务。

只在页面可见时连接的能力可按页面寿命绑定。长期且用户能感知的操作需核对当前系统对前台服务类型、权限、启动时机和通知的限制。无需马上完成、但退出后仍要执行的工作另选持久调度。

## 画一条可重试的上传

先将允许上传且已去敏的测试记录和操作号写入本地。为 WorkManager 构造需要网络的工作请求并入队。执行前检查记录是否仍有效。成功并收到对应确认后才标记完成。临时断网时退避重试，明确不可修复的输入错误则记录失败，不做无限重试。

设服务器已收 U7，但客户端没来得及写完成标记就退出。恢复后仍带 U7 提交，服务器识别同一操作并返回原结果。系统会考虑约束和调度策略，不能保证精确到某一秒。用户强制停止、卸载和普通后台回收也要分开测试。

## 把等待、重试和最终失败分开验证

按 notes-android 的 README 运行设备测试 UploadTest。这里用 WorkManager 2.10.5 的测试工具控制条件，用内存里的虚构柜台接收操作号。没有真实上传。先在纸上画出两列，一列记录每次发送，一列记录已经受理的唯一编号。

| 实验 | 如何改变条件 | 检查 |
| --- | --- | --- |
| 等待网络 | 先入队，再让测试驱动报告约束满足 | 状态从 ENQUEUED 到 SUCCEEDED，发送从零次变一次 |
| 第一张回执丢失 | 建立两个工作实例，尝试序号依次给 0、1 | 第一次要求重试，第二次成功。两次都是 U7，只受理一笔 |
| 操作号遗漏 | 不提供 op | 直接失败，柜台一次也没收到 |

第一项把工作真正放进测试调度器。后两项直接调用工作函数，顺序由测试给定，没有等待系统退避，也没有覆盖重启。把第二次请求的编号换成 U8，柜台会当作另一笔。真实服务要持久保存操作号和结果，同时核对主体与参数，不能只靠进程里的集合。

[测试调度与约束](https://developer.android.com/develop/background-work/background-tasks/testing/persistent/integration-testing) · [单独测试 Worker](https://developer.android.com/develop/background-work/background-tasks/testing/persistent/worker-impl)

## 广播回调为什么会漏事

动态注册的广播接收器应在匹配的作用域注销。清单接收还受系统版本和广播类型限制。收到事件时 onReceive 应快速返回。单独启动线程后返回，进程可能不再受这次接收保护。goAsync 也只有有限的处理窗口，完成时需及时 finish。长期工作尽快交给合适的调度机制。

普通广播接收者之间不应依赖先后。需要按序传递结果时有有序广播，但也要考虑系统版本、作用域和优先级规则。不能把它当作可靠的跨应用工作队列。

历史项目里的 LocalBroadcastManager 已弃用。它在本进程里登记接收者、查找匹配对象并分发事件。另一个进程有自己的内存和登记表，即使写了相同的事件名也收不到。简单页面状态可直接观察共享状态，跨进程应使用明确的 IPC 接口和授权，不能依赖进程内的事件分发。

## 旧式串行服务和定时提醒

旧式 IntentService 在工作线程依次处理送来的 Intent，处理完成后可以自行停止。它已经弃用，后台启动也受系统限制。把可延期、需要恢复的上传交给持久任务，把离开即取消的工作交给合适作用域。用户要求某个时刻响铃，才进一步核对闹钟类型、系统版本和精确闹钟的权限或限制。

[IntentService](https://developer.android.com/reference/android/app/IntentService) · [闹钟的限制](https://developer.android.com/develop/background-work/services/alarms/schedule)

## 延伸核对

[绑定服务](https://developer.android.com/develop/background-work/services/bound-services) · [持久任务](https://developer.android.com/develop/background-work/background-tasks/persistent) · [广播](https://developer.android.com/develop/background-work/background-tasks/broadcasts) · [本地广播状态](https://developer.android.com/jetpack/androidx/releases/localbroadcastmanager)
