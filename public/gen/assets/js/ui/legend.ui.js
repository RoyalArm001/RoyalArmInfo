// assets/js/ui/legend.ui.js
(function () {
  function ftGetYear(v){
    const n = parseInt(String(v ?? "").trim(), 10);
    return Number.isFinite(n) ? n : null;
  }
  function ftIsDeceased(p){
    if (!p) return false;
    // Backward compatible: if stored boolean exists, respect it
    if (typeof p.deceased === "boolean") return p.deceased;
    const dy = ftGetYear(p.deathYear ?? p.diedYear ?? p.death ?? p.death_year);
    if (!dy) return false;
    const cy = new Date().getFullYear();
    return dy > 0 && dy <= cy;
  }
  function ftIsAlive(p){ return !ftIsDeceased(p); }

  const $ = (s) => document.querySelector(s);

  const LS = { showLegend: "ft_ui_showLegend" };

  function readBool(key, def){
    const v = localStorage.getItem(key);
    if(v === null) return def;
    return v === "1";
  }
  function applyLegendVis(){
    const el = document.getElementById("legend");
    if(!el) return;
    const show = readBool(LS.showLegend, true);
    el.style.display = show ? "" : "none";
  }


  function rebuild(people) {
    const list = $("#legend-list");
    if (!list) return;

    const branches =
      (window.FTAppState && window.FTAppState.getBranches && window.FTAppState.getBranches()) ||
      (window.FT && Array.isArray(window.FT.branches) ? window.FT.branches : []);

    const branchByClan = new Map((branches || []).map((b) => [b.clan, b]));

    // root = Martiros (parentId === null)
    const mart = (people || []).find((p) => p.parentId === null);
    const heads = mart ? (people || []).filter((p) => p.parentId === mart.id) : [];

    // եթե mart չկա՝ fallback: հավաքիր բոլոր clan-երը, որ ցուցակը չդատարկվի
    const counts = new Map();

    function ensureClan(clan, nameGuess) {
      if (!clan) return;
      if (counts.has(clan)) return;
      const bi = branchByClan.get(clan);
      counts.set(clan, {
        clan,
        // Prefer current head name (nameGuess) so rename reflects immediately.
        name: nameGuess || bi?.name || clan,
        color: bi?.color || "#999999",
        all: 0,
        living: 0,
      });
    }

    if (heads.length) {
      for (const h of heads) ensureClan(h.clan, h.name);
    } else {
      // fallback: վերցրու բոլոր clan-երը
      for (const p of people || []) ensureClan(p.clan, p.name);
    }

    // v9.2: For clan counters, treat females like "non-lineage" members
    // (same idea as deceased: visible in tree, but not counted in branch totals).
    const isFemale = (p) => {
      const v = p && (p.sex ?? p.gender ?? p.g);
      const s = String(v ?? "").trim().toLowerCase();
      return s === "f" || s === "female" || s === "woman" || s === "կին" || s === "աղջիկ";
    };

    for (const p of people || []) {
      if (!p.clan || !counts.has(p.clan)) continue;
      // Exclude females from totals (but keep them visible in the tree)
      if (isFemale(p)) continue;
      const c = counts.get(p.clan);
      c.all++;
      if (ftIsAlive(p)) c.living++;
    }

    const arr = [...counts.values()].sort(
      (a, b) => (b.all - a.all) || (a.name || "").localeCompare(b.name || "")
    );

    list.innerHTML = "";
    for (const c of arr) {
      const div = document.createElement("div");
      div.className = "legend-item";
      div.innerHTML = `
        <div class="legend-left">
          <span class="dot"></span>
          <span class="clan-name"></span>
        </div>
        <div class="counts">${c.living}/${c.all}</div>
      `;
      div.querySelector(".dot").style.backgroundColor = c.color;
      div.querySelector(".clan-name").textContent = c.name;
      list.appendChild(div);
    }
  
    // persist visibility after rebuild
    applyLegendVis();
}

  window.FTAppUI = window.FTAppUI || {};
  window.FTAppUI.legend = { rebuild };
  // expose for Settings
  window.FTUI = window.FTUI || {};
  window.FTUI.setShowLegend = (on)=>{ localStorage.setItem(LS.showLegend, on ? "1":"0"); applyLegendVis(); };
  window.FTUI.getShowLegend = ()=>{ return readBool(LS.showLegend, true); };

})();
