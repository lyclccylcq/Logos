package learn.notes

import android.content.Context
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.widget.FrameLayout
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Test
import kotlin.math.abs

class GestureTest {
    private class Parent(context: Context, val seen: MutableList<String>) : FrameLayout(context) {
        private var startX = 0f
        private var startY = 0f

        override fun onInterceptTouchEvent(event: MotionEvent): Boolean {
            if (event.actionMasked == MotionEvent.ACTION_DOWN) {
                startX = event.x
                startY = event.y
            }
            val dx = abs(event.x - startX)
            val dy = abs(event.y - startY)
            // A fixed threshold is intentional for these synthetic pixel coordinates.
            return event.actionMasked == MotionEvent.ACTION_MOVE && dy > 8 && dy > dx
        }

        override fun onTouchEvent(event: MotionEvent): Boolean {
            seen.add("parent " + name(event))
            return true
        }
    }

    private fun gesture(dx: Int, dy: Int, childAccepts: Boolean = true): List<String> {
        val runner = InstrumentationRegistry.getInstrumentation()
        val seen = mutableListOf<String>()
        runner.runOnMainSync {
            val parent = Parent(runner.targetContext, seen)
            val child = object : View(parent.context) {
                override fun onTouchEvent(event: MotionEvent): Boolean {
                    seen.add("child " + name(event))
                    return childAccepts
                }
            }
            parent.addView(child, 100, 100)
            val exact = View.MeasureSpec.makeMeasureSpec(100, View.MeasureSpec.EXACTLY)
            parent.measure(exact, exact)
            parent.layout(0, 0, 100, 100)
            val start = SystemClock.uptimeMillis()
            fun send(action: Int, step: Int) {
                val event = MotionEvent.obtain(start, start + step, action,
                    20f + dx * step, 20f + dy * step, 0)
                try {
                    parent.dispatchTouchEvent(event)
                } finally {
                    event.recycle()
                }
            }
            send(MotionEvent.ACTION_DOWN, 0)
            send(MotionEvent.ACTION_MOVE, 1)
            send(MotionEvent.ACTION_MOVE, 2)
            send(MotionEvent.ACTION_UP, 3)
        }
        return seen
    }

    @Test fun horizontalStaysWithChild() {
        assertEquals(listOf("child DOWN", "child MOVE", "child MOVE", "child UP"), gesture(9, 3))
    }

    @Test fun verticalCancelsChild() {
        assertEquals(listOf("child DOWN", "child CANCEL", "parent MOVE", "parent UP"), gesture(3, 9))
    }

    @Test fun ignoredDownDoesNotMakeChildTheTarget() {
        assertEquals(listOf("child DOWN", "parent DOWN", "parent MOVE", "parent MOVE", "parent UP"),
                     gesture(9, 3, childAccepts = false))
    }

    companion object {
        private fun name(event: MotionEvent) =
            MotionEvent.actionToString(event.actionMasked).removePrefix("ACTION_")
    }
}
