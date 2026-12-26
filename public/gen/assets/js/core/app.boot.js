(function(){
  const $ = (s) => document.querySelector(s);

  const DESKTOP_I18N = {
    hy: { title: "Տոհմածառ", logout: "Դուրս գալ" },
    en: { title: "Family Tree", logout: "Sign Out" },
    ru: { title: "Родословная", logout: "Выход" },
  };

  function applyDesktopLang(lang){
    const dict = DESKTOP_I18N[lang] || DESKTOP_I18N.hy;
    document.documentElement.lang = lang;
    try{ localStorage.setItem("ft_lang_v1", lang); }catch{}
    document.querySelectorAll("[data-gen-i18n]").forEach((el) => {
      const k = el.getAttribute("data-gen-i18n");
      if(k && dict[k]) el.textContent = dict[k];
    });
    const sel = $("#lang-select");
    if(sel) sel.value = lang;
  }

  function applyDesktopTheme(mode){
    const light = mode === "light";
    document.body.classList.toggle("gen-light", light);
    try{ localStorage.setItem("ft_theme_mode_v1", light ? "light" : "dark"); }catch{}
    const btn = $("#btn-theme");
    if(btn) btn.textContent = light ? "☾" : "☀";
  }

  function wireDesktopSearch(){
    const modal = $("#searchModal");
    const inp = $("#d-search-input");
    const list = $("#d-search-results");
    if(!modal || !inp || !list) return;

    function render(q){
      const people = window.FTAppState?.getPeople?.() || [];
      const byId = new Map(people.map(p => [String(p.id), p]));
      const qq = String(q || "").trim().toLowerCase();
      const filtered = qq
        ? people.filter(p => (p.name || "").toLowerCase().includes(qq) || (p.note || "").toLowerCase().includes(qq) || (p.spouse || "").toLowerCase().includes(qq))
        : people.slice(0, 50);

      list.replaceChildren();
      if(!filtered.length){
        const empty = document.createElement("div");
        empty.style.cssText = "padding:14px;opacity:.7;text-align:center;font-size:13px";
        empty.textContent = "Ոչինչ չի գտնվել";
        list.appendChild(empty);
        return;
      }

      for(const p of filtered.slice(0, 80)){
        const par = p.parentId ? byId.get(String(p.parentId)) : null;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "search-item";
        const left = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = p.name || p.id;
        left.appendChild(strong);
        if(par){
          const sub = document.createElement("div");
          sub.style.cssText = "font-size:12px;opacity:.75";
          sub.textContent = `Ծնող՝ ${par.name || par.id}`;
          left.appendChild(sub);
        }
        const right = document.createElement("span");
        right.style.cssText = "font-size:12px;opacity:.75;white-space:nowrap";
        right.textContent = p.birthYear ? `${p.birthYear}${p.deathYear ? "–" + p.deathYear : ""}` : "";
        btn.append(left, right);
        btn.addEventListener("click", () => {
          modal.classList.add("hidden");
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
    modal.addEventListener("click", (e) => { if(e.target === modal) modal.classList.add("hidden"); });
    inp.addEventListener("input", () => render(inp.value));
  }

  function boot(){
    const container = $("#tree-container");
    const viewport = $("#tree-viewport");
    const group = $("#tree-group");
    if(!container || !viewport || !group) return;

    const pz = window.FT.attachPanZoom(container, viewport);
    let didInitialCenter = false;
    window.FTApp = window.FTApp || {};
    window.FTApp.pz = pz;

    $("#zoom-in")?.addEventListener("click", () => pz.zoomIn());
    $("#zoom-out")?.addEventListener("click", () => pz.zoomOut());
    $("#reset-view")?.addEventListener("click", () => pz.reset());

    $("#btn-fullscreen")?.addEventListener("click", () => {
      if(!document.fullscreenElement){
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    $("#btn-stats")?.addEventListener("click", () => { location.href = "/gen/mobile-stats.html"; });
    $("#btn-backup")?.addEventListener("click", () => { location.href = "/gen/backup.html"; });

    $("#btn-users")?.addEventListener("click", () => {
      window.FTSettingsUI?.boot?.();
      $("#usersModal")?.classList.remove("hidden");
    });
    $("#u-close")?.addEventListener("click", () => $("#usersModal")?.classList.add("hidden"));
    $("#usersModal")?.addEventListener("click", (e) => {
      if(e.target && e.target.id === "usersModal") $("#usersModal").classList.add("hidden");
    });

    $("#btn-theme")?.addEventListener("click", () => {
      const next = document.body.classList.contains("gen-light") ? "dark" : "light";
      applyDesktopTheme(next);
    });
    try{ applyDesktopTheme(localStorage.getItem("ft_theme_mode_v1") || "dark"); }catch{}

    $("#lang-select")?.addEventListener("change", (e) => applyDesktopLang(e.target.value));
    try{ applyDesktopLang(localStorage.getItem("ft_lang_v1") || "hy"); }catch{}

    wireDesktopSearch();

    document.addEventListener("keydown", (e) => {
      if(e.key === "Escape"){
        $("#editModal")?.classList.add("hidden");
        $("#usersModal")?.classList.add("hidden");
        $("#searchModal")?.classList.add("hidden");
      }
    });

    window.FTApp.redraw = function(){
      const people = window.FTAppState.getPeople();
      const branches = window.FTAppState.getBranches();
      window.FTAppUI.legend.rebuild(people);

      window.FT.renderTree(group, people, branches, {
        canQuickEdit: (p) => window.FTAppPerm.canEdit(window.FTAppState.getSession(), p),
        onSelect: (p) => {
          const canQuick = window.FTAppPerm.canEdit(window.FTAppState.getSession(), p);
          window.FTAppUI.panel.open(p, people, canQuick);
        },
        onQuickAdd: (p) => window.FTAppModal.person.openAddChild(p),
        onQuickDelete: (p) => window.FTAppModal.person.askDelete(p),
        onInfo: (p, anchor) => window.FTAppUI.panel.bubble(p, anchor),
      });
      setTimeout(() => pz.autoFitBottom({ onlyZoomOut: true }), 0);
      if(!didInitialCenter){
        setTimeout(() => pz.autoFitBottom({ onlyZoomOut: true }), 0);
        didInitialCenter = true;
      }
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
