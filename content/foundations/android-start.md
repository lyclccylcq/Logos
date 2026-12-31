# 先运行一个 Kotlin 小程序

## 基本原理

Kotlin 程序可以从 main 函数开始执行。函数前的 fun 用来声明，圆括号内写参数，冒号后可以写类型。先把普通函数放在能打印结果的地方运行，再学习 Android 由系统启动的页面。

## 选一个能运行的位置

最短步骤是打开 [Kotlin Playground](https://play.kotlinlang.org/)，选择 JVM，用下一段完整代码替换示例并点击运行。只使用这里的练习数据。课末可下载 notes-kotlin，里面的 Notes.kt 与下方代码相同。这一课不用安装 Android 开发工具。如果已安装 JDK 和 Kotlin 命令行，也可保存为 UTF-8 的 Notes.kt，在同目录执行 `kotlinc Notes.kt -include-runtime -d notes.jar`，再执行 `java -jar notes.jar`。找不到命令时检查 JDK 和编译器的 bin 目录。

## 先看一遍，再改一处

```kotlin
fun label(id: Int): String = "note $id"

fun main() {
    val ids = listOf(7, 9)
    for (id in ids) {
        println(label(id))
    }
}
```

第一行只定义功能，真正从 main 开始。listOf 建一个列表，for 依次把 7 和 9 交给 id。label 需要 Int 整数，返回 String 字符串，美元符号会插入 id 的值。println 每次打印一行，依次为 `note 7`、`note 9`。把 9 改为 12，重新运行，只有第二行改变。

## 从函数读到对象

一个页面可能同时需要编号和标题。把相关数据放在一个对象中，类说明这类对象有哪些属性和方法。`data class Note(val id: Int, val title: String)` 定义一种数据类，`val n = Note(7, "A")` 创建实例。把两句放在 main 的循环后，下一行写 `println(n.title)`，程序末尾会多出 A。下一课的代码都单独运行，别把多个 main 粘进同一文件。

## 延伸核对

[Kotlin 基本语法](https://kotlinlang.org/docs/basic-syntax.html) · [命令行运行](https://kotlinlang.org/docs/command-line.html)
