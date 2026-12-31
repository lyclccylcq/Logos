import java.math.BigDecimal;
import java.math.BigInteger;
import java.math.RoundingMode;

class Amounts {
    static BigDecimal share(String amount, int people) {
        if (people <= 0) throw new IllegalArgumentException("people must be positive");
        return new BigDecimal(amount).divide(BigDecimal.valueOf(people), 2, RoundingMode.HALF_UP);
    }

    public static void main(String[] args) {
        BigInteger n = new BigInteger("10000000000");
        System.out.println("plus one = " + n.add(BigInteger.ONE));
        System.out.println("square = " + n.multiply(n));
        BigDecimal part = share("10.00", 3);
        BigDecimal left = new BigDecimal("10.00").subtract(part.multiply(BigDecimal.valueOf(3)));
        System.out.println("share = " + part + ", left = " + left);
        try {
            share("10.00", 0);
            throw new AssertionError("expected rejection");
        } catch (IllegalArgumentException invalid) {
            System.out.println(invalid.getMessage());
        }
    }
}
