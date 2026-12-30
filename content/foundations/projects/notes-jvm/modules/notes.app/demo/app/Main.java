package demo.app;
import demo.api.Label;
import java.util.ServiceLoader;

public class Main {
    public static void main(String[] args) {
        System.out.println(Main.class.getModule().getName());
        System.out.println(ServiceLoader.load(Label.class).findFirst().map(Label::text).orElse("missing"));
    }
}
