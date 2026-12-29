(() => {
  "use strict";

  const api = window.FTUsers;
  const keys = ["ft_session_v1", "ft_people_v1", "ft_branches_v1", "ft_root_id_v2"];
  const safePath = typeof location !== "undefined" ? String(location.pathname || "") : "";
  const isSharePage = safePath === "/share" || safePath === "/gen/share";
  const shareToken = isSharePage ? String(location.hash || "").slice(1).trim() : "";
  const isValidShareToken = /^sh1\.[1-9]\d{0,19}\.(?:[1-9]|10)\.[\w-]{43}$/.test(shareToken);
  let shareMode = null;
  window.FT = window.FT || {};
  let userId = null;
  let dirty = false;
  let saving;
  let timer;
  let lastKnownUpdatedAt = null;
  let lastSaveResult = { ok: true };

  function showSaveBanner(kind, message) {
    if (typeof document === "undefined" || !document.body || !document.createElement) return;
    let banner = document.getElementById("save-status-banner");
    if (!kind) {
      banner?.remove?.();
      return;
    }
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "save-status-banner";
      banner.setAttribute("role", "alert");
      document.body.appendChild(banner);
    }
    banner.dataset.kind = kind;
    banner.replaceChildren();
    const txt = document.createElement("span");
    txt.textContent = message;
    banner.appendChild(txt);
    const btn = document.createElement("button");
    btn.type = "button";
    if (kind === "conflict") {
      btn.textContent = window.FTI18N?.t ? window.FTI18N.t("reloadBtn") : "Թարմացնել";
      btn.onclick = () => location.reload();
    } else {
      btn.textContent = window.FTI18N?.t ? window.FTI18N.t("retryBtn") : "Կրկին փորձել";
      btn.onclick = () => { pushNow(); };
    }
    banner.appendChild(btn);
  }

  function syncRootCache(people, explicitRootId, allowGlobalMobileKey) {
    const head = Array.isArray(people) ? people.find((p) => p && p.isHead === true && p.id != null) : null;
    const rootId = explicitRootId || (head ? String(head.id) : null);
    if (rootId) sessionStorage.setItem(keys[3], rootId);
    else sessionStorage.removeItem(keys[3]);
    if (allowGlobalMobileKey) {
      try {
        if (rootId) localStorage.setItem("ft_root_id_v1", rootId);
        else localStorage.removeItem("ft_root_id_v1");
      } catch {}
    }
    return rootId;
  }

  function renderShareBanner(mode, label, scopeName, customPrefix) {
    document.body.dataset.shareMode = mode;
    let banner = document.getElementById("share-banner");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "share-banner";
      const slot = document.body.classList.contains("mobile-tree")
        ? document.getElementById("mAccessBannerSlot")
        : null;
      (slot || document.body).appendChild(banner);
    }
    banner.dataset.mode = mode;
    banner.replaceChildren();
    const dot = document.createElement("span");
    dot.className = "sh-dot";
    const text = document.createElement("span");
    const modeKey = mode === "edit" ? "shareBannerEdit" : "shareBannerView";
    const prefix = customPrefix || (window.FTI18N?.t ? window.FTI18N.t(modeKey) : (mode === "edit" ? "Խմբագրման հղում" : "Դիտման հղում"));
    const parts = [prefix];
    if (scopeName) parts.push(scopeName);
    if (label && label !== scopeName) parts.push(label);
    text.textContent = parts.join(" · ");
    banner.append(dot, text);
  }

  function applyRoleUiRestrictions(user) {
    const isCollab = user?.accessType === "collaborator";
    const isShare = isSharePage || user?.id === "share";
    if (isCollab) {
      document.body.dataset.accessType = "collaborator";
      for (const id of ["btn-share", "gm-open", "btn-collab-users", "btn-backup", "mCollabOpen", "mLnAutoCreate", "mLnAutoSurnames"]) {
        const node = document.getElementById(id);
        if (node) node.hidden = true;
      }
      const modeText = window.FTI18N?.t
        ? window.FTI18N.t(user.accessRole === "edit" ? "collabBannerEdit" : "collabBannerView")
        : (user.accessRole === "edit" ? "Խմբագրիչ" : "Ընթերցող");
      renderShareBanner(
        user.accessRole === "edit" ? "edit" : "view",
        user.fullName || user.username,
        user.scopeName || user.ownerName || "",
        modeText,
      );
    } else if (isShare) {
      for (const id of ["btn-collab-users", "mCollabOpen"]) {
        const node = document.getElementById(id);
        if (node) node.hidden = true;
      }
    }
  }

  function showShareError(msg) {
    const el = document.getElementById("account-loading");
    if (!el) return;
    document.documentElement.setAttribute("data-loading", "");
    el.replaceChildren();
    const p = document.createElement("div");
    p.textContent = msg;
    const link = document.createElement("a");
    link.href = "/login";
    link.textContent = "Մուտք";
    el.append(p, link);
  }

  function clearTab() {
    userId = null;
    dirty = false;
    clearTimeout(timer);
    window.FT.people = [];
    window.FT.branches = [];
    for (const key of keys) sessionStorage.removeItem(key);
  }

  function leave() {
    if (isSharePage) {
      clearTab();
      showShareError("Հղումը չեղարկված է կամ ժամկետն ավարտվել է։");
      return;
    }
    document.documentElement.setAttribute("data-loading", "");
    clearTab();
    sessionStorage.removeItem("FT_PZ_STATE_V1");
    location.replace("/login");
  }

  async function loadSharedAccount() {
    clearTab();
    if (!isValidShareToken) {
      showShareError("Կիսվելու հղումը սխալ է կամ բացակայում է։");
      return false;
    }
    try {
      const res = await fetch("/api/gen/share/tree", {
        method: "GET",
        cache: "no-store",
        credentials: "omit",
        signal: AbortSignal.timeout(30000),
        headers: { Authorization: "Bearer " + shareToken },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.ok !== true) {
        showShareError(data?.error || "Հղումը չեղարկված է կամ ժամկետն ավարտվել է։");
        return false;
      }
      shareMode = data.mode === "edit" ? "edit" : "view";
      const people = data.people?.length ? data.people : [{
        id: "M-0001", name: data.ownerName || "Տոհմածառ", parentId: null,
        birthYear: null, deathYear: null, deceased: false, clan: null,
      }];
      const branches = data.branches || [];
      lastKnownUpdatedAt = typeof data.updatedAt === "number" ? data.updatedAt : null;
      const shareScopeClan = typeof data.scopeClan === "string" && data.scopeClan.trim() ? data.scopeClan.trim() : null;
      const shareScopeName = typeof data.scopeName === "string" && data.scopeName.trim() ? data.scopeName.trim() : "";
      const shareUser = {
        id: "share",
        username: "",
        fullName: data.ownerName || "Տոհմածառ",
        role: shareMode === "edit" ? "user" : "viewer",
        allowedClans: shareMode === "edit" ? (shareScopeClan ? [shareScopeClan] : ["*"]) : [],
        shareMode,
        shareLabel: data.label || "",
        scopeClan: shareScopeClan,
        scopeName: shareScopeName,
      };
      sessionStorage.setItem(keys[0], JSON.stringify(shareUser));
      sessionStorage.setItem(keys[1], JSON.stringify(people));
      sessionStorage.setItem(keys[2], JSON.stringify(branches));
      syncRootCache(people, data.rootId || null, false);
      userId = "share";
      window.FT.people = people;
      window.FT.branches = branches;
      applyRoleUiRestrictions(shareUser);
      renderShareBanner(shareMode, data.label || "", shareScopeName);
      document.getElementById("account-loading")?.remove();
      document.documentElement.removeAttribute("data-loading");
      window.dispatchEvent(new Event("ft:people"));
      return true;
    } catch {
      showShareError("Տոհմածառը չհաջողվեց բեռնել։ Փորձեք կրկին։");
      return false;
    }
  }

  async function loadAccount() {
    if (isSharePage) return loadSharedAccount();
    try {
      clearTab();
      const { user } = await api.me();
      if (!user?.id) {
        leave();
        return false;
      }
      const tree = await api.fetchTree();
      if (tree.userId !== user.id) {
        leave();
        return false;
      }
      // An empty account starts with its owner. Never import another browser user's tree.
      const people = tree.people?.length ? tree.people : [{
        id: "M-0001", name: user.fullName || user.username, parentId: null,
        birthYear: null, deathYear: null, deceased: false, clan: null,
      }];
      const branches = tree.branches || [];
      lastKnownUpdatedAt = typeof tree.updatedAt === "number" ? tree.updatedAt : null;
      sessionStorage.setItem(keys[0], JSON.stringify(user));
      sessionStorage.setItem(keys[1], JSON.stringify(people));
      sessionStorage.setItem(keys[2], JSON.stringify(branches));
      syncRootCache(people, tree.rootId || null, user?.accessType !== "collaborator" || !user?.scopeClan);
      userId = user.id;
      window.FT.people = people;
      window.FT.branches = branches;
      applyRoleUiRestrictions(user);
      document.getElementById("account-loading").remove();
      document.documentElement.removeAttribute("data-loading");
      window.dispatchEvent(new Event("ft:people"));
      window.dispatchEvent(new Event("ft:session"));
      return true;
    } catch (err) {
      if (err.status === 401) leave();
      else {
        const message = document.getElementById("account-loading");
        message.firstChild.textContent = "Տոհմածառը չհաջողվեց բեռնել։";
        const retry = document.createElement("a");
        retry.href = location.href;
        retry.textContent = "Փորձել կրկին";
        message.append(retry);
      }
      return false;
    }
  }

  async function flush() {
    if (isSharePage && shareMode !== "edit") {
      dirty = false;
      lastSaveResult = { ok: true };
      return lastSaveResult;
    }
    while (dirty && userId) {
      dirty = false;
      try {
        const peoplePayload = JSON.parse(sessionStorage.getItem(keys[1]));
        const branchesPayload = JSON.parse(sessionStorage.getItem(keys[2]));
        const head = Array.isArray(peoplePayload) ? peoplePayload.find((p) => p && p.isHead === true && p.id != null) : null;
        const rootId = head ? String(head.id) : (sessionStorage.getItem(keys[3]) || null);
        let res;
        if (isSharePage) {
          const r = await fetch("/api/gen/share/tree", {
            method: "POST",
            cache: "no-store",
            credentials: "omit",
            signal: AbortSignal.timeout(30000),
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + shareToken,
            },
            body: JSON.stringify({
              people: peoplePayload,
              branches: branchesPayload,
              rootId,
              expectedUpdatedAt: lastKnownUpdatedAt,
            }),
          });
          const data = await r.json().catch(() => ({}));
          if (!r.ok || data?.ok !== true) {
            const err = new Error(data?.error || "Save failed");
            err.status = r.status;
            throw err;
          }
          res = data;
        } else {
          res = await api.saveTree(peoplePayload, branchesPayload, userId, lastKnownUpdatedAt, rootId);
        }
        if (res && typeof res.updatedAt === "number") {
          lastKnownUpdatedAt = res.updatedAt;
        }
        showSaveBanner(null);
        lastSaveResult = { ok: true, updatedAt: lastKnownUpdatedAt };
      } catch (err) {
        if (err?.status === 401 || (isSharePage && err?.status === 403)) {
          leave();
          lastSaveResult = { ok: false, status: err.status, error: err.message };
          return lastSaveResult;
        }
        if (err?.status === 409 && err?.message === "conflict") {
          dirty = true;
          const msg = window.FTI18N?.t
            ? window.FTI18N.t("saveConflict")
            : "Տոհմածառը փոխվել է այլ պատուհանում կամ սարքում։ Ձեր փոփոխությունները չեն վերագրվել։";
          showSaveBanner("conflict", msg);
          lastSaveResult = { ok: false, conflict: true, status: 409, error: msg };
          return lastSaveResult;
        }
        if (err?.status === 409) {
          leave();
          lastSaveResult = { ok: false, status: 409, error: err.message };
          return lastSaveResult;
        }
        dirty = true;
        const msg = err?.message && err.status === 400
          ? err.message
          : (window.FTI18N?.t ? window.FTI18N.t("saveFailed") : "Փոփոխությունները չեն պահպանվել։ Ստուգեք կապը և կրկին փորձեք։");
        showSaveBanner("error", msg);
        lastSaveResult = { ok: false, status: err?.status || 0, error: msg };
        return lastSaveResult;
      }
    }
    return lastSaveResult;
  }

  function pushNow() {
    clearTimeout(timer);
    if (!saving) saving = flush().finally(() => { saving = null; });
    return saving;
  }

  function scheduleSave() {
    if (!userId) return;
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(pushNow, 300);
  }

  async function logout(event) {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const saved = await pushNow();
      if (!userId) return;
      if (!saved?.ok && !confirm("Դո՞ւրս գալ առանց փոփոխությունները պահպանելու։")) return;
      await api.logout();
      try { localStorage.setItem("gen-auth-change", String(Date.now())); } catch {}
      leave();
    } catch {
      window.alert("Չհաջողվեց դուրս գալ։ Փորձեք կրկին։");
    } finally {
      button.disabled = false;
    }
  }

  for (const id of ["btn-logout", "m-auth-btn"]) {
    document.getElementById(id)?.addEventListener("click", logout);
  }
  window.addEventListener("storage", event => {
    if (event.key === "gen-auth-change") leave();
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) location.reload();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && dirty) pushNow();
  });
  window.addEventListener("online", () => { if (dirty) pushNow(); });
  window.FTGenSync = { ready: loadAccount(), getUserId: () => userId, scheduleSave, pushNow };
})();
