module notes.provider {
    requires notes.api;
    provides demo.api.Label with demo.impl.Plain;
}
