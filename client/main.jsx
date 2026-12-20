import "katex/dist/katex.min.css";
import "./reading/reading.css";
import "./styles.css";
import "./study/study.css";
import "./admin/admin.css";
import "./teacher/teacher.css";
import { Component } from "react";
import { createRoot } from "react-dom/client";
import AccessGate from "./account/AccessGate.jsx";
import { Button, Empty } from "./ui.jsx";
import App from "./app/App.jsx";
import { applyTheme } from "./app/theme.js";

class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <div className="boot-screen">
          <Empty
            icon="alert"
            title="页面未能正常显示"
            action={
              <Button onClick={() => window.location.reload()}>重新加载</Button>
            }
          >
            已保存的学习记录可以在重新加载后恢复。
          </Empty>
        </div>
      );
    return this.props.children;
  }
}
// Use the device appearance until the account preferences arrive.
applyTheme(window.matchMedia("(prefers-color-scheme: dark)").matches);
createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <AccessGate app={App} />
  </ErrorBoundary>,
);
