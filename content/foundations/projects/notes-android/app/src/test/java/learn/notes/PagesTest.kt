package learn.notes

import org.junit.Assert.*
import org.junit.Test

class PagesTest {
    private val q = Query("A", "all")
    private val k = Key("A", 7)
    private val first = Remote(7, "old", 4)

    private fun initial(): Pages {
        val (loading, t) = Pages().begin(q, refresh = true)
        return loading.accept(t, listOf(first), "p2")
    }

    @Test fun oldAppendCannotChangeFreshOrderOrCursor() {
        val (appending, old) = initial().begin(q, false)
        val (loading, refresh) = appending.begin(q, true)
        val fresh = loading.accept(refresh, listOf(Remote(9, "new", 1)), "next")
        val late = fresh.accept(old, listOf(Remote(8, "late", 1)), "p3")
        assertEquals(listOf(9), late.page(q).ids)
        assertEquals("next", late.page(q).next)
        assertFalse(Key("A", 8) in late.records)
        assertEquals(late, late.fail(old))
    }

    @Test fun localEditSurvivesAndShowsBothSidesOfConflict() {
        val edited = initial().edit(k, "mine")
        val (loading, t) = edited.begin(q, true)
        val synced = loading.accept(t, listOf(first.copy(body = "theirs", version = 5)), null)
        assertEquals("mine", synced.visible(k))
        assertEquals("theirs", synced.records.getValue(k).body)
        assertTrue(synced.conflict(k))
        assertTrue(synced.edit(k, "mine again").conflict(k))
        assertFalse(edited.conflict(k))
    }

    @Test fun failedAppendKeepsCursorAndRetryDeduplicatesIds() {
        val (loading, old) = initial().begin(q, false)
        val failed = loading.fail(old)
        assertEquals("append", failed.page(q).error)
        assertEquals(listOf(7), failed.page(q).ids)
        val (retry, t) = failed.begin(q, false)
        assertEquals("p2", t.cursor)
        assertEquals(retry, retry.accept(old, emptyList(), null))
        val done = retry.accept(t, listOf(first.copy(version = 2), Remote(9, "B", 1)), null)
        assertEquals(listOf(7, 9), done.page(q).ids)
        assertEquals(4, done.records.getValue(k).version)
        assertNull(done.page(q).next)
        assertNull(done.page(q).error)
    }

    @Test fun twoQueriesShareOneEntityButHaveIndependentOrderAndCursor() {
        val stars = Query("A", "starred")
        val (loading, t) = initial().begin(stars, true)
        val both = loading.accept(t, listOf(first), "star2")
        assertEquals(1, both.records.size)
        val (refreshing, r) = both.begin(q, true)
        val empty = refreshing.accept(r, emptyList(), null)
        assertEquals(emptyList<Int>(), empty.page(q).ids)
        assertEquals(listOf(7), empty.page(stars).ids)
        assertEquals("star2", empty.page(stars).next)
        assertEquals("old", empty.visible(k))
        assertNull(empty.page(q.copy(sort = "old")).next)
    }

    @Test fun sameIdInAnotherAccountIsIndependent() {
        val (loading, t) = initial().edit(k, "mine").begin(q.copy(account = "B"), true)
        val both = loading.accept(t, listOf(Remote(7, "other", 8)), null)
        assertEquals("mine", both.visible(k))
        assertFalse(both.conflict(k))
        assertEquals("other", both.visible(Key("B", 7)))
    }

    @Test fun failedRefreshIsDifferentFromAnEmptyLastPage() {
        val (loading, t) = initial().begin(q, true)
        val failed = loading.fail(t)
        assertEquals("refresh", failed.page(q).error)
        assertEquals("p2", failed.page(q).next)
        val (appending, append) = failed.begin(q, false)
        val last = appending.accept(append, emptyList(), null)
        assertEquals(listOf(7), last.page(q).ids)
        assertNull(last.page(q).next)
        assertNull(last.page(q).error)
    }
}
