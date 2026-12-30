package learn.notes

import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.advanceTimeBy
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import org.junit.Assert.*
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class InputTest {
    @Test fun waitUntilTheNewDeadline() = runTest {
        val changes = MutableSharedFlow<String>()
        val sent = mutableListOf<String>()
        backgroundScope.launch { searchTerms(changes, null).toList(sent) }
        runCurrent()
        changes.emit("A")
        advanceTimeBy(200)
        changes.emit("AB")
        advanceTimeBy(299)
        runCurrent()
        assertTrue(sent.isEmpty())
        advanceTimeBy(1)
        runCurrent()
        assertEquals(listOf("AB"), sent)
    }

    @Test fun backToDeliveredText() = runTest {
        val changes = MutableSharedFlow<String>()
        val sent = mutableListOf<String>()
        backgroundScope.launch { searchTerms(changes, "A").toList(sent) }
        runCurrent()
        changes.emit("AB")
        advanceTimeBy(100)
        changes.emit("A")
        advanceTimeBy(300)
        runCurrent()
        assertTrue(sent.isEmpty())
    }

    @Test fun notDeliveredAndEmptyAreDifferent() = runTest {
        val changes = MutableSharedFlow<String>()
        val sent = mutableListOf<String>()
        backgroundScope.launch { searchTerms(changes, null).toList(sent) }
        runCurrent()
        changes.emit("")
        advanceTimeBy(300)
        runCurrent()
        assertEquals(listOf(""), sent)
    }
}
