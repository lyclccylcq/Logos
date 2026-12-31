package learn.notes

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.fragment.app.Fragment
import androidx.fragment.app.FragmentActivity
import androidx.fragment.app.FragmentContainerView

// A separate debug screen. The real editor continues to use Compose.
class PagesActivity : FragmentActivity() {
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        setContentView(FragmentContainerView(this).apply { id = android.R.id.custom })
        if (state == null) {
            supportFragmentManager.beginTransaction().setReorderingAllowed(true)
                .add(android.R.id.custom, PageFragment::class.java, null, "A").commitNow()
        }
    }

    fun swap(keep: Boolean) {
        val change = supportFragmentManager.beginTransaction().setReorderingAllowed(true)
            .replace(android.R.id.custom, PageFragment::class.java, null, "B")
        if (keep) change.addToBackStack("from A")
        change.commit()
    }
}

class PageFragment : Fragment() {
    var created = 0
        private set
    var released = 0
        private set

    override fun onCreateView(inflater: LayoutInflater, parent: ViewGroup?, state: Bundle?): View {
        created++
        return TextView(requireContext()).apply { text = "${this@PageFragment.tag} #$created" }
    }

    override fun onDestroyView() {
        released++
        super.onDestroyView()
    }
}
