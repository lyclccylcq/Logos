package notes;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.Proxy;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import okhttp3.Cache;
import okhttp3.Call;
import okhttp3.Callback;
import okhttp3.Connection;
import okhttp3.Dispatcher;
import okhttp3.EventListener;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import retrofit2.Retrofit;

public class Loopback {
    static final CountDownLatch entered = new CountDownLatch(1);
    static final CountDownLatch release = new CountDownLatch(1);

    static void require(boolean ok, String reason) {
        if (!ok) throw new AssertionError(reason);
    }

    static void answer(HttpExchange exchange) throws IOException {
        try (exchange) {
            String path = exchange.getRequestURI().getPath();
            if (path.equals("/gate")) {
                entered.countDown();
                try {
                    require(release.await(15, TimeUnit.SECONDS), "gate timeout");
                } catch (InterruptedException error) {
                    Thread.currentThread().interrupt();
                    return;
                }
            }
            String text = switch (path) {
                case "/notes/7" -> "note 7";
                case "/notes/8" -> "note 8";
                case "/notes/9" -> "wrong format";
                default -> "ok";
            };
            byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Cache-Control",
                path.startsWith("/notes/") ? "public, max-age=600" : "no-store");
            exchange.sendResponseHeaders(200, bytes.length);
            exchange.getResponseBody().write(bytes);
        }
    }

    static void count(OkHttpClient common, String base) throws IOException {
        var apps = new AtomicInteger();
        var network = new AtomicInteger();
        Set<Connection> connections = ConcurrentHashMap.newKeySet();
        OkHttpClient client = common.newBuilder()
            .addInterceptor(chain -> {
                apps.incrementAndGet();
                return chain.proceed(chain.request());
            })
            .addNetworkInterceptor(chain -> {
                network.incrementAndGet();
                return chain.proceed(chain.request());
            })
            .eventListener(new EventListener() {
                @Override public void connectionAcquired(Call call, Connection connection) {
                    connections.add(connection);
                }
            }).build();
        NotesApi api = new Retrofit.Builder().baseUrl(base).client(client)
            .addConverterFactory(new NotesApi.Items()).build().create(NotesApi.class);
        for (int number : new int[] {7, 7, 8}) {
            var call = api.get(number);
            String path = call.request().url().encodedPath();
            var response = call.execute();
            require(response.isSuccessful() && response.body().number() == number, path);
            boolean fromCache = response.raw().cacheResponse() != null;
            System.out.println(path + " cache " + fromCache);
        }
        System.out.println("application " + apps + " network " + network +
                           " distinct connections " + connections.size());
        require(apps.get() == 3 && network.get() == 2, "check the cache policy");
        try {
            api.get(9).execute();
            throw new AssertionError("expected a format error");
        } catch (IOException error) {
            if (!"invalid note format".equals(error.getMessage())) throw error;
            System.out.println("HTTP 200, conversion failed");
        }
    }

    static CompletableFuture<Integer> enqueue(OkHttpClient client, String url) {
        var result = new CompletableFuture<Integer>();
        client.newCall(new Request.Builder().url(url).build()).enqueue(new Callback() {
            @Override public void onFailure(Call call, IOException error) {
                result.completeExceptionally(error);
            }
            @Override public void onResponse(Call call, Response response) {
                try (response) {
                    result.complete(response.code());
                }
            }
        });
        return result;
    }

    static void queue(OkHttpClient client, String base) throws Exception {
        Dispatcher dispatcher = client.dispatcher();
        dispatcher.setMaxRequests(1);
        var first = enqueue(client, base + "gate");
        try {
            require(entered.await(10, TimeUnit.SECONDS), "first request never arrived");
            var second = enqueue(client, base + "next");
            System.out.println("running " + dispatcher.runningCallsCount() +
                               " queued " + dispatcher.queuedCallsCount());
            require(dispatcher.queuedCallsCount() == 1, "second async call should wait");
            Request request = new Request.Builder().url(base + "sync").build();
            try (Response response = client.newCall(request).execute()) {
                System.out.println("sync " + response.code() + " queued " + dispatcher.queuedCallsCount());
                require(response.code() == 200 && !second.isDone(), "unexpected order");
            }
            release.countDown();
            int a = first.get(10, TimeUnit.SECONDS);
            int b = second.get(10, TimeUnit.SECONDS);
            System.out.println("async " + a + " " + b);
            require(a == 200 && b == 200, "failed async calls");
        } finally {
            release.countDown();
        }
    }

    public static void main(String[] args) throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        var workers = Executors.newFixedThreadPool(2);
        server.setExecutor(workers);
        server.createContext("/", Loopback::answer);
        server.start();
        Path path = Files.createTempDirectory("notes-http-");
        Cache cache = new Cache(path.toFile(), 2 * 1024 * 1024L);
        OkHttpClient client = new OkHttpClient.Builder().proxy(Proxy.NO_PROXY)
            .cache(cache).callTimeout(20, TimeUnit.SECONDS).build();
        try {
            String base = "http://127.0.0.1:" + server.getAddress().getPort() + "/";
            count(client, base);
            queue(client, base);
        } finally {
            release.countDown();
            client.dispatcher().cancelAll();
            client.dispatcher().executorService().shutdownNow();
            client.connectionPool().evictAll();
            server.stop(0);
            workers.shutdownNow();
            cache.delete();
            Files.deleteIfExists(path);
        }
    }
}
