import { useState } from "react";
import { Button, ErrorNotice, Field, Modal } from "../ui.jsx";
import { usernameHint } from "../../shared/account.mjs";

const options = {
  invite: [
    "创建邀请链接",
    "新成员用邀请链接注册。已有成员在任何设备上输入用户名就能登录。",
    "生成邀请链接",
  ],
  rename: [
    "修改用户名",
    "保留已有会话、学习记录和历史署名。之后请用新用户名登录。",
    "保存用户名",
  ],
  reset: [
    "退出全部会话",
    "当前所有会话将失效，学习记录会保留。知道用户名的人仍可重新登录。如需阻止登录，请停用成员。",
    "确认退出",
  ],
  disable: [
    "停用成员",
    "此账号的所有会话会失效，停用期间无法登录。账号和学习记录会保留。",
    "确认停用",
  ],
  enable: [
    "重新启用成员",
    "重新启用后，在任何设备上输入该用户名即可继续使用原来的学习记录。",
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
          <small>{user.sessions} 个有效会话</small>
          {[
            "rename",
            ...(!user.disabled ? ["reset", "disable"] : ["enable"]),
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
