// Editorial notes belong to a question, never to its original Markdown.
const link = (title, url) => ({ title, url });
const mysql = (title, page) =>
  link(title, "https://dev.mysql.com/doc/refman/8.4/en/" + page + ".html");
const python = (title, page) =>
  link(title, "https://docs.python.org/" + page + ".html");
const correction = (text, ...sources) => ({ kind: "阅读校正", text, sources });
const missingTable = (text, ...sources) => ({
  kind: "原表未显示文字 · Logos 补充",
  text: "飞书分享页只显示空表格。下文依据官方文档另行补充。" + text,
  sources,
});

export const handbookNotes = {
  java: {
    1: correction(
      "底层数组类型取决于 JDK 版本。JDK 9 默认启用紧凑字符串。String 使用字节数组和编码标记，能用 Latin-1 表示时每个字符占一个字节，否则使用 UTF-16。字符串的不可变性与存储形式是两个问题。",
      link(
        "Oracle · Compact Strings",
        "https://docs.oracle.com/en/java/javase/21/vm/java-hotspot-virtual-machine-performance-enhancements.html",
      ),
    ),
    16: correction(
      "链表长度只是树化条件之一。以 OpenJDK 21 为例，treeifyBin 还检查数组容量。容量小于 64 时会先扩容。",
      link(
        "OpenJDK 21 · HashMap",
        "https://github.com/openjdk/jdk/blob/jdk-21%2B35/src/java.base/share/classes/java/util/HashMap.java#L721-L730",
      ),
    ),
    200: correction(
      "声明泛型类时写 class CustomCollection<T> {}。问号用于表示未知的类型实参，例如 List<?>。下界通配符写作 List<? super A>，不能用 supers 声明类的类型参数。",
      link(
        "Oracle · 泛型声明",
        "https://docs.oracle.com/javase/tutorial/java/generics/types.html",
      ),
      link(
        "Oracle · 下界通配符",
        "https://docs.oracle.com/javase/tutorial/java/generics/lowerBounded.html",
      ),
    ),
    52: correction(
      "LinkedList 使用双向链表。按索引访问时，它从距离目标更近的一端遍历。比较插入和删除的开销时，还要计算定位节点的成本。",
      link(
        "Java 21 · LinkedList",
        "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedList.html",
      ),
    ),
  },
  rag: {
    649: {
      kind: "代码校正",
      text: "MaxSim 计算示例第一行缺少字母 i。下方是修正后的导入语句。",
      code: "import numpy as np",
    },
  },
  interview: {
    2298: {
      kind: "原文缺少对比正文 · Logos 补充",
      text: "线程由操作系统调度。asyncio 事件循环采用协作式调度，同一时刻运行一个任务。当任务等待尚未完成的 Future 时，事件循环可以转去执行其他任务。阻塞调用若一直占用事件循环所在的线程，其他协程也要等待。",
      sources: [python("Python · asyncio 任务", "3/library/asyncio-task")],
    },
    2614: {
      kind: "原文缺少类型列表 · Logos 补充",
      text: "常用类型有字符串、哈希、列表、集合和有序集合。需要保存带分数的排行时可以选有序集合，按字段更新对象可以选哈希。Redis 还提供流、位图、地理空间索引和 HyperLogLog 等能力。",
      sources: [
        link(
          "Redis · 数据类型",
          "https://redis.io/docs/latest/develop/data-types/",
        ),
      ],
    },
    2194: missingTable(
      "对于受 GIL 限制的 CPU 密集型 Python 代码，可以用进程池并行执行。CPython 3.13 起另有可禁用 GIL 的构建，使用前还需确认扩展模块的兼容性。",
      python("Python · 自由线程", "3/howto/free-threading-python"),
      python("Python · 进程池", "3/library/concurrent.futures"),
    ),
    2231: missingTable(
      "赋值让两个名字指向同一个对象。copy.copy 创建浅拷贝，保留对内层对象的引用。copy.deepcopy 递归复制，并用备忘录处理循环引用和重复引用。元组也可能包含可变对象。",
      python("Python · copy", "3/library/copy"),
    ),
    2265: missingTable(
      "迭代器通过 next 依次返回元素，耗尽时抛出 StopIteration。生成器函数返回一种迭代器，每次执行到 yield 暂停，下次请求元素时从暂停处继续。",
      python("Python · 术语表", "3/glossary"),
    ),
    2280: missingTable(
      "用 cProfile 查看函数的调用次数与耗时。tottime 排除子调用，cumtime 包含子调用。前者高说明时间主要花在函数内部，后者高时应继续查看调用链。",
      python("Python 3.13 · 性能分析", "3.13/library/profile"),
    ),
    2419: missingTable(
      "读未提交可能读到未提交的修改，读已提交在每次一致性读时建立新快照。InnoDB 默认使用可重复读，事务内的一致性读通常共享首次一致性读建立的快照。可串行化对并发读写施加更严格的约束。讨论幻读时要区分一致性读和加锁读。",
      mysql("MySQL · 事务隔离级别", "innodb-transaction-isolation-levels"),
    ),
    2496: missingTable(
      "InnoDB 用 redo log 记录可重放的修改，支持崩溃恢复。MySQL 服务器的 binlog 记录变更事件，主要用于复制和按时间点恢复。",
      mysql("MySQL · Redo Log", "innodb-redo-log"),
      mysql("MySQL · Binary Log", "binary-log"),
    ),
    2560: missingTable(
      "比较索引时要先限定存储引擎与索引类型。InnoDB 聚簇索引的叶节点保存行数据，二级索引记录包含主键。PostgreSQL 默认创建 B-tree 索引，也支持 Hash、GiST、GIN 和 BRIN 等类型。",
      mysql("MySQL · 聚簇索引和二级索引", "innodb-index-types"),
      link(
        "PostgreSQL · 索引类型",
        "https://www.postgresql.org/docs/current/indexes-types.html",
      ),
    ),
  },
};
