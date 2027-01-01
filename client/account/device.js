import { loginMessage } from "../../shared/account.mjs";

const encode = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");

// Non-exportable private keys work on both Pages and the direct origin.
// Use a read-write transaction for the first insert so two opening tabs
// always agree on the same key, including migration of an old session.
async function readOrCreate(origin) {
  const pair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign", "verify"],
  );
  const proposed = {
    privateKey: pair.privateKey,
    publicKey: encode(await crypto.subtle.exportKey("spki", pair.publicKey)),
  };
  const db = await new Promise((resolve, reject) => {
    const request = window.indexedDB.open("logos:login-devices:v1", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("keys");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("blocked"));
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("keys", "readwrite");
      const store = tx.objectStore("keys");
      const request = store.get(origin);
      request.onsuccess = () => {
        if (!request.result) store.add(proposed, origin);
      };
      tx.oncomplete = () => resolve(request.result || proposed);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export function browserDevice(origin) {
  let pending;
  function keys() {
    pending ??= readOrCreate(origin).catch(() => {
      pending = undefined;
      throw new Error(
        "无法记住此浏览器。请使用 HTTPS 打开 Logos，并允许保存网站数据。",
      );
    });
    return pending;
  }
  return {
    async publicKey() {
      return (await keys()).publicKey;
    },
    async proof(username, action, getChallenge) {
      const { publicKey, privateKey } = await keys();
      const { challenge } = await getChallenge();
      const signature = await crypto.subtle.sign(
        { name: "ECDSA", hash: "SHA-256" },
        privateKey,
        loginMessage(action, username, challenge),
      );
      return { username, publicKey, challenge, signature: encode(signature) };
    },
  };
}
