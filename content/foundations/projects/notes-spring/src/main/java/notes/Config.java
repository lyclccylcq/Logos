package notes;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.transaction.annotation.EnableTransactionManagement;

import javax.sql.DataSource;

@Configuration
@EnableTransactionManagement
public class Config {
    @Bean
    Label shortLabel() { return text -> "note: " + text; }

    @Bean
    Label longLabel() { return text -> "study note: " + text; }

    @Bean
    NotesService service(@Qualifier("shortLabel") Label label, JdbcTemplate db) {
        return new NotesService(label, db);
    }

    @Bean
    DataSource dataSource() {
        // 每次启动使用新的内存库。关闭进程后不再保留练习记录。
        String db = "jdbc:h2:mem:study" + System.nanoTime() + ";DB_CLOSE_DELAY=-1";
        return new DriverManagerDataSource(db);
    }

    @Bean
    JdbcTemplate jdbc(DataSource source) { return new JdbcTemplate(source); }

    @Bean
    DataSourceTransactionManager transactionManager(DataSource source) {
        return new DataSourceTransactionManager(source);
    }
}
