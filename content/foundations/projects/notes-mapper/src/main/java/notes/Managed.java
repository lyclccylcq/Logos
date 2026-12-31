package notes;

import javax.sql.DataSource;
import org.mybatis.spring.SqlSessionFactoryBean;
import org.mybatis.spring.SqlSessionTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

final class Managed {
    private final TransactionTemplate tx;
    private final Notes mapper;

    Managed(DataSource db) throws Exception {
        var bean = new SqlSessionFactoryBean();
        bean.setDataSource(db);
        var sessions = bean.getObject();
        sessions.getConfiguration().addMapper(Notes.class);
        mapper = new SqlSessionTemplate(sessions).getMapper(Notes.class);
        tx = new TransactionTemplate(new DataSourceTransactionManager(db));
    }

    void practice() {
        tx.executeWithoutResult(status -> {
            Lab.check("spring affected", mapper.add(9, "C"), 1);
            status.setRollbackOnly();
        });
        Lab.check("spring rollback", mapper.find(9), null);
        tx.executeWithoutResult(status -> mapper.add(9, "C"));
        Lab.check("spring commit", mapper.find(9), "C");
    }
}
