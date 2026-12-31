# 从一张异常图找到一条失败请求

## 基本原理

监控要回答影响有多大、从什么时候开始、哪里值得查。先用请求量、错误、延迟和资源饱和度描述总体。分位数能补充平均值掩盖的尾部。再用追踪和日志解释具体请求的经历。

## 先算一次尾部延迟

运行 notes-ops 中的 `python3 lab.py`，找到 mean 和 max。十个耗时由小到大为 12、15、17、18、19、20、21、25、36、500，单位毫秒。总和 683，平均 68.3。用最近秩法，p90 取向上取整的第 9 个即 36，p95 取第 10 个即 500。改成其他计算方法时数值可能变化。

假设同一时间段 1000 次保存有 20 次失败，错误率 2%。先按入口、实例和时间比较，再看数据库连接等待与队列长度是否同时增加。相关只能帮助挑选下一步，不能单凭同涨就证明因果。

## 画出采集路径

服务提供按路由聚合的请求计数。若目标不能直接暴露兼容的指标，可由 Exporter 转成可采集形式。例如 Node Exporter 把主机的 CPU、内存与磁盘等指标暴露出来。Prometheus 定期抓取目标，将带标签的数值按时间保存，用 PromQL 查询并按规则产生告警。Alertmanager 负责分组、抑制和通知等工作。

计数器从 1000 到 1300，间隔 60 秒且无重置，平均每秒 5 次。先检查目标是否还能抓到、计数有无重置。标签可用固定路由名，逐个请求号会造出过多时间序列，应留在日志或追踪里。

## 从追踪号回到日志

访问日志看路径、状态和耗时，应用日志看业务事件与异常，审计日志回答谁对什么做了什么。练习只记 `trace=t7 route=save result=timeout wait_ms=480`。按 t7 找到慢调用，补查等待的资源。不要记录正文、令牌或密码，限定读取权限和留存时间。

一种采集方式是 Filebeat 贴近日志文件收集转发，Logstash 集中解析、过滤与转换，Elasticsearch 负责索引查询，Kibana 展示。简单场景可以直接发送到存储。没有检索结果时，沿产生、转发、解析、写入、时间范围逐站核对。

## 连续两分钟才触发

运行练习包里的 `python3 backlog.py`。每分钟采样一次，只检查 mail 队列里等待的消息数。规则是严格大于 100 且保持两分钟。简化练习假定没有漏采或延迟。计数从第 0 分钟开始。

| 分钟 | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 待发 | 100 | 120 | 140 | 150 | 100 | 110 | 90 |
| 状态 | 未超 | 待定 | 待定 | 触发 | 解除 | 待定 | 解除 |

第 2 分钟已经连续看到两次超限，但只经过一分钟。第 3 分钟才满足持续时间。第 4 分钟恰好等于 100，也会解除。Python 只是手算模型。再用 README 中的 promtool 离线验证同一份输入。把规则中的 2m 改成 1m，检查应在第 2 分钟失败。

触发告警之后，通知还会受分组、抑制、静默和路由影响。短暂运行的服务级批任务可能在下次抓取前已经结束，可以考虑把结果交给 Pushgateway，再由 Prometheus 抓取。还需处理过期指标，不能从“上次是成功”推出任务仍在运行。

[何时触发告警](https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/) · [离线验证](https://prometheus.io/docs/prometheus/latest/configuration/unit_testing_rules/) · [何时推送](https://prometheus.io/docs/practices/pushing/)

## 一百个休眠任务会让负载变成一百吗

在 Linux 上看 `/proc/loadavg` 的前三个数。它们给出 1、5、15 分钟的负载估计，与可运行任务和处于不可中断睡眠的任务有关，例如等待某些 I/O。普通的可中断睡眠任务不能直接算入。它和 CPU 正忙的时间比例不是同一个量。

先找一段负载升高而 CPU 使用率并不高的窗口。对齐时间观察磁盘等待、请求耗时和队列。再查慢调用发生时在等什么，别因其中一条曲线上升就认定原因。

[Linux 的负载统计口径](https://man7.org/linux/man-pages/man5/proc_loadavg.5.html)

## 延伸核对

[监控信号](https://sre.google/sre-book/monitoring-distributed-systems/) · [Prometheus 架构](https://prometheus.io/docs/introduction/overview/) · [Exporter](https://prometheus.io/docs/instrumenting/exporters/) · [Node Exporter](https://prometheus.io/docs/guides/node-exporter/) · [Filebeat](https://www.elastic.co/docs/reference/beats/filebeat) · [Logstash](https://www.elastic.co/docs/reference/logstash)
