-- Optional PostgreSQL 16 example. Only run inside a dedicated practice database.
BEGIN;
CREATE TEMP TABLE demo_notes(id integer PRIMARY KEY, owner_id integer, body text);
INSERT INTO demo_notes SELECT n, n % 1000, 'draft' FROM generate_series(1, 50000) AS n;
ANALYZE demo_notes;
EXPLAIN (ANALYZE, BUFFERS) SELECT id FROM demo_notes WHERE owner_id = 7;
CREATE INDEX owner_lookup ON demo_notes(owner_id) INCLUDE (id);
ANALYZE demo_notes;
EXPLAIN (ANALYZE, BUFFERS) SELECT id FROM demo_notes WHERE owner_id = 7;
SELECT count(*), min(id), max(id) FROM demo_notes WHERE owner_id = 7;
ROLLBACK;
