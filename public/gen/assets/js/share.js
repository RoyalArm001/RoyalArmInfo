(() => {
  "use strict";
  const openBtn = document.getElementById("btn-share");
  if (!openBtn) return;

  const t = (k, ...a) => (window.FTI18N?.t ? window.FTI18N.t(k, ...a) : k);

  const dialog = document.createElement("dialog");
  dialog.id = "sh-dialog";
  dialog.setAttribute("aria-labelledby", "sh-title");
  document.body.append(dialog);

  let busy = false;
  let links = [];

  function getLineages() {
    const K = window.FTKinship;
    const people = window.FTAppState?.getPeople?.() || window.FT?.people || [];
    const branches = window.FTAppState?.getBranches?.() || window.FT?.branches || [];
    const savedRoot = window.FTAppState?.getRootId?.() || null;
    if (!K || !people.length) return [];
    const stats = K.computeTreeStats(people, branches, savedRoot);
    return stats.branches || [];
  }

  function buildMarkup(presetClan = "") {
    const lineages = getLineages();
    const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const scopeOpts = [`<option value="">${esc(t("shareScopeAll"))}</option>`]
      .concat(lineages.map((b) => `<option value="${esc(b.key)}"${presetClan && (presetClan === b.key || presetClan === b.founderId) ? " selected" : ""}>${esc(b.name)} (${b.total})</option>`))
      .join("");

    dialog.innerHTML = `
      <header class="sh-head">
        <div>
          <h2 id="sh-title">${t("shareTitle")}</h2>
          <small>${t("shareSubtitle")}</small>
        </div>
        <button type="button" id="sh-close" aria-label="${t("close")}">×</button>
      </header>
      <div class="sh-body">
        <div id="sh-notice" role="status" aria-live="polite"></div>

        <section class="sh-secret" id="sh-secret" hidden>
          <h3>${t("shareCreatedTitle")}</h3>
          <p>${t("shareOnceNote")}</p>
          <div class="sh-secret-row">
            <input type="text" id="sh-url" readonly aria-label="${t("shareTitle")}" autocomplete="off" />
            <button type="button" id="sh-copy" class="sh-primary">${t("shareCopy")}</button>
            <button type="button" id="sh-done" class="sh-secondary">${t("shareDone")}</button>
          </div>
        </section>

        <form class="sh-form" id="sh-create-form" novalidate>
          <h3>${t("shareNew")}</h3>
          <label class="sh-field">
            <span>${t("shareLabel")}</span>
            <input type="text" id="sh-label" maxlength="60" placeholder="${t("shareLabelPlaceholder")}" autocomplete="off" required />
          </label>
          <label class="sh-field">
            <span>${t("shareScopeLabel")}</span>
            <select id="sh-scope">${scopeOpts}</select>
          </label>
          <div class="sh-modes">
            <label class="sh-mode-card" data-mode="view">
              <input type="radio" name="sh-mode" value="view" checked />
              <strong>${t("shareModeView")}</strong>
              <small>${t("shareModeViewDesc")}</small>
            </label>
            <label class="sh-mode-card" data-mode="edit">
              <input type="radio" name="sh-mode" value="edit" />
              <strong>${t("shareModeEdit")}</strong>
              <small>${t("shareModeEditDesc")}</small>
            </label>
          </div>
          <label class="sh-field">
            <span>${t("shareExpiry")}</span>
            <select id="sh-days">
              <option value="7" selected>${t("shareDays7")}</option>
              <option value="30">${t("shareDays30")}</option>
              <option value="90">${t("shareDays90")}</option>
            </select>
          </label>
          <label style="display:flex;gap:10px;align-items:flex-start;line-height:1.6;font-size:13px">
            <input type="checkbox" id="sh-confirm" required style="flex:none;width:18px;height:18px;margin-top:2px">
            <span>${t("shareConfirmLegal")} <a href="/privacy#gen" target="_blank" rel="noopener noreferrer">${t("shareRules")}</a></span>
          </label>
          <button type="submit" class="sh-primary" id="sh-submit">${t("shareCreateBtn")}</button>
        </form>

        <section class="sh-list">
          <h3>${t("shareActive")} (<span id="sh-count">0</span> / 10)</h3>
          <div class="sh-links" id="sh-links"></div>
        </section>
      </div>
    `;

    dialog.querySelector("#sh-close").onclick = () => dialog.close();
    dialog.querySelector("#sh-done").onclick = () => {
      dialog.querySelector("#sh-url").value = "";
      dialog.querySelector("#sh-secret").hidden = true;
    };
    dialog.querySelector("#sh-copy").onclick = async () => {
      const inp = dialog.querySelector("#sh-url");
      if (!inp.value) return;
      try {
        await navigator.clipboard.writeText(inp.value);
        notice(t("shareCopied"));
      } catch {
        inp.select();
        notice(t("shareCopyManual"));
      }
    };
    dialog.querySelector("#sh-create-form").onsubmit = onCreate;
  }

  function notice(msg, kind = "ok") {
    const el = dialog.querySelector("#sh-notice");
    if (!el) return;
    el.dataset.kind = kind;
    el.textContent = msg || "";
  }

  function fmtExpiry(ts) {
    if (!ts) return t("shareNoExpiry");
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, "0");
    return `${t("shareUntil")} ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
  }

  function renderLinks() {
    const wrap = dialog.querySelector("#sh-links");
    const count = dialog.querySelector("#sh-count");
    if (!wrap || !count) return;
    count.textContent = String(links.length);
    wrap.replaceChildren();
    if (!links.length) {
      const p = document.createElement("p");
      p.className = "sh-empty";
      p.textContent = t("shareEmpty");
      wrap.append(p);
      return;
    }
    for (const item of links) {
      const row = document.createElement("div");
      row.className = "sh-item";

      const main = document.createElement("div");
      main.className = "sh-item-main";
      const title = document.createElement("div");
      title.className = "sh-item-title";
      const lbl = document.createElement("span");
      lbl.textContent = item.label;
      const badge = document.createElement("span");
      badge.className = "sh-badge";
      badge.dataset.mode = item.mode;
      badge.textContent = item.mode === "edit" ? t("shareModeEdit") : t("shareModeView");
      const scopeBadge = document.createElement("span");
      scopeBadge.className = "sh-badge sh-scope-badge";
      scopeBadge.dataset.scoped = item.scopeClan ? "1" : "0";
      scopeBadge.textContent = item.scopeClan ? `${t("shareScopeBadge")}: ${item.scopeName || item.scopeClan}` : t("shareBadgeAll");
      title.append(lbl, badge, scopeBadge);
      const meta = document.createElement("small");
      meta.textContent = fmtExpiry(item.expiresAt);
      main.append(title, meta);

      const rev = document.createElement("button");
      rev.type = "button";
      rev.className = "sh-revoke";
      rev.textContent = t("shareRevoke");
      rev.onclick = () => onRevoke(item);

      row.append(main, rev);
      wrap.append(row);
    }
  }

  async function api(url, opts) {
    const res = await fetch(url, Object.assign({
      credentials: "same-origin",
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
      headers: { "Content-Type": "application/json" },
    }, opts || {}));
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      location.replace("/login");
      throw new Error("Unauthorized");
    }
    if (!res.ok || data?.ok === false) {
      throw new Error(data?.error || t("shareErrGeneric"));
    }
    return data;
  }

  async function loadLinks() {
    notice("");
    try {
      const data = await api("/api/gen/share", { method: "GET" });
      links = Array.isArray(data.links) ? data.links : [];
      renderLinks();
    } catch (err) {
      notice(err.message || t("shareErrGeneric"), "error");
    }
  }

  async function onCreate(e) {
    e.preventDefault();
    if (busy) return;
    const label = dialog.querySelector("#sh-label").value.trim();
    if (!label) {
      notice(t("shareLabelRequired"), "error");
      dialog.querySelector("#sh-label").focus();
      return;
    }
    const mode = dialog.querySelector('input[name="sh-mode"]:checked')?.value === "edit" ? "edit" : "view";
    const days = Number(dialog.querySelector("#sh-days").value);
    const scopeClan = dialog.querySelector("#sh-scope")?.value?.trim() || null;
    const scopeName = scopeClan
      ? (dialog.querySelector("#sh-scope")?.selectedOptions?.[0]?.textContent || "").replace(/\s*\(\d+\)\s*$/, "").trim() || null
      : null;
    busy = true;
    const btn = dialog.querySelector("#sh-submit");
    btn.disabled = true;
    notice("");
    try {
      const payload = { action: "create", label, mode, days, confirmSharing: dialog.querySelector("#sh-confirm").checked };
      if (scopeClan) {
        payload.scopeClan = scopeClan;
        if (scopeName) payload.scopeName = scopeName;
      }
      const data = await api("/api/gen/share", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      links = Array.isArray(data.links) ? data.links : links;
      renderLinks();
      dialog.querySelector("#sh-label").value = "";
      dialog.querySelector("#sh-confirm").checked = false;
      if (data.url) {
        const inp = dialog.querySelector("#sh-url");
        inp.value = data.url;
        dialog.querySelector("#sh-secret").hidden = false;
        inp.focus();
        inp.select();
      }
    } catch (err) {
      notice(err.message || t("shareErrGeneric"), "error");
    } finally {
      busy = false;
      btn.disabled = false;
    }
  }

  async function onRevoke(item) {
    if (busy) return;
    if (!confirm(t("shareConfirmRevoke", item.label))) return;
    busy = true;
    try {
      const data = await api("/api/gen/share", {
        method: "POST",
        body: JSON.stringify({ action: "revoke", slot: item.slot }),
      });
      links = Array.isArray(data.links) ? data.links : [];
      renderLinks();
      notice(t("shareRevoked"));
    } catch (err) {
      notice(err.message || t("shareErrGeneric"), "error");
    } finally {
      busy = false;
    }
  }

  function openDialog(presetClan = "", presetLabel = "") {
    if (document.body.dataset.shareMode) return;
    document.getElementById("profile-tools")?.hidePopover?.();
    buildMarkup(presetClan);
    if (presetLabel) {
      const lbl = dialog.querySelector("#sh-label");
      if (lbl) lbl.value = presetLabel;
    }
    if (!dialog.open) dialog.showModal();
    loadLinks();
  }

  openBtn.addEventListener("click", () => openDialog());
  window.FTShare = {
    open: () => openDialog(),
    openForLineage: (clanKey, clanName) => {
      document.getElementById("usersModal")?.classList.add("hidden");
      openDialog(clanKey || "", clanName || "");
    },
  };
})();
