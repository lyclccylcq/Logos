# Kotlin 空安全与数据复制

## 基本原理

Kotlin 用 `String?` 表示可以为 `null` 的字符串。`val` 声明不能重新赋值的变量，`var` 允许重新赋值。`val` 引用的对象仍可能可变，数据类的 `copy()` 默认只做浅复制。

## 初始化、判空和转换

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

## 延伸核对

- [Kotlin 空安全](https://kotlinlang.org/docs/null-safety.html)
- [数据类与浅复制](https://kotlinlang.org/docs/data-classes.html)
