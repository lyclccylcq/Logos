fun main() {
    val name: String? = null
    val names = listOf("Ada", "Bo")
    println(name?.length ?: 0)
    println(names.filter { it.length > 2 }.map { it.uppercase() })
}
