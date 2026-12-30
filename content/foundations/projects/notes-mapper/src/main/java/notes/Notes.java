package notes;

import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

public interface Notes {
    @Insert("INSERT INTO notes(id, body) VALUES(#{id}, #{body})")
    int add(@Param("id") int id, @Param("body") String body);

    @Select("SELECT body FROM notes WHERE id = #{id}")
    String find(@Param("id") int id);

    @Select("SELECT body FROM notes ORDER BY id")
    String onlyBody();
}
