# Kotlin 入口、变量与列表遍历

## 基本原理

Kotlin 程序可以从 main 函数开始执行。函数前的 fun 用来声明，圆括号内写参数，冒号后可以写类型。下面先解释普通函数的执行顺序，再与系统启动的 Android 页面比较。

## 从入口看控制流程

下面是一段与 Android 界面无关的 Kotlin 代码。找到 main，再看循环每轮取到哪个值，以及 println 会输出什么。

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

第一行只定义功能，真正从 main 开始。listOf 建一个列表，for 依次把 7 和 9 交给 id。label 需要 Int 整数，返回 String 字符串，美元符号会插入 id 的值。println 每次打印一行，依次为 `note 7`、`note 9`。如果第二个编号是 12，只有第二行会变成 note 12。

## 从函数读到对象

一个页面可能同时需要编号和标题。把相关数据放在一个对象中，类说明这类对象有哪些属性和方法。`data class Note(val id: Int, val title: String)` 定义一种数据类，`val n = Note(7, "A")` 创建实例。把两句放在 main 的循环后，下一行写 `println(n.title)`，程序末尾会多出 A。val 表示这个变量不能再指向另一个对象。如果它指向可修改的列表，列表中的内容仍可能变化。

## 延伸核对

[Kotlin 基本语法](https://kotlinlang.org/docs/basic-syntax.html) · [命令行运行](https://kotlinlang.org/docs/command-line.html)
