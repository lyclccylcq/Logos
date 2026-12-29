# Binder 跨进程通信

## 基本原理

Binder 是 Android 的进程间通信机制。不同进程有各自的地址空间，Binder 让客户端通过本地代理调用另一个进程中的服务。普通参数按约定写入 Parcel 并在接收端还原，Binder 对象则可以通过引用跨进程使用。

## 建立连接和调用

1. 用 AIDL 等方式定义双方共享的接口。服务端实现 `Stub`，在 `onBind` 返回对应的 `IBinder`。
2. 客户端用显式 Intent 调用 `bindService`。绑定是异步的，等待 `onServiceConnected` 回调后再用生成的 `Stub.asInterface(binder)` 获取接口。
3. 调用代理方法，参数被封装并送到服务端执行。跨进程的同步调用会等待处理和返回，耗时接口应避开主线程。
4. 用完解除绑定。服务进程可能退出，处理连接丢失和 `RemoteException` 时清理旧引用，按需要重新连接。

## 控制传输与等待

同进程调用可能直接走本地实现，跨进程调用则需要传输和调度。服务端可能同时收到多个 Binder 线程的请求，共享状态应按并发访问设计。大量数据可通过获准访问的 URI 或文件描述符传递。

分析启动耗时时，区分系统发起启动、Zygote 派生进程、应用初始化和真正的方法执行，避免把整段等待都算成 IPC 传输。

## 延伸核对

- [Binder 概述](https://source.android.com/docs/core/architecture/ipc/binder-overview)
- [Binder 线程模型](https://source.android.com/docs/core/architecture/ipc/binder-threading)
- [AIDL 通信](https://developer.android.com/develop/background-work/services/aidl)
- [事务大小限制](https://developer.android.com/reference/android/os/TransactionTooLargeException)
- [Zygote 进程](https://source.android.com/docs/core/runtime/zygote)
