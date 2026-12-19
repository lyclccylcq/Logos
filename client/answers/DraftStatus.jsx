import { Button, Icon } from "../ui.jsx";

const labels = {
  loading: "正在加载服务器草稿…",
  pending: "草稿等待保存…",
  saving: "正在保存到服务器…",
  saved: "草稿已保存到服务器",
  error: "草稿保存未完成",
  conflict: "草稿存在其他修改",
};

export default function DraftStatus({ draft }) {
  return (
    <div className={"draft-status " + draft.status}>
      <span>
        <Icon name={draft.status === "saved" ? "shield" : "clock"} size={13} />
        {labels[draft.status]}
      </span>
      {draft.error && (
        <div className="draft-problem" role="alert">
          <p>{draft.error}</p>
          {draft.conflict && (
            <textarea
              aria-label="服务器上的草稿"
              readOnly
              value={draft.conflict.content}
            />
          )}
          <div>
            {draft.conflict ? (
              <>
                <Button type="button" onClick={() => draft.resolve(true)}>
                  使用服务器草稿
                </Button>
                <Button type="button" onClick={() => draft.resolve(false)}>
                  保留当前草稿
                </Button>
              </>
            ) : (
              <Button type="button" onClick={draft.retry}>
                {draft.loading ? "重新加载" : "重试保存"}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
