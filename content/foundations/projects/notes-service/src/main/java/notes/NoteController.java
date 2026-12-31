package notes;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(value = "/notes/{id}", produces = "text/plain;charset=UTF-8")
public class NoteController {
    private final Notes notes;

    public NoteController(Notes notes) {
        this.notes = notes;
    }

    @PutMapping(consumes = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> put(@PathVariable int id, @RequestBody String input) {
        String text = input.strip();
        if (id < 1 || text.isEmpty() || text.length() > 100)
            return ResponseEntity.badRequest().body("invalid input");

        try {
            notes.create(id, text);
            return ResponseEntity.status(201).body(text);
        } catch (DuplicateKeyException duplicate) {
            // create 已经退出事务。只读回已提交的结果，不执行覆盖。
            var stored = notes.find(id);
            if (stored.isEmpty()) return ResponseEntity.status(500).body("write failed");
            if (stored.get().equals(text)) return ResponseEntity.ok(text);
            return ResponseEntity.status(409).body("different text");
        } catch (DataIntegrityViolationException failed) {
            return ResponseEntity.status(500).body("write failed");
        }
    }

    @GetMapping
    public ResponseEntity<String> get(@PathVariable int id) {
        return ResponseEntity.of(notes.find(id));
    }
}
