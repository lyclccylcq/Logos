import java.util.ArrayList;
import java.util.concurrent.*;

public class Signals {
    public static void main(String[] args) throws Exception {
        CountDownLatch done = new CountDownLatch(3);
        System.out.println("before " + done.await(0, TimeUnit.SECONDS));
        ArrayList<Future<Integer>> receipts = new ArrayList<>();
        try (ExecutorService pool = Executors.newSingleThreadExecutor()) {
            for (int i = 1; i <= 3; i++) {
                int ticket = i;
                receipts.add(pool.submit(() -> {
                    try {
                        if (ticket == 2) throw new IllegalStateException("unavailable");
                        return ticket;
                    } finally {
                        done.countDown();
                    }
                }));
            }
            if (!done.await(5, TimeUnit.SECONDS)) throw new AssertionError("missing signal");
            int ok = 0;
            for (Future<Integer> receipt : receipts) {
                try {
                    System.out.println("ok " + receipt.get());
                    ok++;
                } catch (ExecutionException failure) {
                    System.out.println("failed " + failure.getCause().getMessage());
                }
            }
            System.out.println("remaining " + done.getCount() + " successes " + ok);
            if (ok != 2 || done.getCount() != 0) throw new AssertionError();
        }
    }
}
