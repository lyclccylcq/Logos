# 模块、构建产物与测试

## 基本原理

构建是将源代码和资源编译、打包成应用的过程。Gradle 是组织这项工作的构建工具，按模块依赖和任务依赖组织构建。Android 构建变体通常由构建类型和产品风味组合而成，例如同一个风味下的 debug 与 release 可以有不同的配置、签名和优化设置。

## 构建和安装

在包含 Gradle Wrapper 的 Android 工程根目录执行命令。以下假设应用模块叫 `app`，没有额外的产品风味。

| 命令 | 用途 |
| --- | --- |
| `./gradlew :app:tasks` | 查看模块可用任务 |
| `./gradlew :app:assembleDebug` | 构建调试 APK |
| `./gradlew :app:installDebug` | 安装到已连接的设备 |
| `./gradlew :app:testDebugUnitTest` | 运行本地 JVM 单元测试 |
| `./gradlew :app:connectedDebugAndroidTest` | 在连接的设备或模拟器上运行仪器测试 |

构建会合并清单和资源，编译源码，生成 Android 运行时使用的 DEX。D8 负责字节码到 DEX 的转换，启用 R8 后还涉及代码压缩、优化和混淆。安装包需要签名。

## 选择验证环境

纯函数和状态转换可在本地 JVM 测试。依赖系统组件、权限或实际布局时用设备环境验证。只有发布包出错时，逐项对照变体依赖、资源、签名和优化设置，特别检查反射访问的类是否仍被保留。

## 延伸核对

- [构建配置](https://developer.android.com/build)
- [构建依赖配置](https://developer.android.com/build/dependencies)
- [D8](https://developer.android.com/tools/d8)
- [R8 优化](https://developer.android.com/topic/performance/app-optimization/enable-app-optimization)
- [Android 测试基础](https://developer.android.com/training/testing/fundamentals)
