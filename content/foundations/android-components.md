# Android 组件、权限与后台任务

## 基本原理

Android 组件负责不同的系统入口。开始一项操作时，先判断是否需要界面、谁能发起请求、任务在离开页面后是否还要继续。

## 常用组件

| 类型 | 如何使用 |
| --- | --- |
| Activity | 用 `Intent` 和 `startActivity` 打开界面 |
| Service | 启动服务或用 `bindService` 建立连接，耗时工作仍需安排到合适线程 |
| BroadcastReceiver | 在 `onReceive` 处理事件，尽快返回，长期工作另行调度 |
| ContentProvider | 以 URI 提供数据，由调用方通过 `ContentResolver` 查询或打开 |

## 读取文件与安排后台任务

只需要用户选中的图片时，可使用系统照片选择器。拿到 URI 后在授权范围内调用 `contentResolver.openInputStream(uri)`，用完关闭流。延迟读取前先检查授权是否仍有效，按来源支持的方式保留授权或保存获准的副本。

页面内操作可以绑定生命周期。需要在条件满足后可靠执行、允许延迟的任务，可用 WorkManager 创建工作请求、设置网络等约束后调用 `enqueue`。失败重试时要避免重复写入。

持续且用户可感知的任务需按适用系统版本核对前台服务类型、启动限制和通知要求。Service 本身不会自动创建工作线程。

## 页面真的启动了吗

在练习工程点预览，沿 NotesActivity 发出显式请求、清单找到 PreviewActivity、页面读取 text、用户确认、原页面回调这五个点追一遍。目标只向应用内提供，清单将 exported 设为 false。是否允许外部启动与打开后能读哪些记录要分开判断。

同一个应用签名可以用于系统检查更新关系或签名级权限，不能代替应用内的记录归属校验。选择一张照片时尽量只授予所需对象和操作的权限。无法持续获得读取授权时，提示重新选择，或在授权允许时先复制到应用私有目录。

## 提供数据也要说明变化

ContentProvider 暴露受控的内容 URI。调用方可通过 ContentResolver 查询所需列，逐行读 Cursor，读取结束后关闭。提供方改变数据后发送变更通知，观察者收到通知再查最新数据。通知本身不一定带着完整的新值。

假设读者只获准读编号 7，收到“列表有变更”的通知。下一次查询仍按原来的授权范围执行。取消观察要跟随使用者的寿命，避免页面关闭后继续收通知。

## 收到通知后重查一次

打开 notes-android 的 TitleProvider.kt 和设备测试 TitleTest。练习只在调试包里建立一条临时记录，编号 7，仅接受 title 这一列。编辑器里保存的笔记不参与这个实验。按 README 运行设备测试。

1. 先写 A。用 `ContentResolver.query` 取得结果表，移到第一行，读出字符串并关表。把读到的值记成 before。
2. 给同一条地址注册观察者，写入 B。等到通知后，先看 before，仍然是 A。通知里标明了变化的地址，已经取出的字符串不会自动改写。
3. 按该地址重查，读到 B。再分别请求 8 号和 memo 列，两次都应被拒绝。最后注销观察并复原测试数据。

本例把调用者和提供者放在同一个调试应用，演练的是查询边界和变更通知。跨应用文件分享还要另外核实接收方、授权的 URI 和读写范围。

[内容解析器](https://developer.android.com/reference/android/content/ContentResolver) · [权限的保护级别](https://developer.android.com/guide/topics/manifest/permission-element)

## 给四道门分别找证据

把“能更新”“能打开”“能读文件”“能读账号的笔记”分开。Android 通常为不同应用分配不同的 Linux 用户身份，内核沙箱隔离私有数据。安装更新要符合应用标识、版本、签名等规则。合法轮换签名也要按目标平台和分发渠道支持的升级路径处理。使用 Play 应用签名时，上传用的密钥与分发安装包所用的签名密钥可以不同。

在笔记工程中找 applicationId 和 versionCode，再看清单的 exported。桌面能进入 NotesActivity，普通外部应用不能直接启动未导出的 PreviewActivity。入口能被调用也要检查参数和操作权限。只分享一个文件可用受控内容 URI 并按需临时授权，不能把整个私有目录当成公开资源。

最后做反例。账号甲退出，账号乙在同一装置登录，应用的签名和沙箱都没变。若只拿笔记编号 7 去查，仍可能把甲的记录交给乙。同步与缓存必须按账号隔离，服务端也要查请求者和记录的归属。练习应用只有虚构的单用户，这一步用纸面推演。

[应用沙箱](https://source.android.com/docs/security/app-sandbox) · [更新和应用签名](https://developer.android.com/studio/publish/app-signing) · [文件分享](https://developer.android.com/training/secure-file-sharing)

## 延伸核对

- [系统照片选择器](https://developer.android.com/training/data-storage/shared/photo-picker)
- [内容提供程序基础](https://developer.android.com/guide/topics/providers/content-provider-basics)
- [服务概述](https://developer.android.com/develop/background-work/services)
- [广播机制与版本限制](https://developer.android.com/develop/background-work/background-tasks/broadcasts)
- [持久任务调度](https://developer.android.com/develop/background-work/background-tasks/persistent)
