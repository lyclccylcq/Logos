# 从计数到一张会更新的小表

以 Python 3.12 为核对环境。解压后进入 notes-ai。下表与 signals.py 只用 Python 3.11 以上标准库，不下载权重，无需账号、GPU、联网或接口密钥。不要把 numbers_lab.py 改名为 numbers.py，避免遮住标准库。

## 每课只跑手头的一份脚本

例如 `python3 numbers_lab.py`，Windows 用 `py -3 numbers_lab.py`。把文件名换成表里对应的名字。每个实验从同一份虚构数据开始，没有任何远程调用。

| 文件 | 应看到的关键值 | 再改一次 |
| --- | --- | --- |
| numbers_lab.py | 乘积第一行 [4,4,7]，长度 5，概率 [0.25,0.75]，激活 3，斜率 −4 | 把 net 的偏置从 −2 改成 −7，激活值归零 |
| tokens.py | lowlog 编为 6、4、3 项，解码一致，最优切分为北京和市 | 把“北京市”概率改为 0.08、“京”改到 0.20，整段胜出 |
| prompts.py | 正确 2 条变成 4 条，但第 4 条退步。最后的两次检查均为 True | 调整虚构回复，再看失败清单。将用户消息的 body 故意换成常量，应触发断言，核对后恢复 |
| blocks.py | 两次相对点积 −1，pre 约为 [0,4]，post 约为 [−1,1]，两种前馈层各 1152 项 | 把 k 改为 [2,0]，两个点积仍相同但都约为 0 |
| loss_lab.py | 两个目标时输出 1.3863 nat、2.0 bit、困惑度 4.0，忽略第二个后为 0.6931、1.0、2.0。全忽略显示 no targets | 把第二行换成 [0.25, 0.25, 0.50]，两次的困惑度都应为 2.0 |
| train.py | 训练损失 1.0986、0.7944、0.1517，未见行始终为 1.0986 | 把 update(1.0) 改成 update(0.0)，末尾检查应失败，再恢复 |
| schedule.py | 第 2 步达到 0.1，第 8 步变成 0，裁剪得 [1.2,1.6] | 把梯度改成 [6,8]，裁剪后相同 |
| adapters.py | 输入 [2,3] 的增量为 [−2,−4]，合并前后均得 [0,−1] | 把合并矩阵中的加号换成减号，核对失败后再恢复 |
| data_lab.py | 7 条记录有 1 组冲突，整理后 3 条训练，1 条留出。另有双人标注，分歧在第 4 行。固定各类命中率后，两周加权结果为 90%、70% | 先让同一事件同时出现在两侧，再单独把 n3 的正文改成“安排会议”。检查两种不同的交集断言，分别恢复后再做下一次 |
| preference.py | 2.4 和 −3，损失 0.6931 和 0.4055，同分组显示 None | 改成 [2,4,6]，标准化结果与 [1,3,5] 相同 |

## 可选的三个库实现

建议在支持所列包的 64 位 Python 3.12 环境中操作。安装需要联网，PyTorch 可能占用较大磁盘空间。没有合适的安装包时先完成上表，不影响手算和训练实验。程序只在本机处理小型数组与练习文本。

macOS 或 Linux 逐行执行

    python3 -m venv .venv
    .venv/bin/python -m pip install -r requirements.txt
    .venv/bin/python library_tokens.py
    .venv/bin/python torch_lab.py
    .venv/bin/python optimizer_lab.py

Windows 逐行执行

    py -3.12 -m venv .venv
    .venv\Scripts\python.exe -m pip install -r requirements.txt
    .venv\Scripts\python.exe library_tokens.py
    .venv\Scripts\python.exe torch_lab.py
    .venv\Scripts\python.exe optimizer_lab.py

第一份从四个词训练两张极小的词表，检查片段数从 6 降到 4，以及问号落到 [UNK]。第二份按相同的三行分数表训练，对比 train.py 的三个检查点。第一步梯度是 [0.1667, −0.3333, 0.1667]。把 lr 改为 0，梯度仍能出现，最后的训练损失检查会失败。第三份用明确的零梯度观察同样衰减参数下的第一次更新，分别得到 1.9 和 1.98。

若提示找不到依赖，核对安装和运行的解释器路径。若提示缺少 numbers_lab，确认整个目录都已解压。不要使用会关闭 assert 检查的 -O 选项。

## 只比较采样、标准化和裁剪三步

运行 `python3 signals.py`。八条虚构回答分成四组，全错与全对的两组被筛掉，留下四条。按原组和按整个原批次标准化的结果不同。固定低侧宽度 0.2，高侧从 0.2 调到 0.3，同一个概率比 1.5 在正优势的例子里由 2.4 变到 2.6。负优势例子仍为 -3。只演示这些操作，没有复现整套论文算法或成功率。
