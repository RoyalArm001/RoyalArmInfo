// assets/js/ui/legend.ui.js
// Left-side family branches legend.
// FIXED: Counts BOTH men AND women (previously skipped females via `if (isFemale(p)) continue;`).
// Synchronized 1:1 with FTKinship.computeTreeStats().
(function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const LS = { showLegend: "ft_ui_showLegend" };

  function readBool(key, def) {
    const v = localStorage.getItem(key);
    if (v === null) return def;
    return v === "1";
  }

  function applyLegendVis() {
    const el = document.getElementById("legend");
    if (!el) return;
    el.style.display = readBool(LS.showLegend, true) ? "" : "none";
  }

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

    const stats = K.computeTreeStats(people, branches, savedRoot);
    for (const b of stats.branches) {
      const row = document.createElement("div");
      row.className = "legend-item";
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
        row.addEventListener("click", () => {
          const target = stats.graph.byId.get(b.founderId);
          window.FTApp?.focusPerson?.(b.founderId);
          window.FTAppUI?.panel?.open?.(target, people);
        });
      }
      list.appendChild(row);
    }

    applyLegendVis();
    const box = document.getElementById("legend");
    if (box && !stats.branches.length) box.style.display = "none";
  }

  window.FTAppUI = window.FTAppUI || {};
  window.FTAppUI.legend = { rebuild };
  window.FTUI = window.FTUI || {};
  window.FTUI.setShowLegend = (on) => {
    localStorage.setItem(LS.showLegend, on ? "1" : "0");
    applyLegendVis();
  };
  window.FTUI.getShowLegend = () => readBool(LS.showLegend, true);
})();
