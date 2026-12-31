# Kotlin 空安全与数据复制

## 基本原理

Kotlin 用 `String?` 表示可以为 `null` 的字符串。`val` 声明不能重新赋值的变量，`var` 允许重新赋值。`val` 引用的对象仍可能可变，数据类的 `copy()` 默认只做浅复制。

## 初始化、判空和转换

沿用第一课的 Kotlin Playground，选 JVM，两段程序分开运行。也可以使用课末的 notes-kotlin，在本机分别编译运行 Names.kt 和 Copies.kt。

```kotlin
fun main() {
    val name: String? = null
    val names = listOf("Ada", "Bo")
    println(name?.length ?: 0)
    println(names.filter { it.length > 2 }.map { it.uppercase() })
}
```

输出 `0` 和 `[ADA]`。安全调用 `?.` 在接收者为空时得到 `null`，`?:` 提供备用值。`!!` 会在空值上抛异常。`filter` 根据条件筛选，`map` 把每一项转换为新值。花括号里是 Lambda，`it` 代表当前元素。

## 复制对象和列表

```kotlin
data class Item(val tags: List<String>)

fun main() {
    val labels = mutableListOf("A")
    val a = Item(labels)
    val b = a.copy()
    val c = a.copy(tags = labels.toList())
    labels.add("B")
    println(b.tags)
    println(c.tags)
}
```

输出 `[A, B]` 和 `[A]`。`b` 仍引用原列表，`c` 保存复制时的列表内容。`List` 提供只读访问，其他引用仍可能改变底层列表。`toList()` 也不会递归复制可变元素。

## 从 Java 传来的值为什么还要查

对缺少空值标注的 Java 声明，Kotlin 可能推断平台类型。编译器无法替你保证运行时一定有值。把它先接到可空类型，例如 `val name: String? = source.name`，再验证是否为空或空白。这里的 source 指一个来自 Java 的对象。空值、空串、空白串是三个条件，需要按业务分别处理。

列表更新也有相似陷阱。如果新旧列表都指向同一个可变元素，修改它以后，两边再比较可能都看到新值。对需要差分的数据，保留旧快照，用复制出的新元素替换变化的那一项，再提交新的列表。

[Kotlin 与 Java 的空值边界](https://kotlinlang.org/docs/java-interop.html#null-safety-and-platform-types)

## 延伸核对

- [Kotlin 空安全](https://kotlinlang.org/docs/null-safety.html)
- [数据类与浅复制](https://kotlinlang.org/docs/data-classes.html)
