-- MySQL 8.4 only. Use a new connection to an empty practice database.
-- Tables are temporary and disappear when the connection closes.
SELECT VERSION(), @@SESSION.transaction_isolation;
CREATE TEMPORARY TABLE lab_item (id INT PRIMARY KEY, name VARCHAR(80)) ENGINE=InnoDB;
CREATE TEMPORARY TABLE lab_note (
    id INT PRIMARY KEY, item_id INT NOT NULL, title VARCHAR(80) NOT NULL
) ENGINE=InnoDB;
INSERT INTO lab_item VALUES (1, 'A'), (2, 'B');
INSERT INTO lab_note VALUES (10, 1, 'red'), (11, 1, 'blue');

START TRANSACTION;
UPDATE lab_item AS i JOIN lab_note AS n ON i.id = n.item_id SET i.name = 'changed';
SELECT ROW_COUNT() AS changed_rows;
SELECT * FROM lab_item ORDER BY id;
ROLLBACK;
SELECT * FROM lab_item ORDER BY id;

CREATE TEMPORARY TABLE lab_search (
    id INT PRIMARY KEY, owner_id INT NOT NULL, body VARCHAR(64) NOT NULL
) ENGINE=InnoDB;
INSERT INTO lab_search (id, owner_id, body)
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<1000),
               m(j) AS (SELECT 0 UNION ALL SELECT j+1 FROM m WHERE j<49)
SELECT j*1000+i, MOD(i,1000), 'draft' FROM n CROSS JOIN m;

EXPLAIN FORMAT=TRADITIONAL SELECT id FROM lab_search WHERE owner_id=7;
CREATE INDEX owner_lookup ON lab_search(owner_id);
EXPLAIN FORMAT=TRADITIONAL SELECT id FROM lab_search WHERE owner_id=7;
EXPLAIN FORMAT=JSON SELECT id FROM lab_search WHERE owner_id=7 AND id>45000;
EXPLAIN FORMAT=TRADITIONAL SELECT body FROM lab_search WHERE owner_id=7;
SELECT COUNT(*), MIN(id), MAX(id) FROM lab_search WHERE owner_id=7;
SELECT id FROM lab_search WHERE owner_id=7 AND id>45000 ORDER BY id;
-- Historical display-width syntax. Warnings are deliberate in this MySQL 8.4 example.
CREATE TEMPORARY TABLE legacy_width(a INT(1), b INT(10));
SHOW WARNINGS;
INSERT INTO legacy_width VALUES (123456, 123456);
SELECT * FROM legacy_width;
-- Contrast a covering index with an index condition that filters before a row read.
CREATE INDEX lab_owner_body ON lab_search(owner_id,body);
EXPLAIN FORMAT=TRADITIONAL SELECT id FROM lab_search WHERE owner_id=7 AND body LIKE '%aft';
ALTER TABLE lab_search ADD COLUMN score INT NOT NULL DEFAULT 1;
EXPLAIN FORMAT=TRADITIONAL SELECT score FROM lab_search WHERE owner_id=7 AND body LIKE '%aft';
EXPLAIN FORMAT=TRADITIONAL SELECT score FROM lab_search FORCE INDEX(lab_owner_body) WHERE owner_id=7 AND body LIKE '%aft';
SELECT SUM(score), COUNT(*) FROM lab_search WHERE owner_id=7 AND body LIKE '%aft';
SELECT @@innodb_adaptive_hash_index, @@SESSION.long_query_time;
