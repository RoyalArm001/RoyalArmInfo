(function () {
  const BASE = new URL(".", window.location.href).pathname;
  const API_BASE = BASE + "api/";

  window.API = {
    async get(path) {
      const r = await fetch(API_BASE + path, { credentials: "include" });
      const txt = await r.text();
      try { return JSON.parse(txt); }
      catch { return { ok:false, error:"NON_JSON_RESPONSE", status:r.status, body:txt.slice(0,800) }; }
    },
    async post(path, body) {
      const r = await fetch(API_BASE + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body || {})
      });
      const txt = await r.text();
      try { return JSON.parse(txt); }
      catch { return { ok:false, error:"NON_JSON_RESPONSE", status:r.status, body:txt.slice(0,800) }; }
    }
  };
})();
