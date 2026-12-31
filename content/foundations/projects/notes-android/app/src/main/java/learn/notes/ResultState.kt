package learn.notes

// This file has no Android dependencies. Test the decision without timers.
data class ResultState(
    val active: Int = 0,
    val label: String = "还没请求",
    val ignored: Int = 0,
) {
    fun start() = copy(active = active + 1, label = "等待最新结果")

    fun receive(number: Int, value: String): ResultState =
        if (number == active) copy(label = value)
        else copy(ignored = ignored + 1)
}
