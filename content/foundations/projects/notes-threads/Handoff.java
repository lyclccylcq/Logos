import java.util.concurrent.*;

class Handoff {
    private boolean workerTurn = true;
    private final StringBuilder trace = new StringBuilder();

    private synchronized void take(boolean worker) throws InterruptedException {
        while (workerTurn != worker) wait();
        int times = worker ? 10 : 100;
        for (int i = 0; i < times; i++) trace.append(worker ? 'W' : 'M');
        workerTurn = !workerTurn;
        notifyAll();
    }

    public static void main(String[] args) throws Exception {
        Handoff pair = new Handoff();
        // Guard this exercise against a missing notification when experimenting.
        Thread main = Thread.currentThread();
        ScheduledExecutorService watchdog = Executors.newSingleThreadScheduledExecutor();
        ScheduledFuture<?> timeout = watchdog.schedule(main::interrupt, 10, TimeUnit.SECONDS);
        FutureTask<Void> job = new FutureTask<>(() -> {
            for (int i = 0; i < 50; i++) pair.take(true);
            return null;
        });
        Thread worker = new Thread(job, "writer");
        try {
            worker.start();
            for (int i = 0; i < 50; i++) pair.take(false);
            job.get(10, TimeUnit.SECONDS);
            String oneRound = "W".repeat(10) + "M".repeat(100);
            System.out.println("actions = " + pair.trace.length());
            if (!pair.trace.toString().equals(oneRound.repeat(50))) {
                throw new AssertionError("unexpected order");
            }
            System.out.println("50 rounds verified");
        } finally {
            timeout.cancel(false);
            watchdog.shutdownNow();
            worker.interrupt();
            worker.join();
        }
    }
}
