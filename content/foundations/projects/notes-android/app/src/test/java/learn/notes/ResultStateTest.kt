package learn.notes

import org.junit.Assert.assertEquals
import org.junit.Test

class ResultStateTest {
    @Test fun newestWinsEvenIfItReturnsFirst() {
        val first = ResultState().start()
        val second = first.start()
        val end = second.receive(second.active, "new").receive(first.active, "old")
        assertEquals("new", end.label)
        assertEquals(1, end.ignored)
    }

    @Test fun olderResultDoesNotEndLoading() {
        val pending = ResultState().start().start().receive(1, "old")
        assertEquals("等待最新结果", pending.label)
        assertEquals("new", pending.receive(2, "new").label)
    }

    @Test fun startingAnotherPairAlsoInvalidatesBothEarlierRequests() {
        val end = ResultState().start().start().start().start()
            .receive(2, "other").receive(4, "new").receive(1, "old").receive(3, "old")
        assertEquals("new", end.label)
        assertEquals(3, end.ignored)
    }
}
