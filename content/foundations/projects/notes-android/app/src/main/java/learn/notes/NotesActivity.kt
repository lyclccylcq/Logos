package learn.notes

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.material3.MaterialTheme
import androidx.lifecycle.LifecycleEventObserver

class NotesActivity : ComponentActivity() {
    private val model by viewModels<NotesModel>()
    private val preview = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { response ->
        if (response.resultCode == Activity.RESULT_OK) {
            response.data?.getStringExtra("text")?.let(model::edit)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val instance = System.identityHashCode(this)
        lifecycle.addObserver(LifecycleEventObserver { _, event ->
            Log.i("NotesLab", "page=$instance $event")
        })
        setContent {
            MaterialTheme {
                Editor(model) { text ->
                    preview.launch(Intent(this, PreviewActivity::class.java).putExtra("text", text))
                }
            }
        }
    }
}
