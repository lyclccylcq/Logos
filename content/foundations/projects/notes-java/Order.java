import java.util.*;

class Order {
    static class Note implements Comparable<Note> {
        final int id;
        Note(int id) { this.id = id; }
        public int compareTo(Note other) { return Integer.compare(id, other.id); }
        public boolean equals(Object other) {
            return other instanceof Note && id == ((Note) other).id;
        }
        public int hashCode() { return Integer.hashCode(id); }
        public String toString() { return Integer.toString(id); }
    }
    static class Star extends Note {
        Star(int id) { super(id); }
        @Override public int compareTo(Note other) {
            System.out.println("compare as Star");
            return super.compareTo(other);
        }
    }

    static class ById implements Comparator<Note> {
        @Override public int compare(Note left, Note right) {
            return Integer.compare(left.id, right.id);
        }
    }

    public static void main(String[] args) {
        Note first = new Note(2);
        Note next = new Star(1);
        System.out.println(next.compareTo(first));
        System.out.println(first.compareTo(next));
        Vector<Note> input = new Vector<>(Arrays.asList(first, next, new Note(2)));
        Set<Note> seen = new LinkedHashSet<>(input);
        System.out.println("insertion " + new Vector<>(seen));
        Set<Note> sorted = new TreeSet<>(new ById());
        sorted.addAll(input);
        System.out.println("by id " + sorted);
    }
}
