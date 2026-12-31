# 文件、目录与第一条命令

## 基本原理

文件把一串字节和名字联系起来，目录把名字组织成层次。程序遇到没有写完整位置的文件名时，会从自己的**工作目录**开始找。保存文件、编译源码和运行程序是三个独立动作。

## 准备一个可以反复试错的目录

在文件管理器里新建空文件夹 `study`，打开它，再建子目录 `demo`。用纯文本编辑器写一行“第一行”，选 UTF-8 编码，保存到 demo 中，名字为 `notes.txt`。让文件管理器显示扩展名，以免实际保存成 `notes.txt.txt`。

Windows 可以在 study 中右键打开终端并选择 PowerShell。macOS 可打开“终端”，键入 `cd` 和一个空格，把 study 文件夹拖进窗口，再按回车。Linux 文件管理器通常提供“在终端中打开”。以下每条命令单独输入，按回车，等提示符重新出现。

## 在终端核对位置

| 要做的事 | macOS 或 Linux | Windows PowerShell |
| --- | --- | --- |
| 查看当前位置 | `pwd` | `Get-Location` |
| 查看有哪些文件 | `ls` | `Get-ChildItem` |
| 进入子目录 | `cd demo` | `Set-Location demo` |
| 读取文件 | `cat notes.txt` | `Get-Content -Encoding UTF8 notes.txt` |
| 回到上一级 | `cd ..` | `Set-Location ..` |

从 study 做到第四行，应看到“第一行”。先保留这份文件。后面创建 Java 或 Python 文件也用相同办法，命令只输入在终端里。示例中的 `.java`、`.py` 要作为真正的后缀保存。

## 读懂报错的第一行

提示找不到命令，先看是否装了该程序，安装后重新开终端。提示文件不存在，先列目录，再比对大小写和后缀。能打开但内容乱码，先确认保存和读取用的编码。一个汉字可能需要多个字节，不能用文件大小直接推断字数。

## 为什么装过了还找不到

终端里运行一个外部程序，可以写清它的完整路径，也可以只写名字。只写名字时，系统会到 PATH 列出的一组目录中寻找可执行文件。切换工作目录主要改变相对路径的起点，不会自动安装工具。

试查一条命令。macOS 或 Linux 在常用终端输入 `command -v git`，Windows PowerShell 输入 `Get-Command git`。没装 Git 时可能没输出，或收到找不到命令的提示，先继续本课。若显示了路径，记下实际位置，再用 `git --version` 检查版本。只看下载文件所在的目录，无法确认是否正在用刚安装的版本。

下载课程压缩包后先解压，再打开包含 README.md 的那一层。若只看到同名子目录，就再进一层。命令中的文件名必须能在当前目录找到，或有从此处出发的正确路径。

## 同名文件也可能读对名字、读错内容

先用纸做。在 study 里也放一份 notes.txt，写 B。把 demo 里的那份改成 A。在两个目录各读一次，先写下你预期的字母。只换工作目录，结果就从 B 变成 A。排查时先确认自己的位置和输入文件的完整路径。

没装 Python 做到这里就够了。若已装 Python 3.11 或更高版本，下面的选做练习可以在临时目录替你复现。`one file missing A` 表示第一轮只有子目录有这份文件。`two files B A` 表示第二轮两个位置读到了不同版本。实验退出后会清理自己的临时目录。

## 延伸核对

[命令查找](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/command.html) · [PowerShell 查命令](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/get-command) · [Python 文档中的路径与当前目录](https://docs.python.org/3/library/pathlib.html) · [PowerShell 的位置与导航](https://learn.microsoft.com/powershell/scripting/samples/managing-current-location)
