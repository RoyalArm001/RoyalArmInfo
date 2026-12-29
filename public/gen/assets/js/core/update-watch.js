/* assets/js/core/update-watch.js
   Live pre-update & new-version watcher across Desktop & Mobile GEN views.
   - Polls /api/gen/version and listens for Service Worker updates.
   - Notifies active users BEFORE reloading ("Առկա է թարմացում, խնդրում ենք սպասել…").
   - Flushes unsaved edits via FTGenSync.pushNow() and pauses auto-reload while an edit modal is open.
*/
(function () {
  "use strict";

  const POLL_MS = 15_000;
  const COUNTDOWN_SEC = 4;
  const FALLBACK_TEXT = {
    updatePreparingBanner: "⏳ Համակարգում կատարվում է թարմացում, խնդրում ենք սպասել…",
    updateReadyBanner: (sec) => `✨ Առկա է նոր թարմացում, խնդրում ենք սպասել (${sec} վ)…`,
    updateModalOpenHint: "✨ Առկա է թարմացում․ ավարտեք կամ փակեք պատուհանը՝ թարմացնելու համար",
    updateRefreshNow: "Թարմացնել հիմա",
  };
  const tr = (k, ...a) => {
    if (window.FTI18N?.t) {
      const val = window.FTI18N.t(k, ...a);
      if (val && val !== k) return val;
    }
    const fb = FALLBACK_TEXT[k];
    return typeof fb === "function" ? fb(...a) : (fb || k);
  };

  let initialBuildId = null;
  let sawPreparingNotice = false;
  let readyPhase = false;
  let countdown = COUNTDOWN_SEC;
  let countdownTimer = null;
  let pollTimer = null;
  let waitingWorker = null;
  let bannerEl = null;

  function hasOpenEditorModal() {
    const deskSelectors = ["#editModal", "#linksModal", "#shareModal", "#usersModal"];
    for (const s of deskSelectors) {
      const el = document.querySelector(s);
      if (el && !el.classList.contains("hidden")) return true;
    }
    const mobSelectors = ["#mAddModal", "#mConfirmModal", "#mCollabModal", "#mShareModal"];
    for (const s of mobSelectors) {
      const el = document.querySelector(s);
      if (el && el.classList.contains("is-open")) return true;
    }
    return false;
  }

  function ensureBanner() {
    if (bannerEl && document.body?.contains(bannerEl)) return bannerEl;
    const el = document.createElement("div");
    el.id = "ft-update-banner";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.hidden = true;

    const icon = document.createElement("span");
    icon.className = "ft-upd-dot";
    icon.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.className = "ft-upd-text";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ft-upd-btn";
    btn.hidden = true;
    btn.addEventListener("click", applyUpdateReload);

    el.append(icon, text, btn);
    document.body?.appendChild(el);
    bannerEl = el;
    return el;
  }

  function hideBanner() {
    if (!bannerEl) return;
    bannerEl.hidden = true;
    bannerEl.dataset.phase = "";
  }

  function showPreparingBanner(customMsg) {
    const el = ensureBanner();
    el.dataset.phase = "preparing";
    el.hidden = false;
    el.querySelector(".ft-upd-text").textContent = customMsg || tr("updatePreparingBanner");
    el.querySelector(".ft-upd-btn").hidden = true;
    // Gently flush any pending local changes before maintenance/restart
    try { window.FTGenSync?.pushNow?.(); } catch {}
  }

  async function applyUpdateReload() {
    clearInterval(countdownTimer);
    countdownTimer = null;
    try { await window.FTGenSync?.pushNow?.(); } catch {}
    try { waitingWorker?.postMessage?.({ type: "SKIP_WAITING" }); } catch {}
    location.reload();
  }

  function renderReadyBanner() {
    const el = ensureBanner();
    el.dataset.phase = "ready";
    el.hidden = false;
    const textEl = el.querySelector(".ft-upd-text");
    const btnEl = el.querySelector(".ft-upd-btn");
    btnEl.textContent = tr("updateRefreshNow");
    btnEl.hidden = false;

    if (hasOpenEditorModal()) {
      textEl.textContent = tr("updateModalOpenHint");
      return;
    }
    textEl.textContent = tr("updateReadyBanner", Math.max(1, countdown));
  }

  function triggerUpdateReady(worker) {
    if (worker) waitingWorker = worker;
    if (readyPhase) return;
    readyPhase = true;
    sawPreparingNotice = false;
    countdown = COUNTDOWN_SEC;
    try { window.FTGenSync?.pushNow?.(); } catch {}
    renderReadyBanner();

    countdownTimer = setInterval(() => {
      if (hasOpenEditorModal()) {
        countdown = COUNTDOWN_SEC;
        renderReadyBanner();
        return;
      }
      countdown -= 1;
      if (countdown <= 0) {
        applyUpdateReload();
        return;
      }
      renderReadyBanner();
    }, 1000);
  }

  async function checkNow() {
    if (!document.body || readyPhase) return null;
    try {
      const res = await fetch("/api/gen/version", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      if (!data || data.ok !== true) return null;

      if (!initialBuildId && typeof data.buildId === "string" && data.buildId) {
        initialBuildId = data.buildId;
      } else if (initialBuildId && typeof data.buildId === "string" && data.buildId && data.buildId !== initialBuildId) {
        triggerUpdateReady(null);
        return data;
      }

      if (data.notice?.active) {
        sawPreparingNotice = true;
        showPreparingBanner(data.notice.message);
      } else if (sawPreparingNotice) {
        // Notice cleared after deployment/update -> prompt reload
        triggerUpdateReady(null);
      } else {
        hideBanner();
      }
      return data;
    } catch {
      return null;
    }
  }

  async function sendNotice(payload) {
    const res = await fetch("/api/gen/version", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.ok !== true) {
      throw new Error(data?.error || "Չհաջողվեց թարմացնել ծանուցումը։");
    }
    if (data.notice?.active) {
      sawPreparingNotice = true;
      showPreparingBanner(data.notice.message);
    } else {
      sawPreparingNotice = false;
      hideBanner();
    }
    return data;
  }

  function start() {
    if (pollTimer) clearInterval(pollTimer);
    setTimeout(checkNow, 1800);
    pollTimer = setInterval(checkNow, POLL_MS);
  }

  window.addEventListener("ft:sw-update", (e) => {
    const worker = e?.detail?.worker || e?.detail?.registration?.waiting || null;
    triggerUpdateReady(worker);
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkNow();
  });
  window.addEventListener("online", () => checkNow());

  window.FTUpdateWatch = {
    checkNow,
    announce: (message, minutes = 5) => sendNotice({ action: "announce", message, minutes }),
    clear: () => sendNotice({ action: "clear" }),
    getState: () => ({ initialBuildId, readyPhase, sawPreparingNotice, countdown }),
  };

  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start, { once: true });
})();
