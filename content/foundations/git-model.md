# 工作区、暂存区与提交

## 基本原理

Git 是保存和追踪文件版本的工具。仓库记录版本历史，工作区是当前磁盘上的文件。暂存区保存准备提交的版本。`HEAD` 通常指向当前分支的最新提交。`git add` 记录执行当时的文件内容，后续编辑需要重新暂存才会进入下一次普通提交。

## 初始化和提交

在新的练习目录执行 `git init` 初始化仓库。已有仓库可用 `git clone <地址>` 获取副本。创建或编辑 `note.txt` 后，依次使用下面的命令。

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

如果已提交 A，改成 B 后暂存，再把文件改成 C，这三条命令分别显示 B 到 C、A 到 B、A 到 C。新建的未跟踪文件先用 `git status` 查看。

## 延伸核对

[Pro Git：Git 是什么](https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F) · [Pro Git：分支模型](https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell)
