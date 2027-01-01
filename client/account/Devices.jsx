import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useWorkspace } from "../context.jsx";
import { Badge, Button, ErrorNotice, Modal } from "../ui.jsx";

const date = (ms) => new Date(ms).toLocaleString("zh-CN");

export default function Devices() {
  const { notify } = useWorkspace();
  const [devices, setDevices] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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
          <p>在新设备上登录管理台，请使用服务器签发的管理员链接。</p>
        </div>
      </div>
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
