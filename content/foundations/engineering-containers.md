# 服务进程、容器镜像与部署声明

## 基本原理

进程启动需要程序、运行环境和配置。镜像把其中可复用的部分装在一起。基于镜像可以创建多个容器。服务能否访问还取决于进程状态、网络和路由。

## 服务已启动与接口能响应

假设一个服务监听本机的 8017 端口。请求 /notes/7 得到 note 7，请求 /health 返回 ok，请求 /missing 返回 404。第三次同样有服务回应，缺少的是资源。若连端口都无人监听，就收不到这条 HTTP 状态码。

## 从镜像到容器

假设一份 Dockerfile 从 Python 镜像开始，只复制两个服务文件，指定普通用户和启动命令。Compose 清单里 `127.0.0.1:8017:8017` 表示宿主机只在回环地址发布端口，转给容器的 8017。容器内程序需能接收来自容器网络的请求。

`docker build` 按构建文件创建镜像，`docker run` 从镜像创建并启动容器，`docker ps` 看运行实例，`docker logs` 查输出，`docker stop` 停止指定实例。Compose 可同时声明要用的镜像与构建方式。up 可以创建并启动服务，带 --build 时先构建。

镜像中保存的是构建那一刻的应用文件。之后只改宿主机上的源码，并不会自动改变已创建容器中的内容。这里假设没有挂载共享目录。

## 把单个进程换成几个副本

Compose 可在一份文件里说明几个服务如何运行和连接。Kubernetes 中，Pod 是调度运行的基本单位，Deployment 通过控制器使副本数和版本接近期望状态，Service 提供相对稳定的访问入口并选择合适的后端。就绪检查用来判断是否可以接收流量。

画三个框表示三个 Pod。划去一个，说明先把流量从不可用的实例移开，再观察是否补起副本。若所有副本都依赖同一个故障数据库，仅增加实例不能修复保存失败。

## 三个副本，为什么只能找到两个

这里用本机列表演算，无需集群。默认按标签选择且只路由给就绪实例。a、b、c 都有 notes 标签，b 还活着但初始化没完成，只有 a、c 可以接收新请求。若服务误选 other，目标就变成空列表。先确认标签和就绪情况，再看是否真需要更多副本。

| 需求 | 放在哪里看 | 怎么判断 |
| --- | --- | --- |
| 希望一直运行三个同版本副本 | Deployment 及其管理的 ReplicaSet | 对照期望数量、实际数量和就绪数量 |
| 想在集群内用稳定名称访问 | Service 和对应的 EndpointSlice | 看标签、端口和实际就绪地址 |
| 对外按域名或路径分流 | 已配置控制器的 Ingress 等入口 | 仅创建规则还要有处理规则的控制器 |
| 传递普通开关和敏感配置 | ConfigMap、Secret | 分离权限，限制谁能读取。仅做编码不能代替保密措施 |

存活检查失败达到阈值可以触发容器重启。就绪失败先退出普通流量接收名单，进程可保留。启动慢时可给启动探针单独的时间，避免刚开始就被错误重启。假设三个副本平均指标为 80，目标为 60，理想副本数是向上取整的 3 × 80 / 60，即 4。真实的水平自动扩缩容还受采样、容差、上下限、稳定窗口等约束。若瓶颈在数据库，先解决共用资源的压力。

[探针](https://kubernetes.io/docs/concepts/workloads/pods/probes/) · [配置项](https://kubernetes.io/docs/concepts/configuration/configmap/) · [Secret](https://kubernetes.io/docs/concepts/configuration/secret/) · [Ingress](https://kubernetes.io/docs/concepts/services-networking/ingress/) · [水平扩缩容](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/)

## 构建完为什么还没有服务

Compose 清单校验通过只说明配置满足相应约束。以 8017 为例，还要区分端口映射、进程是否启动和能否处理请求。

| 操作 | 能据此判断什么 |
| --- | --- |
| `docker compose build` | 已构建镜像，可能没有容器 |
| `docker compose create` | 用已有镜像创建容器，`ps --all` 可以看到还没运行的实例 |
| `docker compose up -d --build` | 先构建，再按需创建或重建并在后台启动 |
| `docker compose ps` 和 `docker compose logs notes` | 前者核对运行与端口，后者查进程输出 |
| 访问 /health 和 /notes/7 | 分别核对探测和业务响应 |
| `docker compose down` | 收起这次练习中的容器和默认网络 |

如果配置正确但本机端口被占用，构建仍可能通过，启动却会失败。不要停掉不认识的服务。确认之前的课堂进程已关，或调整练习的宿主机端口并同步修改访问地址。

[解析清单](https://docs.docker.com/reference/cli/docker/compose/config/) · [构建](https://docs.docker.com/reference/cli/docker/compose/build/) · [创建容器](https://docs.docker.com/reference/cli/docker/compose/create/) · [启动](https://docs.docker.com/reference/cli/docker/compose/up/)

## 延伸核对

[Docker Compose](https://docs.docker.com/compose/intro/compose-application-model/) · [启动和构建](https://docs.docker.com/reference/cli/docker/compose/up/) · [Kubernetes Deployment](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) · [Service](https://kubernetes.io/docs/concepts/services-networking/service/)
