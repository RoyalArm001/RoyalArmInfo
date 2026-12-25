/* assets/js/loader.js
   Stable queue loader + progress events
*/

(function () {
  "use strict";

const queue = [
  "/gen/data/people.js",
  "/gen/data/branches.js",
  "/gen/assets/js/core/autobackup.js",

  "/gen/assets/js/store.js",

  "/gen/assets/js/modules/users.js",
  "/gen/assets/js/modules/users-ui.js",
  "/gen/assets/js/modules/settings-ui.js",
  "/gen/assets/js/modules/splash.js",

  // UI helpers (desktop + mobile)
  "/gen/assets/js/modules/title.banner.js",
  "/gen/assets/js/ui/modal.behavior.js",

  "/gen/assets/js/ui/toast.ui.js",

  "/gen/assets/js/core/app.state.js",
  "/gen/assets/js/core/app.permissions.js",

  "/gen/assets/js/ui/panel.ui.js",
  "/gen/assets/js/ui/title.clock.ui.js",
  "/gen/assets/js/ui/mobile.header.js",
  "/gen/assets/js/ui/mobile.menu.js",
  "/gen/assets/js/ui/legend.ui.js",

  "/gen/assets/js/modals/person.modal.js",

  "/gen/assets/js/tree.js",
  "/gen/assets/js/interaction.js",

  // Mobile helpers (tree-only + center FAB)
  "/gen/assets/js/mobile.treeonly.js",
  "/gen/assets/js/mobile.center.js",

  "/gen/assets/js/core/app.boot.js",
  "/gen/assets/js/bg.preset.js",
  "/gen/assets/js/app.js"]



  const state = {
    total: queue.length,
    loaded: 0,
    failed: 0,
    startTs: performance.now(),
    results: [],
  };

  function emit(type, detail) {
    document.dispatchEvent(new CustomEvent(type, { detail }));
  }

  function ensureDOM(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn, { once: true });
  }

  function injectScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = false;
      s.onload = () => resolve({ src, ok: true });
      s.onerror = () => reject({ src, ok: false, error: "load_error" });
      document.head.appendChild(s);
    });
  }

  async function run() {
    // IMPORTANT: start loading only after DOM is ready.
    // Many UI modules query DOM on init and would silently no-op if loaded too early.
    ensureDOM(async () => {
      emit("loader:start", {
        total: state.total,
        queue: queue.slice(),
        startPerf: state.startTs,
        startAt: Date.now(),
      });

      for (let i = 0; i < queue.length; i++) {
      const src = queue[i];
      const t0 = performance.now();

      try {
        await injectScript(src);
        state.loaded++;
        const ms = Math.round(performance.now() - t0);
        state.results.push({ src, ok: true, ms });

        emit("loader:progress", {
          index: i + 1,
          total: state.total,
          src,
          ok: true,
          ms,
          loaded: state.loaded,
          failed: state.failed,
        });
      } catch (e) {
        state.failed++;
        const ms = Math.round(performance.now() - t0);
        state.results.push({ src, ok: false, ms, error: (e && e.error) || "load_error" });

        emit("loader:progress", {
          index: i + 1,
          total: state.total,
          src,
          ok: false,
          ms,
          loaded: state.loaded,
          failed: state.failed,
          error: (e && e.error) || "load_error",
        });
      }
      }

      const totalMs = Math.round(performance.now() - state.startTs);
      emit("loader:done", {
        total: state.total,
        loaded: state.loaded,
        failed: state.failed,
        totalMs,
        results: state.results.slice(),
      });
    });
  }

  run();
})();
