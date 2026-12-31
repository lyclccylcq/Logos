package learn.notes

import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import org.junit.Assert.*
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class FeedTest {
    @Test fun emptyIsARealValue() = runTest {
        val rows = MutableSharedFlow<List<Article>>()
        val marks = MutableSharedFlow<Set<Int>>()
        val seen = mutableListOf<List<Entry>>()
        backgroundScope.launch { feed(rows, marks).toList(seen) }
        runCurrent()
        rows.emit(emptyList())
        runCurrent()
        assertTrue(seen.isEmpty())
        marks.emit(emptySet())
        runCurrent()
        assertEquals(listOf(emptyList<Entry>()), seen)
    }

    @Test fun useTheLatestRowsWhenMarksArrive() = runTest {
        val rows = MutableSharedFlow<List<Article>>()
        val marks = MutableSharedFlow<Set<Int>>()
        val seen = mutableListOf<List<Entry>>()
        backgroundScope.launch { feed(rows, marks).toList(seen) }
        runCurrent()
        rows.emit(listOf(Article(7, "A")))
        runCurrent()
        rows.emit(listOf(Article(7, "B")))
        runCurrent()
        marks.emit(setOf(7))
        runCurrent()
        assertEquals(listOf(listOf(Entry(7, "B", true))), seen)
    }

    @Test fun bookmarkGoesByIdAfterReordering() = runTest {
        val rows = MutableSharedFlow<List<Article>>()
        val marks = MutableSharedFlow<Set<Int>>()
        val seen = mutableListOf<List<Entry>>()
        backgroundScope.launch { feed(rows, marks).toList(seen) }
        runCurrent()
        val a = Article(7, "same")
        val b = Article(9, "same")
        marks.emit(setOf(7))
        rows.emit(listOf(a, b))
        runCurrent()
        rows.emit(listOf(b, a))
        runCurrent()
        marks.emit(emptySet())
        runCurrent()
        assertEquals(listOf(listOf(true, false), listOf(false, true), listOf(false, false)),
            seen.map { values -> values.map { it.saved } })
    }
}
