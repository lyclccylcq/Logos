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

## 延伸核对

- [系统照片选择器](https://developer.android.com/training/data-storage/shared/photo-picker)
- [内容提供程序基础](https://developer.android.com/guide/topics/providers/content-provider-basics)
- [服务概述](https://developer.android.com/develop/background-work/services)
- [广播机制与版本限制](https://developer.android.com/develop/background-work/background-tasks/broadcasts)
- [持久任务调度](https://developer.android.com/develop/background-work/background-tasks/persistent)
