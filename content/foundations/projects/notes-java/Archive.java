import java.io.*;

class Archive {
    static class Note implements Serializable {
        private static final long serialVersionUID = 1L;
        String title = "A";
        transient String preview = "draft";
    }

    public static void main(String[] args) throws IOException, ClassNotFoundException {
        Note before = new Note();
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (ObjectOutputStream out = new ObjectOutputStream(bytes)) {
            out.writeObject(before);
        }

        // Read only this example's own in-memory bytes. No user files or network input.
        try (ObjectInputStream in = new ObjectInputStream(new ByteArrayInputStream(bytes.toByteArray()))) {
            Note after = (Note) in.readObject();
            System.out.println(after.title + " " + after.preview);
            System.out.println(before == after);
        }
    }
}
