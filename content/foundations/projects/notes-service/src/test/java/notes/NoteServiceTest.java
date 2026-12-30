package notes;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;

@SpringBootTest(webEnvironment = RANDOM_PORT)
class NoteServiceTest {
    @LocalServerPort int port;
    @Autowired JdbcTemplate db;

    private final HttpClient client = HttpClient.newHttpClient();

    private HttpRequest.Builder request(int id) {
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/notes/" + id))
                          .timeout(Duration.ofSeconds(10));
    }

    private HttpRequest put(int id, String text) {
        return request(id).header("Content-Type", "text/plain;charset=UTF-8")
                          .PUT(HttpRequest.BodyPublishers.ofString(text)).build();
    }

    private String check(HttpRequest req, int code) throws Exception {
        var response = client.send(req, HttpResponse.BodyHandlers.ofString());
        assertEquals(code, response.statusCode(), req.toString());
        return response.body();
    }

    private void count(int id, int expected) {
        assertEquals(expected, db.queryForObject(
            "select count(*) from notes where id = ?", Integer.class, id));
        assertEquals(expected, db.queryForObject(
            "select count(*) from receipts where note_id = ?", Integer.class, id));
    }

    @Test
    void saveReplayAndConflict() throws Exception {
        check(request(7).GET().build(), 404);
        assertEquals("A", check(put(7, " A "), 201));
        assertEquals("A", check(put(7, "A"), 200));
        assertEquals("different text", check(put(7, "B"), 409));
        assertEquals("A", check(request(7).GET().build(), 200));
        count(7, 1);
        System.out.println("replay = 404 201 200 409 200 A rows 1/1");
    }

    @Test
    void invalidInputDoesNotWrite() throws Exception {
        check(put(8, "   "), 400);
        check(put(8, "A".repeat(101)), 400);
        check(put(0, "A"), 400);
        count(8, 0);
        count(0, 0);
        System.out.println("invalid = 400 400 400 rows 0/0");
    }

    @Test
    void rollbackWhenReceiptFails() throws Exception {
        db.execute("alter table receipts add constraint simulated_failure check (note_id <> 9)");
        try {
            assertEquals("write failed", check(put(9, "C"), 500));
            check(request(9).GET().build(), 404);
            count(9, 0);
        } finally {
            db.execute("alter table receipts drop constraint simulated_failure");
        }
        check(put(9, "C"), 201);
        count(9, 1);
        System.out.println("rollback = 500 404 rows 0/0 retry 201 rows 1/1");
    }

    @Test
    void overlappingSubmissions() {
        var first = client.sendAsync(put(10, "D"), HttpResponse.BodyHandlers.ofString());
        var second = client.sendAsync(put(10, "D"), HttpResponse.BodyHandlers.ofString());
        var codes = Stream.of(first.join(), second.join())
            .map(HttpResponse::statusCode).sorted().toList();
        assertEquals(java.util.List.of(200, 201), codes);
        count(10, 1);
        System.out.println("overlap = " + codes + " rows 1/1");
    }

    @Test
    void chineseAndBoundary() throws Exception {
        String body = "笔记".repeat(50);
        assertEquals(body, check(put(11, body), 201));
        assertEquals(body, check(request(11).GET().build(), 200));
        count(11, 1);
        System.out.println("boundary = 201 200 length 100 rows 1/1");
    }
}
