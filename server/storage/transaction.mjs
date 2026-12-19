// DatabaseSync writes hold a lock on the connection. Complete network I/O
// before entering a transaction, and re-check versions inside the callback.
export function transaction(db, change) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = change();
    if (typeof result?.then === "function")
      throw new TypeError("SQLite transactions must be synchronous");
    db.exec("COMMIT");
    return result;
  } catch (error) {
    // SQLite can also roll back the transaction itself, e.g. via a trigger.
    if (db.isTransaction) db.exec("ROLLBACK");
    throw error;
  }
}
