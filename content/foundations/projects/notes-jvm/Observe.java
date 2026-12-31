import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

class Observe {
    private static volatile long total;

    static void calculate(CountDownLatch release) throws InterruptedException {
        while (release.getCount() != 0) {
            for (int i = 1; i <= 10000; i++) total += i;
            Thread.sleep(5);
        }
    }

    public static void main(String[] args) throws Exception {
        CountDownLatch release = new CountDownLatch(1);
        Thread worker = new Thread(() -> {
            try {
                calculate(release);
            } catch (InterruptedException canceled) {
                Thread.currentThread().interrupt();
            }
        }, "notes-reader");
        worker.start();
        try {
            System.out.println("practice pid = " + ProcessHandle.current().pid());
            System.out.flush();
            int seconds = args.length == 0 ? 60 : 10;
            release.await(seconds, TimeUnit.SECONDS);
        } finally {
            release.countDown();
            worker.join();
        }
        System.out.println("finished = " + (total > 0));
    }
}
