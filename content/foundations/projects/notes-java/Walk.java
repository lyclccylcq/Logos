import java.util.ArrayList;
import java.util.Arrays;
import java.util.Iterator;
import java.util.List;

public class Walk {
    public static void main(String[] args) {
        List<String> titles = new ArrayList<>(Arrays.asList("A", "", "B"));
        Iterator<String> cursor = titles.iterator();
        System.out.println(cursor.hasNext() + " " + cursor.hasNext());
        while (cursor.hasNext()) {
            String current = cursor.next();
            System.out.println("read [" + current + "]");
            if (current.isEmpty()) cursor.remove();
        }
        System.out.println(titles);
    }
}
