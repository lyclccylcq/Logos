package learn.notes

import android.content.Context
import android.view.View
import android.view.View.MeasureSpec
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Test

class MeasureTest {
    private class Label(context: Context) : View(context) {
        override fun onMeasure(widthSpec: Int, heightSpec: Int) {
            val want = maxOf(100 + paddingLeft + paddingRight, suggestedMinimumWidth)
            setMeasuredDimension(resolveSize(want, widthSpec), resolveSize(24, heightSpec))
        }
    }

    private fun width(mode: Int, limit: Int, minimum: Int = 0): Int {
        val runner = InstrumentationRegistry.getInstrumentation()
        var measured = -1
        runner.runOnMainSync {
            val view = Label(runner.targetContext)
            view.setPadding(10, 0, 10, 0)
            view.minimumWidth = minimum
            view.measure(MeasureSpec.makeMeasureSpec(limit, mode),
                         MeasureSpec.makeMeasureSpec(24, MeasureSpec.EXACTLY))
            view.layout(10, 0, 10 + view.measuredWidth, view.measuredHeight)
            measured = view.right - view.left
        }
        return measured
    }

    @Test fun capIsNotDesiredSize() {
        assertEquals(90, width(MeasureSpec.AT_MOST, 90))
        assertEquals(120, width(MeasureSpec.AT_MOST, 200))
        assertEquals(140, width(MeasureSpec.AT_MOST, 200, minimum = 140))
    }

    @Test fun exactAndUnspecified() {
        assertEquals(150, width(MeasureSpec.EXACTLY, 150))
        assertEquals(120, width(MeasureSpec.UNSPECIFIED, 0))
    }
}
