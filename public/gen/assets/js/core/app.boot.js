(function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const t = (k, ...a) => (window.FTI18N?.t ? window.FTI18N.t(k, ...a) : k);

  function applyDesktopLang(lang) {
    const safeLang = (lang === "en" || lang === "ru") ? lang : "hy";
    document.documentElement.lang = safeLang;
    try { localStorage.setItem("ft_lang_v1", safeLang); } catch {}
    document.querySelectorAll("[data-gen-i18n]").forEach((el) => {
      const k = el.getAttribute("data-gen-i18n");
      if (k && window.FTI18N) el.textContent = window.FTI18N.t(k);
    });
    const sel = $("#lang-select");
    if (sel) sel.value = safeLang;
    const layoutBar = $("#tree-layout-bar");
    if (layoutBar) layoutBar.setAttribute("aria-label", t("layoutAria"));
    const isLight = document.body.classList.contains("gen-light");
    const themeLbl = $("#theme-label");
    if (themeLbl) themeLbl.textContent = isLight ? t("darkTheme") : t("lightTheme");
    const srch = $("#d-search-input");
    if (srch) srch.placeholder = t("searchPlaceholder");
    const sb = $("#share-banner");
    if (sb && document.body.dataset.shareMode) {
      const m = document.body.dataset.shareMode;
      const sess = window.FTAppState?.getSession?.();
      const lbl = sess?.shareLabel || "";
      const scopeName = sess?.scopeName || "";
      const prefix = t(m === "edit" ? "shareBannerEdit" : "shareBannerView");
      const parts = [prefix];
      if (scopeName) parts.push(scopeName);
      if (lbl && lbl !== scopeName) parts.push(lbl);
      const span = sb.querySelector("span:last-child");
      if (span) span.textContent = parts.join(" · ");
    }
    // Refresh Settings tab labels & lineage panel on language switch
    window.FTSettingsUI?.refresh?.();
    // Re-render live views so dynamic labels update immediately
    window.FTApp?.redraw?.();
    if ($("#panel") && !$("#panel").classList.contains("hidden") && window.FTAppSelectedPerson) {
      window.FTAppUI?.panel?.open?.(window.FTAppSelectedPerson, window.FTAppState?.getPeople?.());
    }
    if ($("#desktop-stats")?.open) window.FTStats?.render?.();
  }

  function applyDesktopTheme(light, choice) {
    document.body.classList.toggle("gen-light", light);
    const select = $("#gen-theme");
    if (select) select.value = choice;
    const themeLbl = $("#theme-label");
    if (themeLbl) themeLbl.textContent = light ? t("darkTheme") : t("lightTheme");
  }

  function wireDesktopSearch() {
    const modal = $("#searchModal");
    const inp = $("#d-search-input");
    const list = $("#d-search-results");
    if (!modal || !inp || !list) return;

    function render(q) {
      const K = window.FTKinship;
      const people = window.FTAppState?.getPeople?.() || [];
      const branches = window.FTAppState?.getBranches?.() || [];
      const savedRoot = window.FTAppState?.getRootId?.() || null;
      const stats = K.computeTreeStats(people, branches, savedRoot);
      const qq = String(q || "").trim().toLowerCase();

      const filtered = qq
        ? people.filter((p) => {
            const hay = [
              p.name, p.firstName, p.lastName, p.patronymic,
              p.spouse, p.birthPlace, p.residence, p.occupation,
              p.biography, p.note, p.birthYear, p.deathYear,
            ].map((x) => String(x || "").toLowerCase()).join(" ");
            return hay.includes(qq);
          })
        : people.slice(0, 60);

      list.replaceChildren();
      if (!filtered.length) {
        const empty = document.createElement("div");
        empty.style.cssText = "padding:14px;opacity:.7;text-align:center;font-size:13px";
        empty.textContent = t("searchEmpty");
        list.appendChild(empty);
        return;
      }

      for (const p of filtered.slice(0, 100)) {
        const pid = String(p.id);
        const parents = stats.graph.parentsOf.get(pid) || {};
        const parId = parents.fatherId || parents.legacyParentId || parents.motherId;
        const par = parId ? stats.graph.byId.get(parId) : null;
        const genNum = stats.generations.get(pid);
        const br = stats.branchOfPerson.get(pid);

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "search-item";

        const left = document.createElement("div");
        left.style.cssText = "display:flex;align-items:center;gap:9px;min-width:0";
        const dot = document.createElement("span");
        dot.style.cssText = `width:9px;height:9px;border-radius:50%;flex:none;background:${br?.color || "#55C9A5"}`;
        const textWrap = document.createElement("div");
        textWrap.style.minWidth = "0";
        const strong = document.createElement("strong");
        strong.textContent = K.getFullName(p);
        textWrap.appendChild(strong);

        const metaBits = [];
        if (genNum) metaBits.push(t("generationFmt", genNum));
        if (par) metaBits.push(`${parents.fatherId ? t("father") : parents.motherId ? t("mother") : t("parentUnspecified")}՝ ${K.getFullName(par)}`);
        if (p.birthPlace) metaBits.push(p.birthPlace);
        if (metaBits.length) {
          const sub = document.createElement("div");
          sub.style.cssText = "font-size:11.5px;opacity:.75";
          sub.textContent = metaBits.join(" · ");
          textWrap.appendChild(sub);
        }
        left.append(dot, textWrap);

        const right = document.createElement("span");
        right.style.cssText = "font-size:12px;opacity:.78;white-space:nowrap";
        right.textContent = p.birthYear ? `${p.birthYear}${p.deathYear ? "–" + p.deathYear : ""}` : "";
        btn.append(left, right);
        btn.addEventListener("click", () => {
          modal.classList.add("hidden");
          window.FTLayout?.expandBranchPath?.(p.id);
          window.FTApp?.redraw?.();
          window.FTApp?.focusPerson?.(p.id);
          window.FTAppUI?.panel?.open?.(p, people);
        });
        list.appendChild(btn);
      }
    }

    $("#btn-search")?.addEventListener("click", () => {
      modal.classList.remove("hidden");
      inp.value = "";
      render("");
      setTimeout(() => inp.focus(), 30);
    });
    $("#d-search-close")?.addEventListener("click", () => modal.classList.add("hidden"));
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.add("hidden"); });
    inp.addEventListener("input", () => render(inp.value));
  }

  function wireProfile() {
    const tools = $("#profile-tools");
    const toggle = $("#profile-toggle");
    const user = window.FTAppState.getSession();
    const name = user?.fullName || user?.username || "Պրոֆիլ";
    $("#profile-name").textContent = name;
    $("#profile-user").textContent = user?.username ? "@" + user.username : "";
    $("#profile-avatar").textContent = Array.from(name.trim())[0]?.toUpperCase() || "•";

    function close() {
      try { tools.hidePopover(); } catch {}
      toggle.focus({ preventScroll: true });
    }
    tools.addEventListener("click", (e) => {
      if (e.target.closest("button")) close();
    }, true);
    $("#lang-select")?.addEventListener("change", close);
    document.addEventListener("focusin", (e) => {
      try {
        if (tools.matches(":popover-open") && e.target !== toggle && !tools.contains(e.target)) {
          tools.hidePopover();
        }
      } catch {}
    });
  }

  function boot() {
    const container = $("#tree-container");
    const viewport = $("#tree-viewport");
    const group = $("#tree-group");
    if (!container || !viewport || !group) return;

    const pz = window.FT.attachPanZoom(container, viewport);
    window.FTApp = window.FTApp || {};
    window.FTApp.pz = pz;
    window.FTApp.focusPerson = function (id) {
      const pt = window.FT_NODE_POS?.get(String(id));
      if (!pt) return;
      pz.focus(pt);
    };

    wireProfile();

    $("#zoom-in")?.addEventListener("click", () => pz.zoomIn());
    $("#zoom-out")?.addEventListener("click", () => pz.zoomOut());
    $("#reset-view")?.addEventListener("click", () => {
      window.FTLayout?.clearHighlight?.();
      pz.reset();
    });

    $("#tree-layout-bar")?.querySelectorAll("[data-layout]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-layout");
        window.FTLayout?.setMode?.(mode);
      });
    });
    $("#btn-expand-toggle")?.addEventListener("click", () => {
      window.FTLayout?.toggleExpandAll?.();
    });

    $("#btn-fullscreen")?.addEventListener("click", () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });

    $("#btn-stats")?.addEventListener("click", () => {
      window.FTStats?.render?.();
      $("#desktop-stats")?.showModal?.();
    });
    $("#btn-backup")?.addEventListener("click", () => { location.href = "/gen/backup.html"; });
    $("#btn-full-tree")?.addEventListener("click", () => {
      const K = window.FTKinship;
      const people = window.FTAppState?.getPeople?.() || [];
      if (!K || !people.length) return;
      const graph = K.buildGraph(people);
      // Find top-most ancestor founder and center whole tree cleanly
      let root = K.pickPatriarch(graph, window.FTAppState?.getRootId?.() || null);
      const seen = new Set();
      while (root && !seen.has(String(root.id))) {
        seen.add(String(root.id));
        const pInfo = graph.parentsOf.get(String(root.id));
        const up = pInfo?.fatherId || pInfo?.legacyParentId || pInfo?.motherId;
        if (!up || !graph.byId.has(up)) break;
        root = graph.byId.get(up);
      }
      if (root) {
        if (typeof pz.autoFitBottom === "function") pz.autoFitBottom({ onlyZoomOut: false });
        else pz.reset();
      }
    });

    $("#btn-users")?.addEventListener("click", () => {
      window.FTSettingsUI?.boot?.();
      $("#usersModal")?.classList.remove("hidden");
    });
    $("#btn-collab-users")?.addEventListener("click", () => {
      window.FTSettingsUI?.openTab?.("collaborators");
    });
    $("#u-close")?.addEventListener("click", () => $("#usersModal")?.classList.add("hidden"));
    $("#usersModal")?.addEventListener("click", (e) => {
      if (e.target && e.target.id === "usersModal") $("#usersModal").classList.add("hidden");
    });

    window.FTTheme = window.FTDaylight.watch("ft_theme_choice_v2", applyDesktopTheme);
    $("#btn-theme")?.addEventListener("click", () => {
      window.FTTheme.set(document.body.classList.contains("gen-light") ? "dark" : "light");
    });

    $("#lang-select")?.addEventListener("change", (e) => applyDesktopLang(e.target.value));
    try { applyDesktopLang(localStorage.getItem("ft_lang_v1") || "hy"); } catch {}

    wireDesktopSearch();

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        $("#editModal")?.classList.add("hidden");
        $("#linksModal")?.classList.add("hidden");
        $("#usersModal")?.classList.add("hidden");
        $("#searchModal")?.classList.add("hidden");
      }
    });

    window.FTApp.redraw = function () {
      const people = window.FTAppState.getPeople();
      const branches = window.FTAppState.getBranches();
      window.FTAppUI.legend.rebuild(people);
      window.FT.renderTree(group, people, branches, {
        canQuickEdit: (p) => window.FTAppPerm.canEdit(window.FTAppState.getSession(), p),
        onSelect: (p) => window.FTAppUI.panel.open(p, people),
        onQuickAdd: (p) => window.FTAppModal.person.openAddChild(p),
        onQuickDelete: (p) => window.FTAppModal.person.askDelete(p),
        onInfo: (p) => window.FTAppUI.panel.open(p, people),
      });
      pz.layout();
    };

    window.FTApp.redraw();
    window.FTSettingsUI?.boot?.();
    window.addEventListener("ft:session", () => window.FTApp.redraw());
    window.addEventListener("ft:people", () => window.FTApp.redraw());
    window.addEventListener("ft:branches", () => window.FTApp.redraw());
  }

  window.FTApp = window.FTApp || {};
  window.FTApp.boot = boot;
})();
