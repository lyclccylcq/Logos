import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useWorkspace } from "../context.jsx";
import { Badge, Button, ErrorNotice, Modal } from "../ui.jsx";
import IssuedLink from "./IssuedLink.jsx";

const date = (ms) => new Date(ms).toLocaleString("zh-CN");

export default function Devices() {
  const { config, notify } = useWorkspace();
  const [devices, setDevices] = useState(null);
  const [issued, setIssued] = useState(null);
  const [pending, setPending] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const admin = config.user.role === "admin";

  useEffect(() => {
    if (busy) return;
    let current;
    function refresh() {
      current?.abort();
      current = new AbortController();
      const { signal } = current;
      api("account/devices", undefined, { signal })
        .then((value) => {
          if (signal.aborted) return;
          setDevices(value.devices);
          setPending(value.loginLink);
          setIssued((link) => (link?.id === value.loginLink?.id ? link : null));
        })
        .catch((error) => {
          if (!signal.aborted) setError(error.message);
        });
    }
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      current.abort();
      window.removeEventListener("focus", refresh);
    };
  }, [busy]);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(
      () => setPending(null),
      pending.expiresAt - Date.now(),
    );
    return () => clearTimeout(timer);
  }, [pending]);

  function revokeLink(id) {
    return run(async () => {
      await api("account/login-link/revoke", { id });
      setIssued(null);
      setPending(null);
      notify("登录链接已撤销");
    });
  }

  async function run(action) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel settings-section device-panel">
      <div className="account-heading">
        <div>
          <h2>登录设备</h2>
          <p>
            {admin
              ? "在新设备上登录管理台，请使用服务器签发的管理员链接。"
              : "在新浏览器里打开登录链接，以后只需填用户名。链接 15 分钟内有效，重新生成后旧链接失效。"}
          </p>
        </div>
        {!admin && (
          <Button
            icon="plus"
            disabled={busy}
            onClick={() =>
              run(async () => setIssued(await api("account/login-link", {})))
            }
          >
            生成登录链接
          </Button>
        )}
      </div>
      {issued && (
        <IssuedLink
          key={issued.id}
          issued={issued}
          close={() => setIssued(null)}
          busy={busy}
          revoke={() => revokeLink(issued.id)}
        />
      )}
      {!issued && pending && (
        <div className="setting-row">
          <div>
            <strong>有一条未使用的登录链接</strong>
            <p>有效至 {date(pending.expiresAt)}。收起后无法再次查看。</p>
          </div>
          <Button disabled={busy} onClick={() => revokeLink(pending.id)}>
            撤销链接
          </Button>
        </div>
      )}
      {!confirm && <ErrorNotice message={error} />}
      {!devices && !error && <p role="status">正在读取授权记录…</p>}
      {devices?.map((device) => (
        <div className="setting-row" key={device.id}>
          <div>
            <strong>
              {device.label} · {device.id.slice(0, 6)}
            </strong>
            <p>
              {date(device.createdAt)} 授权 · {date(device.lastUsed)} 登录
            </p>
          </div>
          {device.current ? (
            <Badge tone="green">当前浏览器</Badge>
          ) : (
            <Button
              disabled={busy}
              onClick={() => {
                setError("");
                setConfirm(device);
              }}
            >
              移除授权
            </Button>
          )}
        </div>
      ))}
      {confirm && (
        <Modal
          title="移除浏览器授权？"
          onClose={() => !busy && setConfirm(null)}
        >
          <div className="modal-body form-stack">
            <p>
              {confirm.label} · {confirm.id.slice(0, 6)}{" "}
              的登录将失效。下次使用时需要新的登录链接。
            </p>
            <ErrorNotice message={error} />
            <div className="modal-actions">
              <Button disabled={busy} onClick={() => setConfirm(null)}>
                取消
              </Button>
              <Button
                variant="primary"
                busy={busy}
                onClick={() =>
                  run(async () => {
                    await api("account/devices/revoke", { id: confirm.id });
                    setDevices(
                      devices.filter((device) => device.id !== confirm.id),
                    );
                    setConfirm(null);
                    notify("已移除浏览器授权");
                  })
                }
              >
                确认移除
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}
