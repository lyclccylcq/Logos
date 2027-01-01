import { useCallback, useEffect, useRef, useState } from "react";
import { api, API_ORIGIN } from "../api.js";
import { useWorkspace } from "../context.jsx";
import { Badge, Button, ErrorNotice, Field, Icon, Modal } from "../ui.jsx";

const date = (ms) => new Date(ms).toLocaleDateString("zh-CN");

export default function Clients() {
  const { notify } = useWorkspace();
  const [clients, setClients] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [issued, setIssued] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const pending = useRef(null);
  const refresh = useCallback(async () => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const { signal } = controller;
    try {
      const list = await api("admin/clients", undefined, { signal });
      if (!signal.aborted) {
        setClients(list);
        setLoadError("");
        setIssued((value) =>
          value && list.some((c) => c.id === value.id && !c.revoked)
            ? value
            : null,
        );
      }
    } catch (e) {
      if (!signal.aborted) setLoadError(e.message);
    }
  }, []);
  useEffect(() => {
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      pending.current?.abort();
    };
  }, [refresh]);
  function close() {
    if (busy) return;
    setDialog(null);
    setError("");
    setIssued(null);
  }
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      if (dialog.id) {
        await api("admin/clients/revoke", { id: dialog.id });
        notify("应用授权已撤销");
      } else {
        setIssued(
          await api("admin/clients", {
            name: data.get("name"),
            days: Number(data.get("days")),
          }),
        );
      }
      setDialog(null);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const base = (API_ORIGIN || window.location.origin) + "/api/admin/v1";
  return (
    <div className="page admin-page">
      <div className="page-heading">
        <div>
          <h1>应用接入</h1>
          <p>为 Closure 等应用单独授权，随时可撤销。</p>
        </div>
        <Button
          icon="plus"
          variant="primary"
          disabled={busy || !clients}
          onClick={() => setDialog({})}
        >
          授权应用
        </Button>
      </div>
      <section className="panel admin-block">
        <header>
          <h2>管理接口</h2>
          <Badge tone="indigo">v1</Badge>
        </header>
        <p>
          应用可管理成员、退出会话、创建和撤销邀请、查看操作记录。管理接口不返回学习数据或应用令牌。普通成员可用用户名直接进入工作台。
        </p>
        <div className="api-endpoint">
          <Icon name="braces" size={17} />
          <code>{base}</code>
          <a
            href="https://github.com/lyclccylcq/Logos/blob/main/docs/admin-api.md"
            target="_blank"
            rel="noreferrer"
          >
            接口说明 <Icon name="chevron" size={14} />
          </a>
        </div>
      </section>
      <section className="panel admin-block">
        <header>
          <h2>应用授权</h2>
        </header>
        <ErrorNotice message={loadError} retry={refresh} />
        {!clients && !loadError && <p role="status">正在读取应用授权…</p>}
        {clients?.length === 0 && (
          <p>还没有应用接入。准备好连接 Closure 时，再为它生成令牌。</p>
        )}
        {clients?.map((client) => {
          const active = !client.revoked && client.expiresAt > Date.now();
          return (
            <div className="admin-row" key={client.id}>
              <div>
                <strong>{client.name}</strong>
                <small>
                  {date(client.createdAt)} 授权 · {date(client.expiresAt)} 到期
                </small>
              </div>
              <Badge tone={active ? "green" : "neutral"}>
                {client.revoked ? "已撤销" : active ? "有效" : "已过期"}
              </Badge>
              {active && (
                <Button onClick={() => setDialog(client)}>撤销</Button>
              )}
            </div>
          );
        })}
      </section>
      {dialog && (
        <Modal
          title={dialog.id ? "撤销应用授权？" : "授权应用"}
          onClose={close}
        >
          <form
            className="modal-body form-stack member-dialog"
            onSubmit={submit}
          >
            {dialog.id ? (
              <p>
                应用「{dialog.name}
                」将立即失去管理权限。使用其他授权的应用不受影响。
              </p>
            ) : (
              <>
                <Field label="应用名称">
                  <input
                    name="name"
                    required
                    maxLength={48}
                    defaultValue="Closure"
                    autoComplete="off"
                  />
                </Field>
                <Field
                  label="有效期（天）"
                  hint="可设置 1–365 天，到期后需重新授权。"
                >
                  <input
                    type="number"
                    name="days"
                    required
                    min="1"
                    max="365"
                    defaultValue="90"
                  />
                </Field>
                <p>
                  令牌可以管理小组成员和邀请。请保存在应用的安全存储中，避免写入源码或日志。
                </p>
              </>
            )}
            <ErrorNotice message={error} />
            <div className="modal-actions">
              <Button type="button" disabled={busy} onClick={close}>
                取消
              </Button>
              <Button variant="primary" type="submit" busy={busy}>
                {dialog.id ? "确认撤销" : "生成令牌"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {issued && (
        <Modal title="保存应用令牌" onClose={close}>
          <div className="modal-body form-stack member-dialog">
            <p>
              这是「{issued.name}」的管理令牌，有效至 {date(issued.expiresAt)}
              。关闭后无法再次查看。
            </p>
            <code className="client-credential">{issued.token}</code>
            <ErrorNotice message={error} />
            <div className="modal-actions">
              <Button disabled={busy} onClick={close}>
                完成
              </Button>
              <Button
                variant="primary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(issued.token);
                    setError("");
                    notify("令牌已复制");
                  } catch {
                    setError("无法访问剪贴板，请手动复制。");
                  }
                }}
              >
                复制令牌
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
