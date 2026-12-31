import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

public class Totals {
    static final ConcurrentHashMap<String, Integer> bad = new ConcurrentHashMap<>();
    static final ConcurrentHashMap<String, Integer> good = new ConcurrentHashMap<>();
    static final LongAdder updates = new LongAdder();
    static final CountDownLatch reads = new CountDownLatch(2);

    static int add() throws InterruptedException {
        int before = bad.getOrDefault("A", 0);
        reads.countDown();
        if (!reads.await(5, TimeUnit.SECONDS)) throw new AssertionError("missing read");
        bad.put("A", before + 1);
        updates.increment();
        return good.merge("A", 1, Integer::sum);
    }

    public static void main(String[] args) throws Exception {
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Future<Integer> first = pool.submit(Totals::add);
            Future<Integer> second = pool.submit(Totals::add);
            first.get();
            second.get();
            System.out.println("separate " + bad.get("A") + " merged " + good.get("A")
                + " updates " + updates.sum());
            if (bad.get("A") != 1 || good.get("A") != 2 || updates.sum() != 2) {
                throw new AssertionError();
            }
        }
    }
}
