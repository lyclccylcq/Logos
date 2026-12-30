# 从镜像到能接请求的 Pod

## 基本原理

在 Kubernetes 里，用户把希望运行的服务交给控制平面。它要和节点上的程序协作，才能从“希望三份”走到“确实有三份能接请求”。先用纸画路径，练习无需已有集群。

## 先拆开镜像与容器

上一课的 Dockerfile 从已有的 Python 镜像开始，再放进两个文件。镜像描述运行所需的文件和默认设置。镜像层可以复用，容器另有运行时的写入状态。两个容器用同一个镜像启动，各自在自己的可写层写文件，默认不会让另一个容器同时看到。若需要共享持久文件，要有明确的存储安排。

可以直接运行恰当的已有镜像。要加入自己的服务文件，才需要准备一种构建方式。镜像仍需匹配操作系统和处理器架构，外部配置、网络、目录权限和资源限额也会改变执行结果。先在同一版本上对比一次健康检查和一次真正的业务请求。

## 追踪一个没有流量的副本

| 步骤 | 主要角色 | 新手先查什么 |
| --- | --- | --- |
| 提交期望 | API Server 对外提供接口，集群状态通常保存在 etcd 中 | 声明被接受了吗 |
| 补齐数量 | 控制器反复比较期望与实际，Deployment 通过 ReplicaSet 管理 Pod | 实际创建了几个 |
| 安排节点 | 调度器为尚未绑定的 Pod 选择节点 | 能否满足资源和放置要求 |
| 启动容器 | 节点的 kubelet 经 CRI 与容器运行时交互 | 镜像能否拉取，进程是否启动 |
| 接收请求 | 就绪状态、Service 选择和实际网络路径 | 地址是否可用，目标端口是否正确 |

运行 notes-ops 中的 `python3 replicas.py`。只看前三行。a、b、c 都在运行。b 暂未就绪时剩 a、c 可选。把服务标签选成 other 后，即使存活数还是 3，也可能连一个可用目标都没有。这里只模拟了最后一行的选择，前几行是纸面推演。

## 何时需要编排

一台个人电脑跑一个临时练习，用现成环境能启动、停止、定位日志就可以。若要多台机器间安排副本、处理故障、更换版本和管理配置，再比较编排能力、可承受的复杂度和团队的维护能力。Docker Engine、Compose 和集群编排工具解决的问题范围不同。Swarm 模式与 Kubernetes 都涉及多节点服务管理。

按 Kubernetes 的 CRI 约定，经相应接口连接的运行时可以是 containerd 或 CRI-O。使用 Docker 工具构建的兼容镜像不要求节点安装 Docker Engine。Pod 可以包含多个紧密协作的容器，共享网络空间。数容器不能直接得出有几个可独立调度的副本。

## 延伸核对

[镜像与层](https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-an-image/) · [多平台构建](https://docs.docker.com/build/building/multi-platform/) · [Swarm 模式](https://docs.docker.com/engine/swarm/) · [集群架构](https://kubernetes.io/docs/concepts/architecture/) · [CRI](https://kubernetes.io/docs/concepts/containers/cri/) · [Pod](https://kubernetes.io/docs/concepts/workloads/pods/)
