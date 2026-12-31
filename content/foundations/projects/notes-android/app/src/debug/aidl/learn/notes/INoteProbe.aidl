package learn.notes;

// The same synchronous interface for two private practice services.
interface INoteProbe {
    int processId();
    int threadId();
    byte[] echo(in byte[] value);
}
