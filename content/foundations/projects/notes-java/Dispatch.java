class Dispatch {
    interface Readable { default String read() { return "page"; } }
    interface Named { String name(); }
    interface Entry extends Named, Readable {}

    static class Base {
        String actualType() { return super.getClass().getSimpleName(); }
    }
    abstract static class EntryBase extends Base implements Entry {
        private final int id;
        EntryBase(int id) { this.id = id; }
        public int id() { return id; }
        public abstract String name();
    }
    static class Note extends EntryBase {
        Note(int id) { super(id); }
        @Override public String name() { return "note " + id(); }
    }

    static String show(Base x) { return "Base"; }
    static String show(Note x) { return "Note"; }

    public static void main(String[] args) {
        EntryBase ref = new Note(7);
        System.out.println(ref.read() + " " + ref.name());
        System.out.println(show(ref) + " " + ref.actualType());
    }
}
