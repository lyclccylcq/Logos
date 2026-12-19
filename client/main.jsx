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
createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <AccessGate app={App} />
  </ErrorBoundary>,
);
