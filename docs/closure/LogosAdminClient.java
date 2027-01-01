import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.Duration;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.function.Supplier;

/**
 * Java 21 adapter for a native Closure panel. Supply the token from secure
 * storage. Parse the UTF-8 JSON on the application side. Never log responses
 * containing an invitation. No UI, JSON library or browser session required.
 */
public final class LogosAdminClient implements AutoCloseable {
    private final URI base;
    private final Supplier<String> credential;
    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();

    public LogosAdminClient(URI base, Supplier<String> credential) {
        boolean local = "http".equals(base.getScheme()) && "127.0.0.1".equals(base.getHost());
        if (!(local || "https".equals(base.getScheme())) || base.getHost() == null
                || base.getUserInfo() != null || base.getQuery() != null || base.getFragment() != null
                || !"/api/admin/v1/".equals(base.getRawPath())) {
            throw new IllegalArgumentException("Expected a trusted URL ending in /api/admin/v1/");
        }
        this.base = base;
        this.credential = credential;
    }

    public CompletableFuture<String> users() { return request("users", null); }
    public CompletableFuture<String> invites() { return request("invites", null); }
    public CompletableFuture<String> events() { return request("events", null); }

    public CompletableFuture<String> createInvite(int maxUses, int days) {
        if (maxUses < 1 || maxUses > 20 || days < 1 || days > 30)
            throw new IllegalArgumentException("Expected 1–20 uses and 1–30 days");
        return request("invites", "{\"maxUses\":" + maxUses + ",\"days\":" + days + "}");
    }

    public CompletableFuture<String> revokeInvite(UUID id) {
        return request("invites/revoke", "{\"id\":\"" + id + "\"}");
    }

    public CompletableFuture<String> setDisabled(UUID id, boolean disabled) {
        return request("users/status", "{\"id\":\"" + id + "\",\"disabled\":" + disabled + "}");
    }

    public CompletableFuture<String> resetAccess(UUID id) {
        return request("users/reset", "{\"id\":\"" + id + "\"}");
    }

    public CompletableFuture<String> rename(UUID id, String username) {
        String name = Normalizer.normalize(username.strip(), Normalizer.Form.NFKC).toLowerCase(Locale.ROOT);
        if (name.length() > 32 || !name.matches("[a-z\\p{IsHan}][a-z0-9_\\p{IsHan}-]*"))
            throw new IllegalArgumentException("Invalid username");
        return request("users/rename", "{\"id\":\"" + id + "\",\"username\":\"" + name + "\"}");
    }

    private CompletableFuture<String> request(String path, String json) {
        String token = credential.get();
        if (token == null || !token.matches("loga_[A-Za-z0-9_-]{43}"))
            throw new IllegalStateException("Missing or invalid Logos client credential");
        HttpRequest.Builder request = HttpRequest.newBuilder(base.resolve(path))
                .timeout(Duration.ofSeconds(20))
                .header("Authorization", "Bearer " + token)
                .header("Accept", "application/json");
        if (json != null) {
            request.header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8));
        }
        return http.sendAsync(request.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8))
                .thenApply(response -> {
                    if (response.statusCode() != 200) throw new ApiException(response.statusCode());
                    return response.body();
                });
    }

    public static final class ApiException extends RuntimeException {
        public final int status;
        ApiException(int status) {
            super("Logos management API HTTP " + status);
            this.status = status;
        }
    }

    @Override public void close() { http.close(); }
}
