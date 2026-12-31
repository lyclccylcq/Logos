# 小输入、手算与独立答案

解压后在当前目录运行。Python 3.10+，仅标准库。Windows 可将 python3 换成 py -3。每道题先在纸上圈出本轮更新前的边界，再运行对照。

运行 `python3 --version`。若只看到 3.9，先按 Python 脚本课改用 3.11 或 3.12，再执行下表。若只有 rank.py 或 test_cosine 报 `TypeError: zip() takes no keyword arguments`，在相同的终端运行 `python3 -c "import sys; print(sys.executable)"` 核对解释器。此处的 [strict 参数](https://docs.python.org/3/library/functions.html#zip) 需要 Python 3.10 起的版本。

| 命令 | 先预测 | 运行后核对 |
| --- | --- | --- |
| python3 binary.py | 目标重复时怎样找最左边 | 四个返回值 1、0、−1、−1 |
| python3 containers.py | 读 A 后谁最久没用 | 淘汰 B，保留 A、C。最大三项 7、7、4，合并为 1、1、2、4、9，窗口最大值 4、3、3 |
| python3 paths.py | 对角相邻能不能连通 | 三层分别是 4，2 和 7，3。两个区域，公共子序列长度 2。两种排序都得到 1、2、4、4 |
| python3 rank.py | 结果相同时谁在前 | 原编号 0、4、1、3，跳过零文档。把查询改成零向量会报错 |
| python3 bpe.py | 先合 b 与 c 会怎样 | abc 留下 a、bc。相邻重复的 aaa 只能先合前两个 a |

运行 `python3 test_examples.py -v`。十一组测试用直接扫描、完整排序、枚举子序列和独立容器等方法交叉检查。故意在副本里把 maxima 的过期条件 `<=` 改成 `<`，应看到窗口测试失败。恢复后全部通过。

只检查本段时，运行 `python3 test_examples.py Examples.test_cache -v`，应显示一项通过。替换最后的 test_cache 就能切换用例。先在下表找到自己的任务，确认单项结果，再跑整组。

| 任务 | 用例名 | 用什么判断 |
| --- | --- | --- |
| 淘汰最久没用的键 | test_cache | 用另一种有序容器核对每轮次序 |
| 保留最大若干项 | test_top_k | 和整体降序后取前几项比较 |
| 合并多条升序链 | test_merge | 逐个看值，再查最后没有多余节点 |
| 每个窗口取最大 | test_window | 分别取出窗口再求最大值 |
| 一次处理一层 | test_layers | 空树与一棵不对称的树 |
| 找连通区域 | test_regions | 对角、整片、空行列与行宽不一 |
| 两串取公共子序列 | test_subsequence | 短串枚举所有子序列，取交集后比较长度 |
| 两种排序 | test_sorts | 对照内置排序 |
| 二分找最先出现的位置 | test_binary | 对照从左到右查找 |
| 余弦相似度 | test_cosine | 检查零向量与并列次序 |
| 子词合并 | test_bpe | 覆盖优先级、相邻重复与空输入 |

这里缓存读写用字典和双向链表，keys 只用来显示次序。合并链表会重接传入的节点，各输入要无环且不共享节点。网格只算上下左右。排序示例为小数组写，快排在不平衡输入上可能达到 Python 的递归上限。本练习的分词按空白分词，不保留原排版。

## 六节基础课的逐步核对

刚入门可以只按课文在纸上做。装好 Python 后再来运行，先用 `python3 --version` 检查。Windows 可把 python3 换成 py -3。英文参数用来选择演示，程序会打印每一步并核对预期，执行结束就能继续输入下一条命令。

| 命令 | 要留意哪一行 |
| --- | --- |
| python3 trace.py cost | middle 后是下标和值。找 11 的下标为 5，找 6 得 −1 |
| python3 trace.py linear | 两组都是 A、X、B、C。撤销先取 C，打印先取 A |
| python3 trace.py hashing | 编号 7 的 B 变 D，编号 4 的 A 仍在。同一桶里可以有不同的键 |
| python3 trace.py trees | 中序为 2、3、4、7。最小堆的存储顺序 2、7、3 与取出顺序 2、3、7 不同 |
| python3 trace.py sort | 4 分的 A 排在 B 之前 |
| python3 trace.py graph | A 到 D 的路线经过 B。沿深度优先遍历时，D 比 C 更早被访问 |

只改 trace.py 的一份副本。在 sort 中把 `<=` 改为 `<`，数值仍升序，4 分的 B 却排在 A 前，末尾的核对会报 AssertionError。恢复等号再试。遇到命令找不到文件，先检查终端是否位于能看见 trace.py 的目录。

这些示例用短列表、字典和字符串展示步骤。linear 用带名字的链接模拟节点，hashing 用列表模拟桶内顺序，不用程序耗时估算教科书中不同结构的性能。
