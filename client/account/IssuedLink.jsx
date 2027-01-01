import { useEffect, useState } from "react";
import { useWorkspace } from "../context.jsx";
import { Button, ErrorNotice } from "../ui.jsx";

export default function IssuedLink({ issued, close, revoke, busy }) {
  const { notify } = useWorkspace();
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);
  const login = Boolean(issued.username);
  useEffect(() => {
    let timer;
    function checkExpiry() {
      const delay = issued.expiresAt - Date.now();
      if (delay <= 0) setExpired(true);
      else timer = setTimeout(checkExpiry, Math.min(delay, 2147483647));
    }
    checkExpiry();
    return () => clearTimeout(timer);
  }, [issued.expiresAt]);
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      setError("");
      notify("已复制到剪贴板");
    } catch {
      setError("浏览器没有允许复制，请选中链接手动复制。");
    }
  }
  const ended = expired || issued.expiresAt <= Date.now();
  return (
    <section className="issued-invite" role="status">
      <strong>
        {login ? "@" + issued.username + " 的登录链接" : "新成员邀请链接"}
      </strong>
      {ended ? (
        <p>链接已过期，请重新生成。</p>
      ) : (
        <>
          <p>
            {login
              ? "仅限本人使用一次，持有者可以进入该账号。"
              : "限 " + issued.maxUses + " 人使用，关闭后无法再次查看。"}
            {"有效至 " +
              new Date(issued.expiresAt).toLocaleString("zh-CN") +
              "。"}
          </p>
          <code dir="ltr">{issued.url}</code>
          <ErrorNotice message={error} />
        </>
      )}
      <div className="account-actions">
        {!ended && (
          <>
            <Button variant="primary" onClick={() => copy(issued.url)}>
              {login ? "复制登录链接" : "复制邀请链接"}
            </Button>
            {!login && (
              <Button onClick={() => copy(issued.code)}>仅复制邀请码</Button>
            )}
            {revoke && (
              <Button disabled={busy} onClick={revoke}>
                撤销链接
              </Button>
            )}
          </>
        )}
        <Button disabled={busy} onClick={close}>
          收起链接
        </Button>
      </div>
    </section>
  );
}
