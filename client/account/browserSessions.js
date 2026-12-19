// The same Pages site can connect to a different backend between releases.
// Keep the backend origin in the key and never copy the user's password.
export function validSession(value) {
  return (
    /^[A-Za-z0-9_-]{43}$/.test(value?.token) &&
    Number.isSafeInteger(value.expiresAt) &&
    value.expiresAt > Date.now()
  );
}

export function browserSessions(sessionKey) {
  function read() {
    if (typeof window === "undefined") return null;
    for (const name of ["localStorage", "sessionStorage"]) {
      try {
        const value = JSON.parse(window[name].getItem(sessionKey));
        if (validSession(value)) return value;
        window[name].removeItem(sessionKey);
      } catch {}
    }
    return null;
  }
  function clear(token) {
    if (typeof window === "undefined") return;
    for (const name of ["localStorage", "sessionStorage"]) {
      try {
        // A different tab can replace the shared token before its storage
        // event arrives here. Do not delete that login on a late 401.
        if (
          token &&
          JSON.parse(window[name].getItem(sessionKey))?.token !== token
        )
          continue;
        window[name].removeItem(sessionKey);
      } catch {}
    }
  }
  function save(session) {
    try {
      window.localStorage.setItem(sessionKey, JSON.stringify(session));
    } catch {
      try {
        window.sessionStorage.setItem(sessionKey, JSON.stringify(session));
      } catch {}
      return;
    }
    try {
      if (window.sessionStorage !== window.localStorage)
        window.sessionStorage.removeItem(sessionKey);
    } catch {}
  }
  return { read, clear, save };
}
