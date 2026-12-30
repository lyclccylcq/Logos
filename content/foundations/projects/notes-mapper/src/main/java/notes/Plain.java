package notes;

import java.util.function.Function;
import javax.sql.DataSource;
import org.apache.ibatis.exceptions.TooManyResultsException;
import org.apache.ibatis.mapping.Environment;
import org.apache.ibatis.session.Configuration;
import org.apache.ibatis.session.SqlSessionFactory;
import org.apache.ibatis.session.SqlSessionFactoryBuilder;
import org.apache.ibatis.transaction.jdbc.JdbcTransactionFactory;

final class Plain {
    private final SqlSessionFactory sessions;

    Plain(DataSource db) {
        var environment = new Environment("lab", new JdbcTransactionFactory(), db);
        var config = new Configuration(environment);
        config.addMapper(Notes.class);
        sessions = new SqlSessionFactoryBuilder().build(config);
    }

    // Only the work varies. This method owns the transaction and the session.
    <T> T run(Function<Notes, T> work) {
        try (var session = sessions.openSession(false)) {
            try {
                T result = work.apply(session.getMapper(Notes.class));
                session.commit();
                return result;
            } catch (RuntimeException failure) {
                session.rollback();
                throw failure;
            }
        }
    }

    void practice() {
        Lab.check("missing", run(mapper -> mapper.find(7)), null);
        try (var session = sessions.openSession(false)) {
            Notes mapper = session.getMapper(Notes.class);
            Lab.check("pending affected", mapper.add(7, "A"), 1);
            Lab.check("inside transaction", mapper.find(7), "A");
            session.rollback();
        }
        Lab.check("after rollback", run(mapper -> mapper.find(7)), null);
        Lab.check("committed affected", run(mapper -> mapper.add(7, "A")), 1);
        Lab.check("after commit", run(mapper -> mapper.find(7)), "A");

        run(mapper -> mapper.add(8, "B"));
        try {
            run(Notes::onlyBody);
            throw new AssertionError("Expected a cardinality error for two rows");
        } catch (TooManyResultsException expected) {
            System.out.println("two rows -> TooManyResultsException");
        }
    }

    // Deliberate misuse, confined to this disposable H2 database. Never adapt
    // this path for application updates. Observe the actual SQL and final row.
    void mismatch() {
        try (var session = sessions.openSession(false)) {
            int affected = session.insert("notes.Notes.add", java.util.Map.of("id", 7, "body", "A"));
            Lab.check("proper insert", affected, 1);
            session.rollback();
        }
        Lab.check("proper after rollback", run(m -> m.find(7)), null);

        try (var session = sessions.openSession(false)) {
            Object wrong = session.selectOne("notes.Notes.add", java.util.Map.of("id", 7, "body", "A"));
            Lab.check("wrong return", wrong, null);
            Lab.check("wrong inside", session.getMapper(Notes.class).find(7), "A");
            session.rollback();
        }
        Lab.check("wrong after close", run(m -> m.find(7)), "A");
    }
}
