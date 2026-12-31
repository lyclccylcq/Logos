import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.nio.charset.StandardCharsets;
import java.util.List;

public class Client {
    public static void main(String[] args) throws Exception {
        var url = URI.create("http://127.0.0.1:" + Integer.parseInt(args[0]) + "/v1/route");
        var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
        // Only fixed, synthetic inputs. Use a JSON library for variable input.
        var samples = List.of(
            "{\"id\":\"r1\",\"text\":\"几点\"}",
            "{\"id\":\"r1\",\"text\":\"几点\"}",
            "{\"id\":\"r1\",\"text\":\"票价\"}",
            "{\"id\":\"r2\",\"text\":\"票价\"}",
            "{\"id\":\"r3\"}"
        );
        int[] expected = {200, 200, 409, 200, 422};
        for (int i = 0; i < samples.size(); i++) {
            var request = HttpRequest.newBuilder(url)
                .timeout(Duration.ofSeconds(3))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(samples.get(i), StandardCharsets.UTF_8))
                .build();
            var reply = client.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            System.out.println(reply.statusCode() + " " + reply.body());
            if (reply.statusCode() != expected[i]) throw new AssertionError("sample " + i);
        }
    }
}
