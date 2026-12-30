package notes;

import java.util.Objects;
import org.h2.jdbcx.JdbcDataSource;
import org.springframework.jdbc.core.JdbcTemplate;

public class Lab {
    public static void main(String[] args) throws Exception {
        var db = new JdbcDataSource();
        db.setURL("jdbc:h2:mem:practice;DB_CLOSE_DELAY=-1");
        var jdbc = new JdbcTemplate(db);
        jdbc.execute("CREATE TABLE notes(id INT PRIMARY KEY, body VARCHAR(80) NOT NULL)");
        var plain = new Plain(db);
        if (Boolean.getBoolean("mistake")) {
            plain.mismatch();
            check("independent count", jdbc.queryForObject("SELECT COUNT(*) FROM notes", Integer.class), 1);
            return;
        }
        plain.practice();
        new Managed(db).practice();
        check("final count", jdbc.queryForObject("SELECT COUNT(*) FROM notes", Integer.class), 3);
    }

    static void check(String label, Object actual, Object expected) {
        System.out.println(label + " = " + actual);
        if (!Objects.equals(actual, expected))
            throw new AssertionError(label + " expected " + expected + " but got " + actual);
    }
}
