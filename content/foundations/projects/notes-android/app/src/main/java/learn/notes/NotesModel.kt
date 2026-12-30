package learn.notes

import android.app.Application
import android.database.sqlite.SQLiteException
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class NotesModel(app: Application, private val state: SavedStateHandle) : AndroidViewModel(app) {
    val draft = state.getStateFlow("text", "")
    private val _result = MutableStateFlow(ResultState())
    val result = _result.asStateFlow()
    private val _disk = MutableStateFlow("尚未读写本机记录")
    val disk = _disk.asStateFlow()
    private val _busy = MutableStateFlow(false)
    val busy = _busy.asStateFlow()

    fun edit(text: String) {
        if (text.length <= 80) state["text"] = text
    }

    fun race() {
        request(3500, "旧结果")
        request(250, "新结果")
    }

    private fun request(wait: Long, text: String) {
        val next = _result.value.start()
        _result.value = next
        viewModelScope.launch {
            delay(wait) // Simulate a reply. No network request.
            _result.value = _result.value.receive(next.active, text)
        }
    }

    fun local(save: Boolean) {
        if (_busy.value) return
        val text = draft.value
        _busy.value = true
        viewModelScope.launch {
            try {
                _disk.value = withContext(Dispatchers.IO) {
                    LocalNote(getApplication<Application>()).use { db ->
                        if (save) "写入完成，表内共 ${db.save(text)} 行"
                        else db.read()?.let { "本机记录为 $it" } ?: "本机没有记录"
                    }
                }
            } catch (e: SQLiteException) {
                _disk.value = "读写失败，保留草稿。请检查设备存储和表结构。"
            } finally {
                _busy.value = false
            }
        }
    }
}
