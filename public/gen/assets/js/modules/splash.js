(function () {
  // Genealogy • Diagnostic (Splash)
  // - Pretty UI
  // - Works offline-first
  // - file:// => SKIP (browser blocks fetch) but still shows progress
  // - http(s) => real OK/FAIL checks
  // - NEVER blocks app

  if (window.__FT_SPLASH_SINGLETON__) return;
  window.__FT_SPLASH_SINGLETON__ = true;


  // Diagnostic overlay is optional.
  // We ALWAYS do a quick file-check in the background (console only),
  // but we show the UI overlay only when:
  //   - URL has ?diag=1  OR
  //   - localStorage ft_diag = "1"
  let UI_ENABLED = false;
  try{
    const qp = new URLSearchParams(location.search);
    UI_ENABLED = (qp.get("diag")==="1") || (localStorage.getItem("ft_diag")==="1");
  }catch(e){ UI_ENABLED = false; }

// Also: run only once per browser tab session
try{
  if(sessionStorage.getItem("ft_splash_ran")==="1") return;
  sessionStorage.setItem("ft_splash_ran","1");
}catch(e){ /* ignore */ }

  const CHECK_FILES = [
    "/gen/data/people.js",
    "/gen/data/branches.js",
    "/gen/assets/js/store.js",

    "/gen/assets/js/modules/users.js",
    "/gen/assets/js/modules/users-ui.js",
    "/gen/assets/js/modules/settings-ui.js",
    "/gen/assets/js/modules/splash.js",

    "/gen/assets/js/ui/toast.ui.js",
    "/gen/assets/js/core/app.state.js",
    "/gen/assets/js/core/app.permissions.js",
    "/gen/assets/js/ui/panel.ui.js",
    "/gen/assets/js/ui/legend.ui.js",
    "/gen/assets/js/modals/person.modal.js",

    "/gen/assets/js/tree.js",
    "/gen/assets/js/interaction.js",
    "/gen/assets/js/core/app.boot.js",
    "/gen/assets/js/app.js",
  ];

  const $ = (s) => document.querySelector(s);

  function ensureStyles() {
    if (document.getElementById("ft-splash-style")) return;
    const st = document.createElement("style");
    st.id = "ft-splash-style";
    st.textContent = `
      #splashDiag{
        position: fixed; inset: 0;
        display: grid; place-items: center;
        z-index: 9999;
        background: radial-gradient(900px 600px at 30% 40%, rgba(255,190,120,.10), transparent 60%),
                    radial-gradient(900px 600px at 70% 60%, rgba(120,190,255,.10), transparent 60%),
                    rgba(0,0,0,.55);
        backdrop-filter: blur(10px);
      }
      #splashDiag.hidden{ display:none; }
      #splashDiag .card{
        width: min(920px, calc(100vw - 32px));
        border-radius: 16px;
        border: 1px solid rgba(255,255,255,.14);
        background: linear-gradient(135deg, rgba(20,20,26,.88), rgba(12,12,16,.82));
        box-shadow: 0 30px 90px rgba(0,0,0,.55);
        overflow: hidden;
      }
      #splashDiag .top{
        display:flex; align-items:center; justify-content:space-between;
        padding: 14px 16px;
        border-bottom: 1px solid rgba(255,255,255,.10);
      }
      #splashDiag .title{
        font: 700 14px/1.2 system-ui, -apple-system, Segoe UI, Roboto, Arial;
        letter-spacing: .2px;
        color: rgba(255,255,255,.92);
      }
      #splashDiag .meta{
        font: 600 12px/1.2 system-ui, -apple-system, Segoe UI, Roboto, Arial;
        color: rgba(255,255,255,.65);
      }
      #splashDiag .body{ padding: 14px 16px 16px; }
      #splashDiag .status{
        font: 600 13px/1.2 system-ui, -apple-system, Segoe UI, Roboto, Arial;
        color: rgba(255,255,255,.84);
        margin-bottom: 10px;
      }
      #splashDiag .bar{
        height: 10px; border-radius: 999px;
        background: rgba(255,255,255,.08);
        overflow: hidden;
        border: 1px solid rgba(255,255,255,.10);
      }
      #splashDiag .bar > i{
        display:block; height: 100%;
        width: 0%;
        background: linear-gradient(90deg, rgba(255,200,120,.90), rgba(120,220,255,.90));
        border-radius: 999px;
        transition: width .18s ease;
      }
      #splashDiag .countsRow{
        display:flex; gap:10px; flex-wrap:wrap;
        margin-top: 10px;
        font: 600 12px/1.2 system-ui, -apple-system, Segoe UI, Roboto, Arial;
        color: rgba(255,255,255,.75);
      }
      #splashDiag .pill{
        padding: 6px 10px;
        border-radius: 999px;
        border: 1px solid rgba(255,255,255,.12);
        background: rgba(0,0,0,.18);
      }
      #splashDiag .log{
        margin-top: 12px;
        max-height: 180px;
        overflow: auto;
        border-radius: 12px;
        border: 1px solid rgba(255,255,255,.10);
        background: rgba(0,0,0,.22);
        padding: 10px;
        font: 600 12px/1.35 ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
        color: rgba(255,255,255,.78);
      }
      #splashDiag .line{ display:flex; gap:10px; padding: 2px 0; }
      #splashDiag .k{ width: 64px; flex: 0 0 64px; opacity:.95; }
      #splashDiag .m{ flex: 1 1 auto; opacity:.95; word-break: break-word; }
      #splashDiag .ok .k{ color: rgba(140,255,190,.95); }
      #splashDiag .fail .k{ color: rgba(255,140,140,.95); }
      #splashDiag .skip .k{ color: rgba(255,215,120,.95); }
      #splashDiag .hint{
        margin-top: 10px;
        font: 600 12px/1.35 system-ui, -apple-system, Segoe UI, Roboto, Arial;
        color: rgba(255,255,255,.60);
      }
      #splashDiag .actions{
        margin-top: 12px;
        display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap;
      }
      #splashDiag .btn{
        cursor: pointer;
        padding: 8px 12px;
        border-radius: 12px;
        border: 1px solid rgba(255,255,255,.14);
        background: rgba(0,0,0,.20);
        color: rgba(255,255,255,.86);
        font: 700 12px/1 system-ui, -apple-system, Segoe UI, Roboto, Arial;
      }
      #splashDiag .btn:hover{ background: rgba(0,0,0,.28); }
    `;
    document.head.appendChild(st);
  }

  function mountUI() {
    ensureStyles();
    if ($("#splashDiag")) return;

    const host = document.createElement("div");
    host.id = "splashDiag";
    host.innerHTML = `
      <div class="card">
        <div class="top">
          <div class="title">Genealogy • Diagnostic</div>
          <div class="meta" id="sd-mode"></div>
        </div>
        <div class="body">
          <div class="status" id="sd-status">Ստուգում ենք ֆայլերը…</div>
          <div class="bar"><i id="sd-bar"></i></div>

          <div class="countsRow">
            <div class="pill" id="sd-counts">0/0</div>
            <div class="pill" id="sd-ok">OK 0</div>
            <div class="pill" id="sd-fail">FAIL 0</div>
            <div class="pill" id="sd-skip">SKIP 0</div>
          </div>

          <div class="log" id="sd-log"></div>

          <div class="hint" id="sd-hint"></div>

          <div class="actions">
            <button class="btn" id="sd-close">Փակել</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(host);

    $("#sd-close").addEventListener("click", () => closeUI());
  }

  function closeUI() {
    const h = $("#splashDiag");
    if (!h) return;
    h.classList.add("hidden");
  }

  function addLine(kind, msg) {
    const log = $("#sd-log");
    const row = document.createElement("div");
    row.className = `line ${kind}`;
    row.innerHTML = `<span class="k">${kind.toUpperCase()}</span><span class="m">${escapeHtml(msg)}</span>`;
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
  }

  function escapeHtml(s) {
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function setCounts(i, total, ok, fail, skip) {
    $("#sd-counts").textContent = `${i}/${total}`;
    $("#sd-ok").textContent = `OK ${ok}`;
    $("#sd-fail").textContent = `FAIL ${fail}`;
    $("#sd-skip").textContent = `SKIP ${skip}`;

    const pct = total ? Math.round((i / total) * 100) : 0;
    $("#sd-bar").style.width = pct + "%";
  }

  async function checkOne(src) {
    const t0 = performance.now();
    const r = await fetch(src, { cache: "no-store" });
    const ms = Math.round(performance.now() - t0);
    return { ok: r.ok, ms };
  }

  async function run() {
    if(UI_ENABLED) mountUI();

    const mode = location.protocol === "file:" ? "file://" : location.origin;
    if(UI_ENABLED) $("#sd-mode").textContent = mode;

    const total = CHECK_FILES.length;
    let ok = 0,
      fail = 0,
      skip = 0;

    if(UI_ENABLED) setCounts(0, total, ok, fail, skip);

    const isFile = location.protocol === "file:";

    if(UI_ENABLED){
      $("#sd-hint").textContent = isFile
        ? "file:// ռեժիմում browser-ը fetch-ով ֆայլ չի ստուգում։ Local server օգտագործիր strict check-ի համար։"
        : "Սա միայն ստուգում է կմախքը․ FAIL լինի/չլինի՝ ծրագիրը շարունակում է։";
    }

    const tStart = performance.now();

    for (let i = 0; i < total; i++) {
      const src = CHECK_FILES[i];

      if (isFile) {
        skip++;
        if(UI_ENABLED){
          addLine("skip", `${src} (file:// fetch blocked)`);
          setCounts(i + 1, total, ok, fail, skip);
        }
        continue;
      }

      try {
        const res = await checkOne(src);
        if (res.ok) {
          ok++;
          if(UI_ENABLED) addLine("ok", `${src} (${res.ms}ms)`);
        } else {
          fail++;
          if(UI_ENABLED) addLine("fail", `${src}`);
        }
      } catch (e) {
        fail++;
        if(UI_ENABLED) addLine("fail", `${src}`);
      }

      if(UI_ENABLED) setCounts(i + 1, total, ok, fail, skip);
    }

    const totalMs = Math.round(performance.now() - tStart);

    // Save report for debugging
    window.FTSplashReport = { ok, fail, skip, total, ms: totalMs, when: Date.now() };

    if(UI_ENABLED){
      if (fail === 0) {
        $("#sd-status").textContent = `Ավարտվեց (${totalMs}ms) — OK`;
        addLine("ok", `Ready (${totalMs}ms) — OK`);
      } else {
        $("#sd-status").textContent = `Կան խնդիրներ (FAIL=${fail}) — ծրագիրը շարունակվում է`;
        addLine("fail", `Ready (${totalMs}ms) — FAIL=${fail} (չի կանգնում)`);
      }

      // Auto close after a few seconds (keep longer for file:// so user can read)
      const autoCloseMs = isFile ? 3500 : 2000;
      setTimeout(() => closeUI(), autoCloseMs);
    } else {
      // Console-only mode (no flash)
      const tag = fail === 0 ? "OK" : `FAIL=${fail}`;
      console.log(`[SplashCheck] ${tag} (${totalMs}ms)`, window.FTSplashReport);
    }
  }

  if (document.readyState !== "loading") run();
  else document.addEventListener("DOMContentLoaded", run, { once: true });
})();
