# 从 Python 列表到一次可验证的注意力计算

在解压目录运行。基础部分 Python 3.10+，仅用标准库。Windows 可把 python3 换成 py -3。全部使用手写数字或固定随机种子，无需下载权重、使用 GPU 或调用在线模型。

## 先跑五条命令

- `python3 plain.py` 处理一组等分的键。输出位置值依次为 [2,4]、[4,6]、[0,6]，对应从头、已有一个历史位、第一行全部不可见三种掩码。
- `python3 portable.py` 用列表分别演算多头、位置偏移、缓存和低秩更新。也可在命令后加 heads、positions、cache 或 lora 只看其中一项。
- `python3 beam.py` 宽度 1 保留 A 路径，概率 0.30。宽度 2 的第一名是 B 路径，概率 0.36。用自然对数相加，完成路径也占宽度，平局按符号序列排序。
- `python3 costs.py` 只算矩阵乘的前向浮点操作。四种单层结果为 1536、1488、1376、1920。两层基准为 2832，词表输出只算一次。
- `python3 test_plain.py -v` 三组检查应通过。test_attention 里让第二列不可见，把其值由 6 换成 90，首尾两列平分时结果仍是 6。去掉遮挡应为 34。把两行不同的掩码换为相同行，先手算再对照结果。

## 再用 PyTorch 验证

选做部分用 Python 3.12、PyTorch 2.10.0 的 CPU 计算。只在安装包时联网。使用已装好同版本 PyTorch 的环境可跳过安装。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python heads.py
.venv/bin/python positions.py
.venv/bin/python cache.py
.venv/bin/python adapt.py
.venv/bin/python test_tensor.py -v
```

Windows 用 `py -3.12 -m venv .venv`，其余行把 `.venv/bin/python` 换成 `.venv\Scripts\python.exe`。若无法导入 torch，请核对安装与执行使用同一个解释器。若在旧设备上没有兼容安装包，可先完成标准库部分并按课文手算。

1. heads.py 安排同一份权重，检查手写注意力和两个框架接口。1、2、4 个头都应打印 both ok。留意布尔掩码在两个接口中的相反含义。
2. positions.py 使用相邻配对。依次向右、向上、向左、向下、向右，后两步要从位置 3 开始。约定张量为批、头、位置、宽度。
3. cache.py 比较全量、分为 2+2+1、逐个计算。键值头为 4、2、1 时，临时缓存各存 160、80、40 个数。最后三行是无掩码、左上对齐和正确历史偏移的比较。只有最后得到 [6,10]。
4. adapt.py 冻结给定权重，训练两个小矩阵。初始输出 [2,0]。第一次反向传播时只有 B 的梯度非零。第二次更新后输出 [2.6015625,0.6015625]，合并到权重再算得到相同值。
5. test_tensor.py 七组检查包含与列表实现交叉验证、全遮行、位置平移、未来不可见和冻结。可在副本中把 cache.py 的 `q_pos = past + torch.arange(size, device=device)` 去掉 `past +`，再运行测试，应有两组失败。恢复后七组通过。

演示按一次请求、单层、等长无填充的序列计算。为展示公式使用拼接和复制，真实推理还要处理不同请求、变长批次、位置重排及内存管理。
