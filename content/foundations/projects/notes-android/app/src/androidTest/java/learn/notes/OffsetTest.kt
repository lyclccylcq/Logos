package learn.notes

import android.animation.ValueAnimator
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.view.animation.LinearInterpolator
import android.widget.FrameLayout
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Test

class OffsetTest {
    private val runner = InstrumentationRegistry.getInstrumentation()

    @Test fun halfTheTimeIsNotAlwaysHalfTheDistance() {
        runner.runOnMainSync {
            val value = ValueAnimator.ofFloat(0f, 80f)
            value.duration = 200
            value.interpolator = LinearInterpolator()
            value.setCurrentFraction(0.5f)
            assertEquals(40f, value.animatedValue as Float, 0.001f)
            value.setInterpolator { t -> t * t }
            value.setCurrentFraction(0.5f)
            assertEquals(20f, value.animatedValue as Float, 0.001f)
        }
    }

    @Test fun hitFollowsTranslationAndParentScroll() {
        runner.runOnMainSync {
            val parent = FrameLayout(runner.targetContext)
            val child = View(parent.context).apply { isClickable = true }
            parent.addView(child, FrameLayout.LayoutParams(20, 20).apply { leftMargin = 20 })
            val spec = View.MeasureSpec.makeMeasureSpec(100, View.MeasureSpec.EXACTLY)
            parent.measure(spec, spec)
            parent.layout(0, 0, 100, 100)

            fun hit(x: Float): Boolean {
                val now = SystemClock.uptimeMillis()
                fun send(action: Int): Boolean {
                    val event = MotionEvent.obtain(now, now, action, x, 10f, 0)
                    return try { parent.dispatchTouchEvent(event) } finally { event.recycle() }
                }
                val result = send(MotionEvent.ACTION_DOWN)
                send(MotionEvent.ACTION_CANCEL)
                return result
            }

            assertTrue(hit(25f))
            child.translationX = 40f
            assertEquals(20, child.left)
            assertEquals(60f, child.x, 0.001f)
            assertFalse(hit(25f))
            assertTrue(hit(65f))
            parent.scrollTo(40, 0)
            assertEquals(60f, child.x, 0.001f)
            assertTrue(hit(25f))
            assertFalse(hit(65f))
        }
    }
}
