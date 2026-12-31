import { useState } from "react";
import { strToU8, zipSync } from "fflate";

function download({ name, files }) {
  const entries = Object.fromEntries(
    files.map(({ path, text }) => [name + "/" + path, strToU8(text)]),
  );
  const url = URL.createObjectURL(
    new Blob([zipSync(entries)], { type: "application/zip" }),
  );
  const link = document.createElement("a");
  link.download = name + ".zip";
  link.href = url;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export default function PracticeProject({ project, folded = false }) {
  const [failed, setFailed] = useState(false);
  const Panel = folded ? "details" : "aside";
  return (
    <Panel className="lesson-file lesson-project" aria-label="配套练习工程">
      {folded ? (
        <summary>运行与下载 · {project.title}</summary>
      ) : (
        <strong>配套练习 · {project.title}</strong>
      )}
      <p>{project.setup}</p>
      <p>解压后在 {project.name} 目录打开终端，逐行运行。</p>
      <pre>
        <code>{project.command}</code>
      </pre>
      {project.observe && (
        <p className="project-observation">
          <b>本课核对</b>　{project.observe}
        </p>
      )}
      {project.optionalScripts && (
        <details className="project-optional">
          <summary>选做本课实验 · {project.optionalScripts.join("、")}</summary>
          <p>
            先看 README.md 核对适用系统和依赖。以下用 Python 3.12，
            第一次创建独立环境并联网安装。已装好可直接运行最后的脚本。
          </p>
          {(project.optionalPosixOnly
            ? ["macOS / Linux"]
            : ["macOS / Linux", "Windows"]
          ).map((platform, i) => {
            const run = i ? ".venv\\Scripts\\python.exe" : ".venv/bin/python";
            return (
              <div key={platform}>
                <small>{platform}</small>
                <pre>
                  <code>
                    {[
                      (i ? "py -3.12" : "python3.12") + " -m venv .venv",
                      run + " -m pip install -r requirements.txt",
                      ...project.optionalScripts.map(
                        (file) => run + " " + file,
                      ),
                    ].join("\n")}
                  </code>
                </pre>
              </div>
            );
          })}
        </details>
      )}
      <div className="lesson-file-actions">
        <button
          onClick={() => {
            try {
              download(project);
              setFailed(false);
            } catch {
              setFailed(true);
            }
          }}
        >
          下载 {project.name}.zip
        </button>
        <small>{project.files.length} 个源文件与说明</small>
      </div>
      {failed && (
        <p role="alert">下载失败。可展开文件，按路径分别保存为 UTF-8 文本。</p>
      )}
      <details>
        <summary>查看目录与文件内容</summary>
        {project.files.map(({ path, text }) => (
          <details key={path}>
            <summary>{path}</summary>
            <pre>
              <code>{text}</code>
            </pre>
          </details>
        ))}
      </details>
    </Panel>
  );
}
