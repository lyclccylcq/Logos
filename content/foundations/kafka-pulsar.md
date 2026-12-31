# Pulsar 的名字、订阅与存储

## 基本原理

生产者向主题发布消息，消费者通过命名的订阅读取。同一主题可以有多个订阅，不同订阅可以各自确认，也可以在一个订阅内部决定由谁分担工作。

## 拆开名字

`persistent://school/team-a/notes` 从左到右表示持久主题、租户 school、命名空间 team-a、主题 notes。假设同一组织还有 team-b，要分别管理保留与权限策略，可放在不同命名空间。具体授权和配额仍需配置。

客户端把请求交给负责主题的 Broker。对持久主题，Broker 借助 BookKeeper 把数据存到称为 Bookie 的存储节点。元数据服务协调相关归属和配置。接入压力上升与存储空间不足时，要分别检查这两类节点。

## 画两行确认记录

先建立 search 和 audit 两个订阅，再按顺序发 e1、e2、e3。画两行三个格子，各自处理成功才涂格。search 涂满，audit 只涂第一格。后者还需处理 e2 和 e3。能否从任意旧位置重读还取决于保留和过期策略。

单个订阅内，Exclusive 限一名消费者，Failover 提供接手者，Shared 分发工作，Key_Shared 按键分配。若同一笔记更新要按键保序，还需核对生产端分批规则和消费者是否又并发打乱结果。

## 延伸核对

[Pulsar 4.0 多租户](https://pulsar.apache.org/docs/4.0.x/concepts-multi-tenancy/) · [消息与订阅](https://pulsar.apache.org/docs/4.0.x/concepts-messaging/) · [存储架构](https://pulsar.apache.org/docs/4.0.x/concepts-architecture-overview/)
