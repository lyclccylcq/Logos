class Exit {
    static int pick() {
        try {
            System.out.print("try ");
            return 7;
        } finally {
            System.out.print("finally ");
            // Intentionally overwrites the earlier return. Avoid this in application code.
            return 9;
        }
    }

    public static void main(String[] args) {
        int n = pick();
        System.out.println(n);
        assert n == 7 : "the earlier return was lost";
        System.out.println("end");
    }
}
