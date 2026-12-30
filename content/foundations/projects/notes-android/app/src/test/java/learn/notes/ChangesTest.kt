package learn.notes

import org.junit.Assert.*
import org.junit.Test

class ChangesTest {
    @Test fun chainCanRejectOrAddVersionWithoutChangingTheSender() {
        val received = mutableListOf<Request>()
        val send: Handler = { received.add(it); "ok" }
        send(Request("A"))
        val chain = validate(mark("v2", send))
        assertEquals("empty", chain(Request("  ")))
        assertEquals("ok", chain(Request("A")))
        assertEquals(listOf(Request("A"), Request("A", "v2")), received)
    }

    @Test fun adapterFullyRebindsAReusedRow() {
        val view = RowView()
        val opened = mutableListOf<Int>()
        bind(view, Note(7, "A", "cover")) { opened.add(it) }
        view.onClick()
        assertEquals("cover", view.image)
        bind(view, Note(9, "B", null)) { opened.add(it) }
        view.onClick()
        assertEquals("B", view.label)
        assertNull(view.image)
        assertEquals(listOf(7, 9), opened)
    }

    @Test fun observerStopsAndNewObserverGetsCurrentValue() {
        val star = Star()
        val old = mutableListOf<Boolean>()
        val stop = star.observe { old.add(it) }
        star.set(true)
        stop()
        star.set(false)
        assertEquals(listOf(false, true), old)
        val fresh = mutableListOf<Boolean>()
        val end = star.observe { fresh.add(it) }
        assertEquals(listOf(false), fresh)
        end()
    }
}
