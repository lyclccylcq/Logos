import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

class Four {
    public static void main(String[] args) throws Exception {
        AtomicInteger value = new AtomicInteger();
        AtomicInteger writes = new AtomicInteger();
        int[] steps = {1, 1, -1, -1};
        Future<?>[] jobs = new Future<?>[steps.length];
        ExecutorService pool = Executors.newFixedThreadPool(4);
        CountDownLatch go = new CountDownLatch(1);
        try {
            for (int i = 0; i < steps.length; i++) {
                int step = steps[i];
                jobs[i] = pool.submit(() -> {
                    go.await();
                    for (int j = 0; j < 1000; j++) {
                        value.addAndGet(step);
                        writes.incrementAndGet();
                    }
                    return null;
                });
            }
            go.countDown();
            for (Future<?> job : jobs) job.get(10, TimeUnit.SECONDS);
            System.out.println("updates = " + writes.get() + ", total = " + value.get());
            if (writes.get() != 4000 || value.get() != 0) throw new AssertionError("check steps");
        } finally {
            pool.shutdownNow();
        }
    }
}
