import { useState } from "react";
import { Button, ErrorNotice, Field, Modal } from "../ui.jsx";
import { usernameHint } from "../../shared/account.mjs";

const options = {
  invite: [
    "创建邀请链接",
    "链接可用于创建新的学习账号。已加入的成员请使用个人登录链接。",
    "生成邀请链接",
  ],
  link: [
    "补发登录链接",
    "持有链接的人可以进入这个成员的账号。请核实身份后私下发送。15 分钟内限用一次，前一条未使用的登录链接将失效。",
    "生成登录链接",
  ],
  rename: [
    "修改用户名",
    "账号、登录设备和学习记录会保留。旧的署名保持原样，未使用的个人登录链接将失效。",
    "保存用户名",
  ],
  reset: [
    "移除所有授权",
    "所有浏览器会立即退出，未使用的个人登录链接也会失效。成员需要新的登录链接才能回来。学习记录会保留。",
    "移除授权",
  ],
  disable: [
    "停用成员",
    "此成员将退出所有浏览器，已有授权和个人登录链接将失效。再次启用后可补发登录链接，继续使用原来的学习记录。",
    "确认停用",
  ],
  enable: [
    "重新启用成员",
    "重新启用后，请给成员补发登录链接，以便在原来的账号中继续学习。",
    "确认启用",
  ],
  revoke: ["撤销邀请", "链接将立即失效，已加入的成员不受影响。", "撤销邀请"],
};

export default function MemberDialog({ dialog, close, submit, error, busy }) {
  const { user, type } = dialog;
  const [action, setAction] = useState(type);
  const [title, text, label] = options[action] || ["管理成员"];
  const dismiss = () => !busy && close();
  return (
    <Modal title={title} onClose={dismiss}>
      {action === "manage" ? (
        <div className="modal-body member-choices">
          <strong>@{user.username}</strong>
          <small>
            {user.devices} 个授权浏览器 · {user.sessions} 个有效会话
          </small>
          {[
            "rename",
            ...(!user.disabled ? ["link", "reset", "disable"] : ["enable"]),
          ].map((key) => (
            <Button key={key} onClick={() => setAction(key)}>
              {options[key][0]}
            </Button>
          ))}
        </div>
      ) : (
        <form
          className="modal-body form-stack member-dialog"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) submit(action, new FormData(e.currentTarget));
          }}
        >
          {user && <strong>@{user.username}</strong>}
          <p>{text}</p>
          {action === "invite" && (
            <div className="invite-options">
              <Field label="使用人数" hint="1–20 人">
                <input
                  type="number"
                  name="maxUses"
                  required
                  min="1"
                  max="20"
                  defaultValue="1"
                />
              </Field>
              <Field label="有效期（天）" hint="1–30 天">
                <input
                  type="number"
                  name="days"
                  required
                  min="1"
                  max="30"
                  defaultValue="7"
                />
              </Field>
            </div>
          )}
          {action === "rename" && (
            <Field label="新用户名" hint={usernameHint}>
              <input
                name="username"
                autoComplete="off"
                required
                maxLength={32}
                defaultValue={user.username}
              />
            </Field>
          )}
          <ErrorNotice message={error} />
          <div className="modal-actions">
            <Button type="button" disabled={busy} onClick={dismiss}>
              取消
            </Button>
            <Button type="submit" variant="primary" busy={busy}>
              {label}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
