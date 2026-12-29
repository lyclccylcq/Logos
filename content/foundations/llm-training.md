# 训练循环与反向传播

## 基本原理

训练循环反复用一批样本计算预测和损失，再求出损失对参数的梯度，最后由优化器更新参数。反向传播利用链式法则把输出端的变化率传回各层。

## 准备输入和标签

自回归语言模型学习根据前缀预测下一个 token。序列 `[A, B, C, D]` 可对应输入 `[A, B, C]` 和目标 `[B, C, D]`。先确认模型接口是否在内部移动标签，避免重复错位。填充位置通常不参与损失。

## 运行一轮训练

以 PyTorch 为例，先准备模型 `model`、优化器 `optimizer`、损失函数 `loss_fn` 和一批数据 `x, y`。一次普通更新的顺序如下。

```python
model.train()
optimizer.zero_grad()
prediction = model(x)
loss = loss_fn(prediction, y)
loss.backward()
optimizer.step()
```

`zero_grad()` 清理旧梯度，`backward()` 计算并累积梯度，`step()` 才修改参数。若要跨小批次累积梯度，清零和更新放在整组的边界。

## 验证效果

用未参与拟合的数据评估。`model.eval()` 切换到评估行为，`torch.no_grad()` 暂停记录梯度，验证时不执行优化器更新。训练损失持续降低而验证损失上升时，检查过拟合和数据划分。

## 延伸核对

[PyTorch：优化训练循环](https://pytorch.org/tutorials/beginner/basics/optimization_tutorial.html)
