import java.util.concurrent.atomic.*;

public class Version {
    public static void main(String[] args) {
        // 停在记录旧期望值这一步，顺序模拟其他人先做两次更新。
        Object a = new Object(), b = new Object(), c = new Object();
        AtomicReference<Object> plain = new AtomicReference<>(a);
        AtomicStampedReference<Object> tagged = new AtomicStampedReference<>(a, 0);
        int[] stamp = new int[1];
        Object old = tagged.get(stamp);
        plain.set(b);
        plain.set(a);
        tagged.set(b, 1);
        tagged.set(a, 2);

        boolean same = plain.compareAndSet(old, c);
        boolean stale = tagged.compareAndSet(old, c, stamp[0], 3);
        boolean fresh = tagged.compareAndSet(a, c, 2, 3);
        System.out.println("plain " + same + " stale " + stale + " fresh " + fresh);
        if (!same || stale || !fresh) throw new AssertionError();
    }
}
