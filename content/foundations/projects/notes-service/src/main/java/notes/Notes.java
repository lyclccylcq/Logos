package notes;

import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class Notes {
    private final JdbcTemplate db;

    public Notes(JdbcTemplate db) {
        this.db = db;
    }

    @Transactional
    public void create(int id, String text) {
        db.update("insert into notes(id, body) values (?, ?)", id, text);
        db.update("insert into receipts(note_id) values (?)", id);
    }

    public Optional<String> find(int id) {
        return db.queryForList("select body from notes where id = ?", String.class, id)
                 .stream().findFirst();
    }
}
