# 让 Java 和 Python 用同一份约定说话

## 基本原理

两个不同语言的程序可以通过约定好的接口合作。业务端管理身份、权限与请求编号，推理端按约定处理输入并返回状态、结果和版本。双方只需要对消息和行为达成一致。

## 先把中文请求写下来

运行 `python3 pair.py`。默认只在 Python 进程内演练收发规则。向 `POST /v1/route` 发送 JSON 格式的编号和文本，服务端固定用简单词表做分类，这样可以单独测试传输。

```json
{"id":"r1","text":"几点"}
```

两边统一用 UTF-8，按字节计算传输长度。请求成功后读取同一编号和标签“时间表”。约定未知词先澄清。真实工程可以让 Java 服务用 HTTP 客户端访问 Python 的 FastAPI 入口，按类型约束验证请求和响应，记录所用契约版本。不要把真实密钥放在示例代码中。

## 核对五次发送和两张回执

| 输入 | 结果 | 累计回执 |
| --- | --- | --- |
| r1，几点 | 200，时间表 | 1 |
| r1，几点 | 200，复用结果 | 1 |
| r1，票价 | 409，同号内容不同 | 1 |
| r2，票价 | 200，票务 | 2 |
| r3，缺少文本 | 422，字段不全 | 2 |

选做时在同一目录使用 JDK 21，检查 `java -version`，再运行 `python3 pair.py --java`。Python 启动仅监听本机的临时服务，Java 用 HttpClient 发出五次请求，打印中文与状态码，结束时关闭服务。命令报找不到 java 时先完成纯 Python 部分。演示的 HTTP 服务和内存回执只适用于单机练习，未接入真实推理或账号系统。

## 请求慢了怎样选择

短请求可以同步等待，指定连接和整体超时。耗时任务可先回任务号，后台处理后按身份查询进度。多条短请求可在时限内成批处理，保留各自的编号和失败状态。线上需稳定存储回执，按主体和动作范围原子去重，核对输入版本，再决定能否重试。分别测排队、传输、计算、编码和用户总等待。

## 延伸核对

[Java HttpClient](https://docs.oracle.com/en/java/javase/21/docs/api/java.net.http/java/net/http/HttpClient.html) · [JSON](https://www.rfc-editor.org/rfc/rfc8259) · [FastAPI 请求体](https://fastapi.tiangolo.com/tutorial/body/) · [Python HTTP 教学服务](https://docs.python.org/3/library/http.server.html)
