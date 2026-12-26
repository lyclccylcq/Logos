import {
  openSync,
  closeSync,
  readSync,
  fstatSync,
  readFileSync,
} from "node:fs";

// Generated packages contain long ASCII images next to Chinese text. Keeping
// all of them in a single UTF-16 JSON string exceeds a small V8 heap. Scan for
// the generator's exact image field, then let JSON.parse handle the rest.
const marker = Buffer.from('"base64":"');
function directory(fd, size) {
  const buffer = Buffer.allocUnsafe(256 * 1024);
  const metadata = [],
    images = [];
  let offset = 0,
    start = null;
  while (offset < size) {
    const length = readSync(
      fd,
      buffer,
      0,
      Math.min(buffer.length, size - offset),
      offset,
    );
    if (!length) throw new Error("Incomplete reading package");
    const block = buffer.subarray(0, length);
    let i = 0;
    while (i < length) {
      if (start !== null) {
        const end = block.indexOf(34, i);
        if (end < 0) {
          i = length;
          break;
        }
        images.push({ start, length: offset + end - start });
        start = null;
        i = end;
      }
      const next = block.indexOf(marker, i);
      if (next < 0) {
        // Reread any partial field name at the next block boundary.
        const end =
          offset + length === size
            ? length
            : Math.max(i, length - marker.length + 1);
        metadata.push(Buffer.from(block.subarray(i, end)));
        i = end;
        break;
      }
      const end = next + marker.length;
      metadata.push(
        Buffer.from(block.subarray(i, end)),
        Buffer.from("@image:" + images.length),
      );
      i = end;
      start = offset + i;
    }
    if (!i) throw new Error("Incomplete reading package");
    offset += i;
  }
  if (start !== null) throw new Error("Incomplete reading image");
  const bundle = JSON.parse(Buffer.concat(metadata).toString("utf8"));
  let restored = 0;
  for (const asset of bundle.assets ?? []) {
    if (asset.base64 !== "@image:" + restored) continue;
    const image = images[restored++];
    Object.defineProperty(asset, "base64", {
      enumerable: true,
      get() {
        if (image.length > 12_000_000)
          throw new Error("Oversized reading image");
        const value = Buffer.allocUnsafe(image.length);
        if (readSync(fd, value, 0, image.length, image.start) !== image.length)
          throw new Error("Incomplete reading image");
        const text = value.toString("latin1");
        if (!/^[a-zA-Z0-9+/]*={0,2}$/.test(text))
          throw new Error("Invalid reading image");
        return text;
      },
    });
  }
  if (restored !== images.length)
    throw new Error("Invalid reading image positions");
  return bundle;
}

// Consume the bundle synchronously. The validated bytes are written inside
// the caller's SQLite transaction while the same file descriptor is open.
export function withBundleFile(path, consume) {
  const fd = openSync(path, "r");
  try {
    const { size } = fstatSync(fd);
    return consume(
      size > 8_000_000
        ? directory(fd, size)
        : JSON.parse(readFileSync(fd, "utf8")),
    );
  } finally {
    closeSync(fd);
  }
}
