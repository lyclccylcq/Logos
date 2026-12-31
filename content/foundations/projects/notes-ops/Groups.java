import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import org.apache.kafka.clients.admin.Admin;
import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.clients.consumer.KafkaConsumer;
import org.apache.kafka.clients.consumer.RangeAssignor;
import org.apache.kafka.common.GroupState;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.serialization.StringDeserializer;

// A separate consumer for each thread. The admin API observes the actual stable assignments.
public class Groups {
    static final String TOPIC = "ten";
    static final AtomicBoolean stopping = new AtomicBoolean();

    static void join(String group, int member) {
        Properties p = Replay.base();
        p.put("client.id", "reader-" + member);
        p.put("group.id", group);
        p.put("group.protocol", "classic");
        p.put("partition.assignment.strategy", RangeAssignor.class.getName());
        p.put("enable.auto.commit", "false");
        p.put("session.timeout.ms", "15000");
        p.put("heartbeat.interval.ms", "1000");
        try (var reader = new KafkaConsumer<>(p, new StringDeserializer(), new StringDeserializer())) {
            reader.subscribe(List.of(TOPIC));
            while (!stopping.get()) reader.poll(Duration.ofMillis(200));
        }
    }

    static void expect(Admin admin, List<Future<?>> jobs, String group, List<Integer> expected)
            throws Exception {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(35);
        while (System.nanoTime() < deadline) {
            for (var job : jobs) if (job.isDone()) job.get();
            try {
                var description = admin.describeConsumerGroups(List.of(group))
                    .all().get(10, TimeUnit.SECONDS).get(group);
                if (description.groupState() == GroupState.STABLE
                    && description.members().size() == expected.size()) {
                    var parts = new HashSet<TopicPartition>();
                    var counts = new ArrayList<Integer>();
                    for (var member : description.members()) {
                        var owned = member.assignment().topicPartitions();
                        counts.add(owned.size());
                        for (var part : owned) {
                            if (!part.topic().equals(TOPIC) || !parts.add(part))
                                throw new AssertionError("unexpected or duplicate partition");
                        }
                    }
                    Collections.sort(counts);
                    System.out.println(group + " " + counts + " partitions " + parts.size());
                    if (!counts.equals(expected) || parts.size() != 10)
                        throw new AssertionError("expected " + expected + " with ten partitions");
                    return;
                }
            } catch (ExecutionException e) {
                if (!(e.getCause() instanceof org.apache.kafka.common.errors.GroupIdNotFoundException))
                    throw e;
            }
            Thread.sleep(150);
        }
        throw new AssertionError("no stable assignment for " + group);
    }

    public static void main(String[] args) throws Exception {
        Replay.address = "127.0.0.1:" + Integer.parseInt(args[0]);
        try (Admin admin = Admin.create(Replay.base())) {
            String id = admin.describeCluster().clusterId().get(30, TimeUnit.SECONDS);
            if (!args[1].equals(id)) throw new IllegalStateException("unexpected cluster");
            admin.createTopics(List.of(new NewTopic(TOPIC, 10, (short) 1)))
                .all().get(20, TimeUnit.SECONDS);
            List<Future<?>> jobs = new ArrayList<>();
            try (var workers = Executors.newFixedThreadPool(4)) {
                try {
                    jobs.add(workers.submit(() -> join("index", 1)));
                    jobs.add(workers.submit(() -> join("index", 2)));
                    expect(admin, jobs, "index", List.of(5, 5));
                    jobs.add(workers.submit(() -> join("index", 3)));
                    expect(admin, jobs, "index", List.of(3, 3, 4));
                    jobs.add(workers.submit(() -> join("audit", 4)));
                    expect(admin, jobs, "audit", List.of(10));
                    expect(admin, jobs, "index", List.of(3, 3, 4));
                } finally {
                    stopping.set(true);
                }
            }
            for (var job : jobs) job.get();
        }
    }
}
