# 工作区、暂存区与提交

## 基本原理

Git 是保存和追踪文件版本的工具。仓库记录版本历史，工作区是当前磁盘上的文件。暂存区保存准备提交的版本。`HEAD` 通常指向当前分支的最新提交。`git add` 记录执行当时的文件内容，后续编辑需要重新暂存才会进入下一次普通提交。

## 先准备一份本地练习

在一个新目录打开终端，运行 `git --version`。下面用 Git 2.28 及以上。还没安装时可以从 [Git 安装页](https://git-scm.com/downloads) 选系统。执行下列命令，只在这个练习目录设置虚构作者名和邮箱，不需要远程账号。然后创建 note.txt，第一行只写 A。

```sh
git init -b main
git config user.name "Learner"
git config user.email "learner@example.invalid"
```

## 初始化和提交

上一步已完成初始化。已有仓库可用 `git clone <地址>` 获取副本。创建或编辑 `note.txt` 后，依次使用下面的命令。

```sh
git status --short
git add note.txt
git diff --cached
git commit -m "记录学习笔记"
```

`status` 查看哪些文件有变化，`add` 暂存指定文件，`diff --cached` 核对即将提交的内容，`commit` 把暂存快照记录到本地历史。

## 查看差异

| 命令 | 比较范围 |
| --- | --- |
| `git diff` | 暂存区到工作区的未暂存变化 |
| `git diff --cached` | 当前提交到暂存区 |
| `git diff HEAD` | 当前提交到工作区的整体变化 |

下面先预测，暂不动手，保留只提交过 A 的状态交给下一课。如果改成 B 后暂存，再把文件改成 C，这三条命令分别显示 B 到 C、A 到 B、A 到 C。新建的未跟踪文件先用 `git status` 查看。

## 提交里写的是谁

在练习仓库运行 `git config --local --get user.name` 和 `git config --local --get user.email`，应分别读到练习用的名字与邮箱。配置写在本仓库，避免改动其他项目。提交后用 `git log -1 --format="%an %ae %s"` 检查作者和说明。若提交时另行指定作者或复用已有记录，作者和提交者也可能不同。

上述字段会成为历史的一部分。使用可公开的练习身份，避免公开私人邮箱。作者字段不提供登录能力。没有远端或网络也能查看已有版本、暂存和提交。

## 延伸核对

[Pro Git：Git 是什么](https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F) · [Pro Git：分支模型](https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell)
