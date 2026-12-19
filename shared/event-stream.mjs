// A network chunk may end inside a UTF-8 character or a CRLF pair. Only a
// blank line ends a frame. A truncated final result must never be committed.
export async function* readEvents(stream) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let cursor = 0;
  let event = "";
  let data = [];
  let ended = false;
  try {
    while (!ended) {
      const { value, done } = await reader.read();
      ended = done;
      buffer += decoder.decode(value, { stream: !done });
      let start = 0;
      // A workspace result can span many chunks on a single data line.
      // Resume where we left off rather than rescanning it on every read.
      let i = cursor;
      for (; i < buffer.length; i++) {
        const ch = buffer[i];
        if (ch !== "\r" && ch !== "\n") continue;
        if (ch === "\r" && i === buffer.length - 1 && !done) break;
        const line = buffer.slice(start, i);
        if (ch === "\r" && buffer[i + 1] === "\n") i++;
        start = i + 1;
        if (!line) {
          if (data.length) yield { event, data: data.join("\n") };
          event = "";
          data = [];
          continue;
        }
        const colon = line.indexOf(":");
        if (colon < 1) continue;
        const field = line.slice(0, colon);
        const text = line.slice(colon + 1).replace(/^ /, "");
        if (field === "event") event = text;
        if (field === "data") data.push(text);
      }
      buffer = buffer.slice(start);
      cursor = i - start;
    }
  } finally {
    if (!ended) await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
