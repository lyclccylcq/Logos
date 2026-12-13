// Only knowledge fields can cross the workspace boundary, including when a
// member explicitly publishes an older card. Keep personal notes and activity out.
const fields = {
  domains: ["name", "description", "icon", "tone"],
  topics: ["domainId", "name"],
  points: [
    "topicId",
    "title",
    "summary",
    "explanation",
    "principles",
    "example",
    "code",
    "language",
    "misconceptions",
    "relatedIds",
    "relevance",
  ],
  questions: [
    "pointId",
    "text",
    "reference",
    "hints",
    "checkpoints",
    "difficulty",
    "followups",
  ],
};
const lists = Object.keys(fields);
const parents = {
  topics: ["domains", "domainId"],
  points: ["topics", "topicId"],
  questions: ["points", "pointId"],
};
// User-created cards have UUIDs. Built-in subjects and imported cards use slugs.
const custom = (id) => /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id);
function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status, public: true });
}

export function sharedCards(db) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS group_cards(id TEXT PRIMARY KEY,kind TEXT NOT NULL,author_id TEXT NOT NULL,author TEXT NOT NULL,content TEXT NOT NULL,version INTEGER NOT NULL)",
  );
  const find = db.prepare("SELECT kind FROM group_cards WHERE id=?");
  function attach(state, user) {
    const rows = db.prepare("SELECT * FROM group_cards ORDER BY rowid").all();
    const shared = new Set(rows.map((r) => r.id));
    state.privateCards = [];
    for (const kind of lists) {
      // Keep the original id so existing answers and notes still link up.
      state[kind] = state[kind].filter((item) => !shared.has(item.id));
      for (const item of state[kind])
        if (custom(item.id))
          state.privateCards.push({
            kind,
            id: item.id,
            title: item.title || item.text || item.name,
          });
    }
    for (const row of rows) {
      const item = JSON.parse(row.content);
      state[row.kind].push({
        ...item,
        sharedBy: row.author,
        canEdit: row.author_id === user.id || user.role === "admin",
      });
      state.revision += row.version;
    }
    return state;
  }
  function personal(state) {
    const { privateCards, ...own } = state;
    for (const list of lists)
      own[list] = state[list].filter((item) => !item.sharedBy);
    // The client compares a combined revision. Only store the personal portion.
    own.revision -= db
      .prepare("SELECT COALESCE(SUM(version),0) AS n FROM group_cards")
      .get().n;
    return own;
  }
  function handles({ type, id }) {
    if (
      [
        "domain-add",
        "topic-add",
        "point-add",
        "question-add",
        "card-publish",
      ].includes(type)
    )
      return true;
    return (
      ["point-edit", "question-edit"].includes(type) &&
      typeof id === "string" &&
      Boolean(find.get(id))
    );
  }
  function change(body, user, read, apply) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const state = read();
      function write(kind, item) {
        const parent = parents[kind];
        if (parent && custom(item[parent[1]]) && !find.get(item[parent[1]]))
          fail("请先在练习卡片中共享所属分类或知识点。");
        const content = Object.fromEntries(
          ["id", "updatedAt", ...fields[kind]].map((k) => [k, item[k]]),
        );
        db.prepare(
          "INSERT INTO group_cards VALUES(?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET content=excluded.content,version=version+1",
        ).run(item.id, kind, user.id, user.username, JSON.stringify(content));
      }
      if (body.type === "card-publish") {
        const card = state.privateCards.find((c) => c.id === body.id);
        if (!card) fail("未找到可共享的个人内容。", 404);
        if (body.version !== state.revision)
          fail("资料已发生变化，请刷新后重新确认。", 409);
        write(
          card.kind,
          state[card.kind].find((item) => item.id === card.id),
        );
      } else if (body.type.endsWith("-edit")) {
        const kind = body.type === "point-edit" ? "points" : "questions";
        const item = state[kind].find((row) => row.id === body.id);
        if (!item?.canEdit) fail("仅作者或管理员可修改共享内容。", 403);
        apply(state, body);
        write(kind, item);
      } else {
        const sizes = lists.map((kind) => state[kind].length);
        apply(state, body);
        lists.forEach((kind, i) => {
          for (const item of state[kind].slice(sizes[i])) write(kind, item);
        });
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    return read();
  }
  return { attach, personal, handles, change };
}
