package learn.boot;

import learn.label.Label;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;

@AutoConfiguration
@ConditionalOnClass(Label.class)
@ConditionalOnProperty(name = "notes.enabled", havingValue = "true", matchIfMissing = true)
public class LabelConfiguration {
    @Bean
    @ConditionalOnMissingBean(Label.class)
    Label defaultLabel() {
        return text -> "note: " + text;
    }
}
