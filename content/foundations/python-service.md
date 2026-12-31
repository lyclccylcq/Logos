# 请求经过中间件与依赖函数的顺序

## 基本原理

中间件围绕一次请求执行公共逻辑。路由决定由哪个函数处理具体请求。依赖函数为这个处理函数准备需要的数据或服务。先把几个角色拆开，再看框架如何自动调用它们。

## 不用框架先走一遍

```python
def user():
    print("dependency")
    return "Lin"

def endpoint(name):
    return "hello " + name

print("before")
print(endpoint(user()))
print("after")
```

下载 notes-python 并解压，在目录里运行 `python3 order.py`，应依次看到 before、dependency、hello Lin、after。先算 user() 才有 name 可以交给 endpoint。替换 user 的返回值后，问候也会变化。

## 对照 FastAPI 的名称

在 FastAPI 的 HTTP 中间件里，`await call_next(request)` 把请求交给后续处理，拿到响应后可附加统一计时信息。某条路径声明 `name: str = Depends(user)` 时，框架先求依赖再把结果交给路径函数。把依赖替换成测试函数就能检查输入变化。

上面的四行输出只是调用顺序模型，没有网络、参数解析或自动注入。对流式响应，拿到响应对象的时刻不代表最后一段内容已经发完。给耗时起名时写清起止位置。

## 在进程内真的请求四次

选做 notes-python 的 api_lab.py，按 README 在独立虚拟环境安装 requirements.txt。程序把请求送给本进程里的 FastAPI 应用，不使用外部网络接口。每次只处理几字练习文字，预期按下表返回。

| 请求变化 | 状态 | 能验证什么 |
| --- | --- | --- |
| A 重复两次 | 200 | 依赖返回 Lin，正文为 AA |
| 数字改成字符串 | 422 | 这个模型选择了严格整数校验 |
| 数字改成 0 | 422 | 不在规定的 1 至 5 内 |
| 恢复 2，替换依赖 | 200 | 名字变 Bo，正文仍是 AA |

每条输出中的 observed 来自中间件写入的响应头。需要贯穿多个路由的计时、请求号适合放这里。只给某个路由提供当前用户或业务服务，可通过依赖声明并在测试里替换。输入错误要指出具体字段，外部超时、程序异常与无权限要分开处理，避免把所有失败都返回成空正文。

[FastAPI 依赖](https://fastapi.tiangolo.com/tutorial/dependencies/) · [Pydantic 严格模式](https://pydantic.dev/docs/validation/latest/concepts/strict_mode/) · [进程内异步测试](https://fastapi.tiangolo.com/advanced/async-tests/)

## 延伸核对

[FastAPI · 中间件](https://fastapi.tiangolo.com/tutorial/middleware/) · [依赖声明](https://fastapi.tiangolo.com/tutorial/dependencies/)
