import java.util.*;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import org.apache.kafka.clients.admin.*;
import org.apache.kafka.clients.producer.*;
import org.apache.kafka.common.config.ConfigResource;
import org.apache.kafka.common.errors.NotEnoughReplicasException;
import org.apache.kafka.common.serialization.StringSerializer;

public class ReplicaGate {
    static final String topic = "pair";

    static void waitForBrokers(Admin admin) throws Exception {
        for (int i = 0; i < 80; i++) {
            if (admin.describeCluster().nodes().get(10, TimeUnit.SECONDS).size() == 2) return;
            Thread.sleep(250);
        }
        throw new AssertionError("waiting for both brokers");
    }

    static void checkPartition(Admin admin, int wanted) throws Exception {
        var key = new ConfigResource(ConfigResource.Type.TOPIC, topic);
        var config = admin.describeConfigs(List.of(key)).all().get(15, TimeUnit.SECONDS).get(key);
        if (!config.get("min.insync.replicas").value().equals("2"))
            throw new AssertionError("expected min 2");
        for (int i = 0; i < 120; i++) {
            var part = admin.describeTopics(List.of(topic)).allTopicNames()
                .get(10, TimeUnit.SECONDS).get(topic).partitions().getFirst();
            if (part.leader() != null && part.leader().id() == 1
                && part.replicas().size() == 2 && part.isr().size() == wanted) {
                System.out.print("replicas 2 min 2 in-sync " + wanted + " ");
                return;
            }
            Thread.sleep(250);
        }
        throw new AssertionError("unexpected replica state");
    }

    public static void main(String[] args) throws Exception {
        boolean both = args[2].equals("both");
        Properties p = new Properties();
        p.put("bootstrap.servers", "127.0.0.1:" + Integer.parseInt(args[0]));
        try (Admin admin = Admin.create(p)) {
            String actual = admin.describeCluster().clusterId().get(20, TimeUnit.SECONDS);
            if (!args[1].equals(actual)) throw new IllegalStateException("unexpected cluster");
            if (both) {
                waitForBrokers(admin);
                // Make broker 1 the preferred leader, with broker 2 as the second copy.
                var pair = new NewTopic(topic, Map.of(0, List.of(1, 2)))
                    .configs(Map.of("min.insync.replicas", "2"));
                admin.createTopics(List.of(pair)).all().get(20, TimeUnit.SECONDS);
            }
            checkPartition(admin, both ? 2 : 1);
        }
        // Disable automatic retries in this comparison to see the first response.
        p.put("acks", "all");
        p.put("enable.idempotence", "false");
        p.put("retries", "0");
        try (var producer = new KafkaProducer<>(p, new StringSerializer(), new StringSerializer())) {
            try {
                var saved = producer.send(new ProducerRecord<>(topic, both ? "e11" : "e12"))
                    .get(20, TimeUnit.SECONDS);
                System.out.println("stored " + saved.offset());
                if (!both || saved.offset() != 0) throw new AssertionError("unexpected success");
            } catch (ExecutionException e) {
                if (both || !(e.getCause() instanceof NotEnoughReplicasException)) throw e;
                System.out.println("NotEnoughReplicasException");
            }
        }
    }
}
