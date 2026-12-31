import java.util.concurrent.*;
import java.util.concurrent.locks.*;

public class Locks {
    static boolean probe(Lock lock) {
        if (!lock.tryLock()) return false;
        try {
            return true;
        } finally {
            lock.unlock();
        }
    }

    public static void main(String[] args) throws Exception {
        ReentrantReadWriteLock pair = new ReentrantReadWriteLock();
        Lock read = pair.readLock(), write = pair.writeLock();
        try (ExecutorService other = Executors.newSingleThreadExecutor()) {
            read.lock();
            try {
                boolean second = other.submit(() -> probe(read)).get();
                boolean writer = other.submit(() -> probe(write)).get();
                System.out.println("other read " + second + " write " + writer);
                if (!second || writer) throw new AssertionError();
            } finally {
                read.unlock();
            }
            write.lock();
            try {
                write.lock();
                try {
                    System.out.println("holds " + pair.getWriteHoldCount());
                } finally {
                    write.unlock();
                }
                System.out.println("holds " + pair.getWriteHoldCount());
                if (other.submit(() -> probe(read)).get()) throw new AssertionError();
            } finally {
                write.unlock();
            }
            System.out.println("holds " + pair.getWriteHoldCount());
            System.out.println("after " + other.submit(() -> probe(write)).get());
        }
    }
}
