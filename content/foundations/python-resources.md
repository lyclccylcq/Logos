# with 的退出顺序与装饰器

## 基本原理

上下文管理器把取得资源和退出时的清理配成一对。装饰器可以替换函数定义，让调用者沿用原来的名字，而在调用前后多做一件事。判断代码时先区分“离开一块代码”和“调用一次函数”。

## 先让操作失败

```python
from io import StringIO
try:
    with StringIO("bad") as f:
        print(int(f.read()))
except ValueError:
    print("invalid", f.closed)
```

输出 `invalid True`。StringIO 用内存模拟文字文件。进入时通过 `__enter__` 取得对象，读到 bad 后整数转换失败。离开时 `__exit__` 关闭资源，外层处理异常时已能看到 closed 为真。

## 把函数当作参数

```python
def trace(fn):
    def wrapper(x):
        print("call", x)
        return fn(x)
    return wrapper

@trace
def double(x):
    return x * 2
print(double(3))
```

先输出 `call 3`，再输出 6。装饰完成后，double 这个名字指向 wrapper，等价于在原函数定义后再做 `double = trace(double)`。本例只支持一个参数，通用写法还需保留其他参数以及原函数的说明信息。

## 出错时也留下结束信号

把上例 wrapper 里的返回语句放入 try 分支，配一个 finally 分支执行 `print("end")`。普通返回时先打印 end，调用者才拿到数字。把内层函数临时换成 `raise ValueError("bad")`，仍先看到 end，然后异常交给调用者。不要在 finally 中用新的 return 覆盖原来的异常。

若只记录成功调用的结束时刻，出错最慢的那批操作反而不会出现在耗时记录里。上下文管理器也要看约定，退出方法在处理异常时返回真值可以抑制该异常，普通文件管理器不会替你吞掉格式错误。

[异常清理](https://docs.python.org/3/tutorial/errors.html#defining-clean-up-actions) · [退出方法](https://docs.python.org/3/reference/datamodel.html#object.__exit__)

## 延伸核对

[上下文管理器](https://docs.python.org/3/library/contextlib.html) · [包装函数](https://docs.python.org/3/library/functools.html#functools.wraps)
