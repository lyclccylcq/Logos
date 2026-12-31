package notes;

import org.springframework.beans.factory.BeanCurrentlyInCreationException;
import org.springframework.beans.factory.BeanCreationException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

final class Wiring {
    static class Left { Left(Right right) {} }
    static class Right { Right(Left left) {} }

    static class Draft { @Autowired Index index; }
    static class Index { @Autowired Draft draft; }

    static void run() {
        inspect(false);
        inspect(true);
        try (var ctx = new AnnotationConfigApplicationContext()) {
            ctx.getDefaultListableBeanFactory().setAllowCircularReferences(true);
            ctx.register(Left.class, Right.class);
            ctx.refresh();
            throw new AssertionError("expected constructor cycle");
        } catch (BeanCreationException e) {
            if (!(e.getMostSpecificCause() instanceof BeanCurrentlyInCreationException)) throw e;
            System.out.println("constructor cycle: rejected");
        }
    }

    private static void inspect(boolean allowEarly) {
        try (var ctx = new AnnotationConfigApplicationContext()) {
            var factory = ctx.getDefaultListableBeanFactory();
            factory.setAllowCircularReferences(allowEarly);
            ctx.registerBean("draft", Draft.class);
            ctx.registerBean("index", Index.class);
            var recipe = factory.getBeanDefinition("draft");
            System.out.println("before refresh: definition=" + recipe.isSingleton()
                    + ", instance=" + factory.containsSingleton("draft"));
            ctx.refresh();
            var draft = ctx.getBean(Draft.class);
            if (!allowEarly || draft.index.draft != draft) throw new AssertionError("unexpected graph");
            System.out.println("fields, early reference allowed: same instance");
        } catch (BeanCreationException e) {
            if (allowEarly || !(e.getMostSpecificCause() instanceof BeanCurrentlyInCreationException)) throw e;
            System.out.println("fields, early reference refused: rejected");
        }
    }
}
