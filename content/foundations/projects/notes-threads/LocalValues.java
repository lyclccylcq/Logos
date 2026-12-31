import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class LocalValues {
    public static void main(String[] args) throws Exception {
        AtomicInteger created = new AtomicInteger();
        ThreadLocal<String> user = ThreadLocal.withInitial(
            () -> "new" + created.incrementAndGet());
        try (ExecutorService pool = Executors.newSingleThreadExecutor()) {
            System.out.println(pool.submit(user::get).get());
            pool.submit(() -> user.set(null)).get();
            System.out.println(pool.submit(user::get).get());
            pool.submit(() -> user.remove()).get();
            System.out.println(pool.submit(user::get).get());
            pool.submit(() -> user.set("A")).get();
            System.out.println(pool.submit(user::get).get());

            Future<?> bad = pool.submit(() -> {
                try {
                    user.set("B");
                    throw new IllegalArgumentException("rejected");
                } finally {
                    user.remove();
                }
            });
            try {
                bad.get();
                throw new AssertionError("expected failure");
            } catch (ExecutionException e) {
                System.out.println(e.getCause().getMessage());
            }
            System.out.println(pool.submit(user::get).get());
            pool.submit(user::remove).get();
            if (created.get() != 3) throw new AssertionError();
        }
    }
}
