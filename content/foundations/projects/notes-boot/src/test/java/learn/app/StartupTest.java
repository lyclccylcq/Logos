package learn.app;

import learn.label.Label;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.test.context.FilteredClassLoader;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Configuration;
import static org.assertj.core.api.Assertions.assertThat;

class StartupTest {
    // Discover the starter through the actual imports file, without component scanning.
    @Configuration(proxyBeanMethods = false)
    @EnableAutoConfiguration
    static class App {}

    private final ApplicationContextRunner runner =
        new ApplicationContextRunner().withUserConfiguration(App.class);

    @Test void defaultIsAvailable() {
        runner.run(ctx -> {
            assertThat(ctx).hasSingleBean(Label.class);
            assertThat(ctx.getBean(Label.class).format("A")).isEqualTo("note: A");
            System.out.println("default = note: A");
        });
    }

    @Test void customBeanWins() {
        runner.withBean(Label.class, () -> text -> "custom: " + text).run(ctx -> {
            assertThat(ctx).hasSingleBean(Label.class).doesNotHaveBean("defaultLabel");
            assertThat(ctx.getBean(Label.class).format("A")).isEqualTo("custom: A");
            System.out.println("user = custom: A");
        });
    }

    @Test void missingLibrary() {
        runner.withClassLoader(new FilteredClassLoader(Label.class)).run(ctx -> {
            assertThat(ctx).hasNotFailed().doesNotHaveBean("defaultLabel");
            System.out.println("missing class = absent");
        });
    }

    @Test void switchIsOff() {
        runner.withPropertyValues("notes.enabled=false").run(ctx -> {
            assertThat(ctx).doesNotHaveBean(Label.class);
            System.out.println("disabled = absent");
        });
    }
}
