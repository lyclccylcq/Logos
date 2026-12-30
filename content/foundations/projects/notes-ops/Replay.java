import java.time.Duration;
import java.util.*;
import org.apache.kafka.common.config.ConfigResource;
import java.util.concurrent.TimeUnit;
import org.apache.kafka.clients.admin.Admin;
import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.clients.consumer.*;
import org.apache.kafka.clients.producer.*;
import org.apache.kafka.common.TopicPartition;

import org.apache.kafka.common.serialization.*;

public class Replay {
    static final TopicPartition partition = new TopicPartition("notes", 0);
    static String address;

    static Properties base() {
        Properties p = new Properties();
        p.put("bootstrap.servers", address);
        p.put("request.timeout.ms", "10000");
        return p;
    }

    static void create(String expected) throws Exception {
        try (Admin admin = Admin.create(base())) {
            String id = admin.describeCluster().clusterId().get(30, TimeUnit.SECONDS);
            if (!expected.equals(id)) throw new IllegalStateException("unexpected cluster");
            var notes = new NewTopic("notes", 2, (short) 1);
            var strict = new NewTopic("strict", 1, (short) 1)
                .configs(Map.of("min.insync.replicas", "2"));
            admin.createTopics(List.of(notes, strict)).all().get(20, TimeUnit.SECONDS);
            var config = new ConfigResource(ConfigResource.Type.TOPIC, "strict");
            String minimum = admin.describeConfigs(List.of(config)).all().get(20, TimeUnit.SECONDS)
                .get(config).get("min.insync.replicas").value();
            var part = admin.describeTopics(List.of("strict")).allTopicNames()
                .get(20, TimeUnit.SECONDS).get("strict").partitions().getFirst();
            if (!minimum.equals("2") || part.replicas().size() != 1 || part.isr().size() != 1)
                throw new AssertionError("unexpected single-replica configuration");
        }
    }

    static void produce() throws Exception {
        Properties p = base();
        p.put("acks", "all");
        try (var producer = new KafkaProducer<>(p, new StringSerializer(), new StringSerializer())) {
            for (int i = 0; i < 3; i++) {
                int part = i < 2 ? 0 : 1;
                var record = new ProducerRecord<>("notes", part, "k" + part, "e" + (7 + i));
                var saved = producer.send(record).get(20, TimeUnit.SECONDS);
                System.out.println("stored " + part + " " + saved.offset() + " " + record.value());
                if (saved.partition() != part || saved.offset() != (i == 1 ? 1 : 0))
                    throw new AssertionError("unexpected location");
            }
            // 4.1.2 limits the effective minimum to the replication factor.
            var result = producer.send(new ProducerRecord<>("strict", "e10"))
                .get(20, TimeUnit.SECONDS);
            System.out.println("replicas 1 min 2 in-sync 1 stored " + result.offset());
        }
    }

    static void read(String group, boolean save, String expected) {
        Properties p = base();
        p.put("group.id", group);
        p.put("enable.auto.commit", "false");
        p.put("auto.offset.reset", "earliest");
        p.put("max.poll.records", "1");
        try (var reader = new KafkaConsumer<>(p, new StringDeserializer(), new StringDeserializer())) {
            // Pin partition 0 to isolate restart positions from group assignment.
            reader.assign(List.of(partition));
            long limit = System.nanoTime() + TimeUnit.SECONDS.toNanos(20);
            while (System.nanoTime() < limit) {
                var records = reader.poll(Duration.ofMillis(500));
                if (records.isEmpty()) continue;
                var r = records.iterator().next();
                if (!r.value().equals(expected)) throw new AssertionError("received " + r.value());
                long next = r.offset() + 1;
                if (save) reader.commitSync(Map.of(partition, new OffsetAndMetadata(next)));
                var mark = reader.committed(Set.of(partition)).get(partition);
                if ((save && (mark == null || mark.offset() != next)) || (!save && mark != null))
                    throw new AssertionError("unexpected stored position");
                System.out.println(group + " received " + r.value() + " saved "
                    + (mark == null ? "none" : mark.offset()));
                return;
            }
            throw new AssertionError("no records");
        }
    }

    public static void main(String[] args) throws Exception {
        address = "127.0.0.1:" + Integer.parseInt(args[0]);
        create(args[1]);
        produce();
        read("first", false, "e7");
        read("first", true,  "e7");
        read("first", true,  "e8");
        read("second", false, "e7");
    }
}
