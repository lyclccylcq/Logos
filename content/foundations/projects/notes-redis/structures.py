"""Run against Redis 7.2 defaults with synthetic note identifiers."""
import tempfile

from lab import local_server, run_cli


def main():
    with tempfile.TemporaryDirectory(prefix="choice-", dir="/tmp") as folder:
        with local_server(folder, "lab") as path:
            print("bytes, fields, events, unique viewers")
            counts = run_cli(path, """
SET title "书"
STRLEN title
HSET note:7 author Lin title A
HSET note:7 title B
HGET note:7 author
RPUSH visits A A
SADD seen A A
""")
            assert counts == ["OK", "3", "2", "0", "Lin", "2", "1"]
            print("same member, same score")
            ranking = run_cli(path, """
ZADD top 2 A 5 B
ZADD top 8 A
ZADD top 8 C
ZRANGE top 0 -1 WITHSCORES
""")
            assert ranking == ["2", "0", "1", "B", "5", "A", "8", "C", "8"]
            print("one type, three representations")
            forms = run_cli(path, """
SADD ids 1 2
OBJECT ENCODING ids
SADD names xx yy
OBJECT ENCODING names
SADD names xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
OBJECT ENCODING names
TYPE names
""")
            assert forms == ["2", "intset", "2", "listpack", "1", "hashtable", "set"]


if __name__ == "__main__":
    main()
