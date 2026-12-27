// assets/js/ui/legend.ui.js
// Left-side family branches legend.
// Filter the visible founders only. Counts include everyone in the branch.
(function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const LS = { showLegend: "ft_ui_showLegend", collapsed: "ft_desktop_legend_collapsed" };

  function readBool(key, def) {
    const v = localStorage.getItem(key);
    if (v === null) return def;
    return v === "1";
  }

  function applyLegendVis() {
    const el = document.getElementById("legend");
    if (!el) return;
    const list = $("#legend-list");
    const expanded = !readBool(LS.collapsed, false);
    el.style.display = readBool(LS.showLegend, true) && list.childElementCount ? "" : "none";
    list.hidden = !expanded;
    $("#legend-toggle").setAttribute("aria-expanded", String(expanded));
  }

  $("#legend-toggle").addEventListener("click", () => {
    localStorage.setItem(LS.collapsed, $("#legend-list").hidden ? "0" : "1");
    applyLegendVis();
    window.FTApp?.pz?.layout();
  });

  function rebuild(peopleArg) {
    const list = $("#legend-list");
    if (!list) return;
    const K = window.FTKinship;
    const people = Array.isArray(peopleArg) ? peopleArg : (window.FTAppState?.getPeople?.() || []);
    const branches = window.FTAppState?.getBranches?.() || [];
    const savedRoot = window.FTAppState?.getRootId?.() || null;

    list.replaceChildren();
    if (!K) {
      applyLegendVis();
      return;
    }

    const activeBranch = window.FTLayout?.getActiveBranch?.() || null;
    const stats = K.computeTreeStats(people, branches, savedRoot);
    for (const b of stats.branches) {
      if (K.normSex(stats.graph.byId.get(b.founderId)) !== "M") continue;
      const isActive = activeBranch && String(activeBranch) === String(b.founderId);
      const row = document.createElement("div");
      row.className = "legend-item" + (isActive ? " is-active" : "");
      row.setAttribute("role", "button");
      row.setAttribute("tabindex", "0");
      row.setAttribute("aria-pressed", String(Boolean(isActive)));
      row.title = `${b.name}: ${b.total} (${b.male} Տ / ${b.female} Կ)`;

      const left = document.createElement("div");
      left.className = "legend-left";
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.style.backgroundColor = b.color;
      const nm = document.createElement("span");
      nm.className = "clan-name";
      nm.textContent = b.name;
      left.append(dot, nm);

      const right = document.createElement("div");
      right.className = "legend-right";
      const cnt = document.createElement("strong");
      cnt.textContent = `${b.alive}/${b.total}`;
      const mf = document.createElement("span");
      mf.className = "legend-sub-mf";
      mf.textContent = `${b.male}Տ·${b.female}Կ`;
      right.append(cnt, mf);

      row.append(left, right);
      if (b.founderId && stats.graph.byId.has(b.founderId)) {
        const activate = () => {
          if (window.FTLayout?.getActiveBranch?.() !== b.founderId) {
            window.FTLayout?.expandBranchPath?.(b.founderId);
          }
          const next = window.FTLayout?.highlightBranch?.(b.founderId);
          if (next) {
            const target = stats.graph.byId.get(b.founderId);
            if (window.FTLayout?.getMode?.() === "scheme") {
              window.FTApp?.pz?.layout?.("fit");
            }
            window.FTAppUI?.panel?.open?.(target, people);
          } else {
            window.FTApp?.pz?.layout?.("fit");
          }
        };
        row.addEventListener("click", activate);
        row.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); }
        });
      }
      list.appendChild(row);
    }

    applyLegendVis();
  }

  window.FTAppUI = window.FTAppUI || {};
  window.FTAppUI.legend = { rebuild };
  window.FTUI = window.FTUI || {};
  window.FTUI.setShowLegend = (on) => {
    localStorage.setItem(LS.showLegend, on ? "1" : "0");
    if (on) localStorage.removeItem(LS.collapsed);
    applyLegendVis();
    window.FTApp?.pz?.layout();
  };
  window.FTUI.getShowLegend = () => readBool(LS.showLegend, true);
})();
