import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class Lost {
    private static volatile int split;
    private static final AtomicInteger whole = new AtomicInteger();
    private static final CountDownLatch bothRead = new CountDownLatch(2);

    static int add() throws InterruptedException {
        int before = split;
        bothRead.countDown();
        if (!bothRead.await(5, TimeUnit.SECONDS)) {
            throw new IllegalStateException("two workers must reach the gate");
        }
        split = before + 1;
        whole.incrementAndGet();
        return before;
    }

    public static void main(String[] args) throws Exception {
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Future<Integer> first = pool.submit(Lost::add);
            Future<Integer> second = pool.submit(Lost::add);
            System.out.println("read " + first.get() + " " + second.get());
            System.out.println("separate " + split + " whole " + whole.get());
            if (split != 1 || whole.get() != 2) throw new AssertionError();
        }
    }
}
