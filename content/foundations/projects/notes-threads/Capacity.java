import java.util.concurrent.*;

class Capacity {
    public static void main(String[] args) throws Exception {
        CountDownLatch release = new CountDownLatch(1);
        CountDownLatch running = new CountDownLatch(2);
        ThreadPoolExecutor pool = new ThreadPoolExecutor(
            1, 2, 10, TimeUnit.SECONDS, new ArrayBlockingQueue<>(1));
        Runnable work = () -> {
            running.countDown();
            try { release.await(); }
            catch (InterruptedException canceled) { Thread.currentThread().interrupt(); }
        };
        try {
            pool.execute(work);
            pool.execute(work);
            pool.execute(work);
            if (!running.await(5, TimeUnit.SECONDS)) throw new AssertionError("missing worker");
            System.out.println("workers = " + pool.getPoolSize() + ", queued = " + pool.getQueue().size());
            try {
                pool.execute(work);
                throw new AssertionError("expected a rejection");
            } catch (RejectedExecutionException expected) {
                System.out.println("fourth rejected");
            }
        } finally {
            release.countDown();
            pool.shutdown();
            if (!pool.awaitTermination(5, TimeUnit.SECONDS)) pool.shutdownNow();
        }
        System.out.println("completed = " + pool.getCompletedTaskCount());
    }
}
