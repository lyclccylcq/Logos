package learn.notes

import androidx.lifecycle.Lifecycle
import androidx.test.core.app.ActivityScenario
import org.junit.Assert.*
import org.junit.Test

class PageTest {
    @Test fun backRebuildsOnlyTheView() {
        ActivityScenario.launch(PagesActivity::class.java).use { scenario ->
            scenario.onActivity { host ->
                val manager = host.supportFragmentManager
                val page = manager.findFragmentByTag("A") as PageFragment
                val old = page.requireView()
                val owner = page.viewLifecycleOwner
                assertEquals(1, page.created)
                host.swap(keep = true)
                // Finish pending transactions explicitly for this test.
                manager.executePendingTransactions()
                assertEquals("B", manager.findFragmentById(android.R.id.custom)?.tag)
                assertNull(page.view)
                assertEquals(Lifecycle.State.DESTROYED, owner.lifecycle.currentState)
                assertEquals(1, page.released)
                assertTrue(manager.popBackStackImmediate())
                assertSame(page, manager.findFragmentByTag("A"))
                assertNotSame(old, page.requireView())
                assertEquals(2, page.created)
            }
        }
    }

    @Test fun noRecordToPop() {
        ActivityScenario.launch(PagesActivity::class.java).use { scenario ->
            scenario.onActivity { host ->
                val manager = host.supportFragmentManager
                host.swap(keep = false)
                manager.executePendingTransactions()
                assertEquals(0, manager.backStackEntryCount)
                assertFalse(manager.popBackStackImmediate())
                assertNull(manager.findFragmentByTag("A"))
                assertEquals("B", manager.findFragmentById(android.R.id.custom)?.tag)
            }
        }
    }
}
