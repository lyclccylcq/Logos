class Heap {
    static volatile byte[] latest;

    public static void main(String[] args) {
        boolean big = args.length > 0 && "big".equals(args[0]);
        int bytes = big ? 768 * 1024 : 128 * 1024;
        int rounds = big ? 128 : 768;
        for (int n = 0; n < rounds; n++) latest = new byte[bytes];
        System.out.println("payload = " + (long) bytes * rounds);
        System.out.println("last array = " + latest.length);
    }
}
