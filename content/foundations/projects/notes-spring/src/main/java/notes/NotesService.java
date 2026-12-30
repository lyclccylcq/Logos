package notes;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

public class NotesService {
    private final Label label;
    private final JdbcTemplate db;

    public NotesService(Label label, JdbcTemplate db) {
        this.label = label;
        this.db = db;
        System.out.println("1 created");
    }

    @PostConstruct
    public void init() {
        db.execute("create table notes (title varchar(80) not null)");
        System.out.println("2 initialized");
    }

    public String preview(String text) {
        return label.format(text);
    }

    @Transactional
    public void add(String text, boolean simulateFailure) {
        db.update("insert into notes(title) values (?)", text);
        if (simulateFailure) throw new IllegalStateException("practice");
    }

    public void addBySelf(String text) {
        // 有意对照。普通类内调用没有再走外层事务代理。
        add(text, true);
    }

    public int count() {
        return db.queryForObject("select count(*) from notes", Integer.class);
    }

    @PreDestroy
    public void close() {
        System.out.println("7 closed");
    }
}
