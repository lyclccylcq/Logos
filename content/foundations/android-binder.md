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

## 画出双方和等待点

| 时刻 | 客户端 | 服务端 |
| --- | --- | --- |
| 1 | 发起 bindService，暂时没有可调用接口 | 系统安排创建或复用服务 |
| 2 | 绑定完成，回调获得 IBinder | onBind 提供接口 |
| 3 | 通过接口调用，跨进程时由代理编码参数 | Stub 分派到实现，计算并返回 |
| 4 | 不再使用时主动解绑，异常断开时让旧引用失效 | 按启动和绑定状态决定后续寿命 |

AIDL 是描述接口和可传参数的定义方式。生成的 asInterface 在满足本地接口条件时可以返回本地实现，远端调用则走代理和 Binder。跨进程通常在服务的 Binder 线程池接收调用，本地调用可直接使用调用线程，不能假设自动切出主线程。

## 改用编号后还要检查什么

Parcel 用于封送可传输的数据。大图片可能耗尽共享的事务缓冲空间，一次只传必要字段、受控 URI 或标识，让接收端按权限分段读取。文件描述符和 Binder 引用也有专门的传递语义，不能一概当成普通对象深拷贝。

甲持锁同步调用乙，乙同步回调时又需要甲持有的资源，可能形成等待环。画出“线程等哪把锁、持有者又在等谁”。尽量不要持锁跨进程调用，缩小临界区，对断开、超时与迟到结果分别处理。

[AIDL 与调用线程](https://developer.android.com/develop/background-work/services/aidl) · [大事务限制](https://developer.android.com/reference/android/os/TransactionTooLargeException)

## 跨进程后还有同一个对象吗

普通应用绑定服务，经过系统安排连接，回调拿到句柄。平台服务还可能通过系统服务目录找到相应接口。远端 Binder 代理把交易交给内核传递。把普通数据放进 Parcel 时，接收端按协议重建自己的值，不应依赖原对象地址或可变字段自动共享。

Parcelable 让类型按 Android 的接口写入和读取 Parcel。Java Serializable 依赖 Java 对象序列化机制。两者都不能消除大数据跨进程的成本，Android 的 Parcel 也不适合作为长期文件格式。详情页通常传 ID，按当前账号重新查询。若必须显示点击时快照，才考虑受控的小字段。传输机制的内核拷贝与业务对象编码是两个不同层次。

[Parcel 的用途](https://developer.android.com/reference/android/os/Parcel) · [Binder 概览](https://source.android.com/docs/core/architecture/ipc/binder-overview)

## 先找服务，再发两次调用

把服务名、客户端引用和服务端实体分开。以通过系统目录发布的服务为例，有权限的服务把名字与 Binder 接口注册到服务管理器。获准的客户端查询名字获得引用，再通过代理发起方法调用。目录协助找到对象，通常不为之后每次业务调用转发参数。普通应用绑定自己的服务时则从连接回调取得接口。

想象客户端甲和乙都找到了同一服务。内核管理服务端的 Binder 节点和其他进程持有的引用。每个进程里的句柄各有含义，不应抄下甲的整数当成乙的凭据。远端代理提交事务，驱动按引用找到目标，接收侧线程和 Stub 分派到实现。服务要针对具体调用校验身份和操作权限。

把实现放回同一进程，asInterface 若可取得匹配的本地接口，就直接调用。现在故意把工作加长，主线程仍会被同步调用拖住。单凭接口名，推不出存在跨进程传输，也推不出工作一定在后台。

[服务目录的注册与查询实现](https://android.googlesource.com/platform/frameworks/native/+/main/cmds/servicemanager/ServiceManager.cpp) · [Binder 的代理与节点](https://source.android.com/docs/core/architecture/ipc/binder-overview)

## 去程、回程和对象身份分开看

假设服务的方法只是把收到的两个字节原样返回。先问客户端拿到的接口是本地实现还是代理，再决定是否要画下面的跨进程路径。

1. 客户端调用代理。代理把接口标识、方法对应的事务编号和参数等交给 Binder。普通字节数组在本例中会写入 Parcel。可以把 Parcel 理解成这一次传输用的容器。
2. 内核驱动按目标引用找到接收进程和对应节点，安排接收缓冲区，把这次事务的内容送过去。接收进程能读取映射在自己地址空间里的缓冲区，不等于双方从此共用同一个 Java 数组。
3. 服务进程中的接收线程把调用交给 Stub 分派。这里的生成代码从请求中读出一个字节数组，调用实现，再把结果写进回复。
4. 客户端同步等待，回程也有传输和读取。生成的代理从回复里读出返回数组。请求和回复分两次看。

说“一次拷贝”前，先限定统计范围。例如只数某一方向上驱动把事务数据送入目标缓冲区的过程。两端的编码、重建、复制数组和回程都可能增加工作。不同接口、数据类型和实现路径也会不同。不能据此给所有 Binder 调用或其他通信方式排一个固定速度顺序。

[Binder 调用过程](https://source.android.com/docs/core/architecture/ipc/binder-overview) · [不同传输路径的拷贝说明](https://source.android.com/docs/core/architecture/hidl/binder-ipc) · [Parcel](https://developer.android.com/reference/android/os/Parcel)

## 改返回数组，谁的第一个数也变了

先运行主工程的 `gradle :app:assembleDebug :app:assembleDebugAndroidTest`，再按 README 的设备测试步骤在专用练习模拟器运行 BinderTest。第一条命令只生成两个安装包。测试用的两个服务都在 debug 下，不对其他应用开放。只有 RemoteProbe 在清单里指定了 `:probe` 进程。

| 发给谁 | 接口实现 | 输入和返回内容 | 把返回值首项改为 9 后，原数组首项 |
| --- | --- | --- | --- |
| LocalProbe | 同进程直接返回收到的引用 | 都是 [7, 8] | 9 |
| RemoteProbe | 不同进程，返回值经过封送 | 都是 [7, 8] | 7 |

先比较进程号，再核对线程和数组身份。测试中的本地调用直接使用调用线程。远端由另一进程的线程处理，本例用同步接口，调用方仍在等。把第二个用例的 RemoteProbe 改为 LocalProbe，保持预期不变，原先要求不同进程的检查就会失败。

构建后在 app/build/generated 里找 INoteProbe.java。依次搜索 `queryLocalInterface`、`writeByteArray`、`transact` 和 `createByteArray`。数组的内容相同，引用是否相同要看调用路径和实现。实验只能证明这里的可观察差异，不能直接数出内核拷贝次数。

[本地调用与远端线程](https://developer.android.com/develop/background-work/services/aidl) · [服务绑定](https://developer.android.com/develop/background-work/services/bound-services)

## 延伸核对

- [Binder 概述](https://source.android.com/docs/core/architecture/ipc/binder-overview)
- [Binder 线程模型](https://source.android.com/docs/core/architecture/ipc/binder-threading)
- [AIDL 通信](https://developer.android.com/develop/background-work/services/aidl)
- [事务大小限制](https://developer.android.com/reference/android/os/TransactionTooLargeException)
- [Zygote 进程](https://source.android.com/docs/core/runtime/zygote)
