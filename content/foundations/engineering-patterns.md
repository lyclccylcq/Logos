# 换一个实现，再比较三种设计模式

## 基本原理

策略模式让调用者选择实现。接口只要求给定笔记编号产生文字。把不同格式的函数作为参数传入，就可以在不修改数据库处理的情况下切换显示规则。

## 只换一个参数

在 notes-ops 运行 `python3 lab.py`，第一行是 `first 0 note 7`。把文件末尾缩进的 `consume()` 改为 `consume(format_long)`，不要改函数定义。再运行，第一行成为 `first 0 study note 7`。两次都应出现 `next 3 rows 3`。文字变了，去重和行数不变。

顺着 consume 找到 save，再找到 `render(note)`。这里传入的是函数本身，等到有编号时才调用。若误写 `format_long()`，会因为缺少编号而提前出错。

## 把同一个新需求换三次

| 变化 | 可能的组织方法 | 用反例检查 |
| --- | --- | --- |
| 运行时换格式 | 策略，替换一个行为 | 换成短格式后行数仍相同 |
| 先验权限再验版本 | 责任链，依次决定放行或停止 | 无权限时后续步骤不能写入 |
| 失败后排队再执行 | 命令模式，保留请求号与参数 | 重试同一请求只能产生一次效果 |

再看访问者模式。若节点类型稳定，想给标题和段落增加不同的导出、统计操作，可把操作集中在访问者里，让节点分派到自己的处理方法。代价是新增节点类型时，许多访问者都要一起修改。遇到两行固定判断，先比较直接写和引入额外抽象的维护成本。

## 延伸核对

[策略模式](https://refactoring.guru/design-patterns/strategy) · [责任链](https://refactoring.guru/design-patterns/chain-of-responsibility) · [命令模式](https://refactoring.guru/design-patterns/command) · [访问者](https://refactoring.guru/design-patterns/visitor)
