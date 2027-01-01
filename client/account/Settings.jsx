import Devices from "./Devices.jsx";
import AccountPanel from "./AccountPanel.jsx";
import { useState } from "react";
import { useWorkspace } from "../context.jsx";
import { api } from "../api.js";
import { Button, Icon, Field, ErrorNotice, Modal, Badge } from "../ui.jsx";

export default function Settings({ ai = false }) {
  const { state, config, setConfig, action, notify } = useWorkspace();
  const admin = config.user?.role === "admin";
  const [model, setModel] = useState(config.model);
  const [baseUrl, setBaseUrl] = useState(config.baseUrl);
  const [apiKey, setApiKey] = useState("");
  const [clearKey, setClearKey] = useState(false);
  const [busy, setBusy] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState("");
  async function exportData() {
    setBusy(true);
    setError("");
    try {
      const data = await api("export");
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], {
          type: "application/json",
        }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = "logos-learning-data.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }
  async function saveConfig(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      setConfig(
        await api("config", {
          model,
          baseUrl,
          ...(config.multiUser ? { apiKey, clearKey } : {}),
        }),
      );
      setApiKey("");
      setClearKey(false);
      notify("AI 配置已保存");
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  async function removeExamples() {
    setBusy(true);
    setError("");
    try {
      await action({ type: "clear-examples" });
      notify("示例学习记录已移除");
      setClearing(false);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page settings-page">
      <div className="page-heading">
        <div>
          <h1>{ai ? "AI 配置" : "设置"}</h1>
          <p>
            {admin
              ? ai
                ? "仅用于本账号提交的资料采集与分类。"
                : "管理授权浏览器、昵称和外观。"
              : ai
                ? "为导师、面试官、评估者和学习规划选择模型。"
                : "按自己的节奏，安排学习与工作台。"}
          </p>
        </div>
      </div>
      {!ai && config.multiUser && (
        <>
          <AccountPanel />
          {admin && <Devices />}
        </>
      )}
      {!ai && (
        <>
          <section className="panel settings-section">
            <h2>{admin ? "外观" : "外观与阅读"}</h2>
            <div className="setting-row">
              <div>
                <strong>界面主题</strong>
                <p>选择适合当前环境的阅读方式。</p>
              </div>
              <select
                aria-label="界面主题"
                value={state.preferences.theme}
                onChange={(event) =>
                  action({
                    type: "preferences",
                    value: { theme: event.target.value },
                  }).catch(() => {})
                }
              >
                <option value="light">浅色</option>
                <option value="dark">深色</option>
                <option value="system">跟随系统</option>
              </select>
            </div>
            {!admin && (
              <>
                <div className="setting-row">
                  <div>
                    <strong>讲解深度</strong>
                    <p>简单问题会优先简答。想看推导或代码，直接告诉老师。</p>
                  </div>
                  <select
                    aria-label="默认讲解深度"
                    value={state.preferences.depth}
                    onChange={(event) =>
                      action({
                        type: "preferences",
                        value: { depth: event.target.value },
                      }).catch(() => {})
                    }
                  >
                    <option value="simple">白话</option>
                    <option value="standard">简答</option>
                    <option value="deep">深入</option>
                  </select>
                </div>
              </>
            )}
          </section>
          {!admin && (
            <>
              <section className="panel settings-section">
                <h2>复习偏好</h2>
                <div className="setting-row">
                  <div>
                    <strong>每日复习题量</strong>
                    <p>优先展示高价值题目，完成后可以继续复习。</p>
                  </div>
                  <select
                    aria-label="每日复习题量"
                    value={state.preferences.reviewSize}
                    onChange={(event) =>
                      action({
                        type: "preferences",
                        value: { reviewSize: Number(event.target.value) },
                      }).catch(() => {})
                    }
                  >
                    <option value={3}>3 道</option>
                    <option value={6}>6 道</option>
                    <option value={10}>10 道</option>
                  </select>
                </div>
              </section>
              <section className="panel settings-section">
                <h2>学习数据</h2>
                <div className="setting-row">
                  <div>
                    <strong>导出学习记录</strong>
                    <p>
                      将知识内容、个人笔记、AI
                      问答与总结、练习、面试和设置下载为 JSON。
                    </p>
                  </div>
                  <button
                    className="button"
                    onClick={exportData}
                    disabled={busy}
                  >
                    <Icon name="download" size={16} />
                    导出数据
                  </button>
                </div>
                <div className="setting-row">
                  <div>
                    <strong>示例学习记录</strong>
                    <p>
                      {state.examples
                        ? "当前总览包含示例评估、收藏和最近学习记录。"
                        : "没有系统示例学习记录。掌握状态仅依据你的练习或手动标记。"}
                    </p>
                  </div>
                  <Button
                    disabled={!state.examples}
                    onClick={() => setClearing(true)}
                  >
                    移除示例
                  </Button>
                </div>
              </section>
            </>
          )}
        </>
      )}
      {(!admin || ai) && (
        <section className="panel settings-section">
          <div className="settings-ai-title">
            <h2>模型与服务提供商</h2>
            <Badge tone={config.configured ? "green" : "amber"}>
              {config.configured ? "我的密钥已配置" : "未配置模型"}
            </Badge>
          </div>
          <p className="settings-description">
            通过兼容 OpenAI Chat Completions
            的接口接入模型。多用户模式使用各自的公网服务和密钥。
          </p>
          <form className="form-stack ai-form" onSubmit={saveConfig}>
            <Field
              label="API Base URL"
              hint="填写接口根地址，例如 https://api.openai.com/v1"
            >
              <input
                required
                type="url"
                value={baseUrl}
                maxLength={2000}
                onChange={(event) => setBaseUrl(event.target.value)}
              />
            </Field>
            <Field label="模型名称">
              <input
                required
                value={model}
                maxLength={200}
                onChange={(event) => setModel(event.target.value)}
                placeholder="例如 gpt-4.1-mini"
              />
            </Field>
            {config.multiUser && (
              <>
                <Field
                  label="我的 API Key"
                  hint={
                    config.keyConfigured
                      ? "已安全保存；留空保留原密钥。更换提供商时请重新填写。"
                      : "仅发送给你配置的服务提供商，费用使用你自己的额度。"
                  }
                >
                  <input
                    type="password"
                    autoComplete="off"
                    maxLength={2000}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={
                      config.keyConfigured
                        ? "已配置，输入可替换"
                        : "填写你的 API Key"
                    }
                  />
                </Field>
                {config.keyConfigured && (
                  <label>
                    <input
                      type="checkbox"
                      checked={clearKey}
                      onChange={(e) => setClearKey(e.target.checked)}
                    />
                    移除已保存的密钥
                  </label>
                )}
              </>
            )}
            <ErrorNotice message={error} />
            <div className="ai-config-footer">
              <span>
                {admin
                  ? "用于采集资料时分析知识分类"
                  : "支持流式回答与结构化评估"}
              </span>
              <Button busy={busy} variant="primary" type="submit">
                保存 AI 配置
              </Button>
            </div>
          </form>
          <div className="credential-note">
            <Icon name="shield" size={20} />
            <div>
              <h3>
                {config.multiUser ? "独立的模型配置" : "在服务端管理密钥"}
              </h3>
              {config.multiUser ? (
                <p>
                  密钥加密保存在服务端，页面不会显示已保存的密钥。
                  {admin
                    ? "管理员的模型配置单独保存。"
                    : "知道本账号用户名的人都能使用模型额度，也能修改或移除配置。"}
                </p>
              ) : (
                <p>
                  在项目的 <code>.env</code> 中设置 <code>AI_API_KEY</code>
                  ，再重启服务。密钥由服务端读取，仅发送给配置的服务提供商。
                </p>
              )}
              <p>
                {config.configured
                  ? "当前已检测到服务端密钥。实际可用性将在请求时验证。"
                  : admin
                    ? "未接入模型时仍可手动发布已授权的资料。"
                    : "当前可体验知识库、自检、预设面试与持久化学习流程。接入模型后启用语义评分和动态追问。"}
              </p>
            </div>
          </div>
        </section>
      )}
      <div className="settings-brand">
        <img src="./mark.svg" alt="" width="26" height="26" />
        <strong>Logos</strong>
        <span>Understand deeply. Answer confidently.</span>
        <small>{admin ? "小组管理台" : "个人学习工作台 · v0.1"}</small>
      </div>
      {clearing && (
        <Modal title="移除示例学习记录" onClose={() => setClearing(false)}>
          <div className="modal-body">
            <p>
              这会移除初始示例评估、示例收藏和示例浏览记录。总览将重新计算你的掌握情况。
            </p>
            <ErrorNotice message={error} />
            <div className="modal-actions">
              <Button onClick={() => setClearing(false)}>取消</Button>
              <Button variant="primary" busy={busy} onClick={removeExamples}>
                移除示例记录
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
