/* assets/js/core/stats.js
   Shared tree statistics engine.
   - Powers the upgraded Desktop Statistics Dashboard (#desktop-stats)
   - Preserves full backward compatibility with Mobile (#stTotal, #stAlive, #stMale, #stFemale, #stDeadNote, #stClans)
*/
(function () {
  "use strict";

  const LS_PEOPLE = "ft_people_v1";
  const LS_BRANCHES = "ft_branches_v1";

  function jparse(s, fallback) { try { return JSON.parse(s); } catch { return fallback; } }
  function t(key, ...args) {
    return window.FTI18N?.t ? window.FTI18N.t(key, ...args) : key;
  }

  function getPeople() {
    const raw = sessionStorage.getItem(LS_PEOPLE);
    const arr = jparse(raw || "[]", []);
    if (Array.isArray(arr) && arr.length) return arr.filter(Boolean);
    const fromState = window.FTAppState?.getPeople?.();
    if (Array.isArray(fromState) && fromState.length) return fromState.filter(Boolean);
    const fromFT = window.FT?.people;
    return Array.isArray(fromFT) ? fromFT.filter(Boolean) : [];
  }

  function getBranches() {
    const raw = sessionStorage.getItem(LS_BRANCHES);
    const arr = jparse(raw || "[]", []);
    if (Array.isArray(arr) && arr.length) return arr.filter(Boolean);
    const fromState = window.FTAppState?.getBranches?.();
    if (Array.isArray(fromState) && fromState.length) return fromState.filter(Boolean);
    return Array.isArray(window.FT?.branches) ? window.FT.branches : [];
  }

  function setText(id, v) {
    const el = document.getElementById(id);
    if (el) el.textContent = String(v);
  }

  function jumpToPerson(person, allPeople) {
    const dlg = document.getElementById("desktop-stats");
    if (dlg && dlg.open) dlg.close();
    if (!person) return;
    window.FTApp?.focusPerson?.(person.id);
    window.FTAppUI?.panel?.open?.(person, allPeople);
  }

  function runDesktop() {
    const K = window.FTKinship;
    const people = getPeople();
    const branches = getBranches();
    const savedRoot = window.FTAppState?.getRootId?.() || null;

    const stats = K.computeTreeStats(people, branches, savedRoot);

    setText("stTotal", stats.total);
    setText("stAlive", stats.alive);
    setText("stDead", stats.deceased);
    setText("stMale", stats.male);
    setText("stFemale", stats.female);
    setText("stGenerations", stats.generationsCount);
    setText("stBranchCount", stats.branchCount);
    setText("stMarriages", stats.unionsCount);
    setText("stAvgAge", stats.averageAge !== null ? `${stats.averageAge} ${t("yearsShort")}` : "—");
    setText("stAvgLifespan", stats.averageLifespan !== null ? `${stats.averageLifespan} ${t("yearsShort")}` : "—");

    const deadNote = document.getElementById("stDeadNote");
    if (deadNote) deadNote.textContent = stats.deceased ? `(${stats.deceased} ${t("statsDeceased").toLowerCase()})` : "";

    const sub = document.getElementById("stSub");
    if (sub) {
      const now = new Date();
      const locale = window.FTI18N?.getLang?.() === "en" ? "en-GB" : window.FTI18N?.getLang?.() === "ru" ? "ru-RU" : "hy-AM";
      sub.textContent = `${now.toLocaleDateString(locale)} · ${now.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}`;
    }

    // Highlight cards (clickable to navigate to person/branch!)
    const mountPersonHighlight = (id, info, metaText) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.replaceChildren();
      if (!info) {
        el.textContent = "—";
        return;
      }
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "st-jump-btn";
      const nm = document.createElement("strong");
      nm.textContent = K.getFullName(info);
      const subSpan = document.createElement("span");
      subSpan.textContent = metaText;
      btn.append(nm, subSpan);
      btn.addEventListener("click", () => jumpToPerson(info, people));
      el.appendChild(btn);
    };

    if (stats.largestBranch) {
      const lb = stats.largestBranch;
      const founder = lb.founderId ? stats.graph.byId.get(lb.founderId) : null;
      mountPersonHighlight(
        "stLargestBranch",
        founder || { id: "", name: lb.name },
        `${lb.name} · ${t("statsPeopleCount", lb.total)} (${lb.male} Տ / ${lb.female} Կ)`,
      );
      if (!founder) {
        const el = document.getElementById("stLargestBranch");
        if (el) el.textContent = `${lb.name} · ${t("statsPeopleCount", lb.total)}`;
      }
    } else {
      setText("stLargestBranch", "—");
    }

    mountPersonHighlight(
      "stOldestLiving",
      stats.oldestLiving?.person || null,
      stats.oldestLiving ? `${stats.oldestLiving.birthYear} · ${stats.oldestLiving.age} ${t("yearsShort")}` : "",
    );
    mountPersonHighlight(
      "stYoungest",
      stats.youngestPerson?.person || null,
      stats.youngestPerson
        ? `${stats.youngestPerson.birthYear}${stats.youngestPerson.age !== null ? ` · ${stats.youngestPerson.age} ${t("yearsShort")}` : ""}`
        : "",
    );

    // Generation distribution bars
    const genMount = document.getElementById("stGenBars");
    if (genMount) {
      genMount.replaceChildren();
      const maxCount = Math.max(1, ...stats.generationBreakdown.map((g) => g.count));
      if (!stats.generationBreakdown.length) {
        const empty = document.createElement("div");
        empty.className = "st-empty";
        empty.textContent = t("noData");
        genMount.appendChild(empty);
      } else {
        for (const item of stats.generationBreakdown) {
          const row = document.createElement("div");
          row.className = "st-bar-row";
          const lbl = document.createElement("span");
          lbl.className = "st-bar-lbl";
          lbl.textContent = t("generationFmt", item.generation);
          const track = document.createElement("div");
          track.className = "st-bar-track";
          const fill = document.createElement("div");
          fill.className = "st-bar-fill";
          fill.style.width = `${Math.max(4, Math.round((item.count / maxCount) * 100))}%`;
          track.appendChild(fill);
          const cnt = document.createElement("strong");
          cnt.className = "st-bar-cnt";
          cnt.textContent = String(item.count);
          row.append(lbl, track, cnt);
          genMount.appendChild(row);
        }
      }
    }

    // Per-branch cards (counting BOTH men AND women!)
    const mount = document.getElementById("stClans");
    if (mount) {
      mount.replaceChildren();
      if (!stats.branches.length) {
        const empty = document.createElement("div");
        empty.className = "st-empty";
        empty.textContent = t("noData");
        mount.appendChild(empty);
      } else {
        const totalAll = Math.max(1, stats.total);
        for (const b of stats.branches) {
          const card = document.createElement("button");
          card.type = "button";
          card.className = "st-clan-card";
          const pct = Math.round((b.total / totalAll) * 100);

          const head = document.createElement("div");
          head.className = "st-clan-head";
          const left = document.createElement("div");
          left.className = "st-clan-title";
          const dot = document.createElement("span");
          dot.className = "st-dot";
          dot.style.background = b.color;
          const nm = document.createElement("span");
          nm.textContent = b.name;
          left.append(dot, nm);
          const totalEl = document.createElement("strong");
          totalEl.textContent = t("statsPeopleCount", b.total);
          head.append(left, totalEl);

          const meta = document.createElement("div");
          meta.className = "st-clan-meta";
          meta.textContent = `${t("statsMales")}: ${b.male} · ${t("statsFemales")}: ${b.female} · ${t("statsAlive")}: ${b.alive}${b.deceased ? ` · ${t("statsDeceased")}: ${b.deceased}` : ""} · ${t("statsGenerations")}: ${b.generations}`;

          const track = document.createElement("div");
          track.className = "st-bar-track";
          const fill = document.createElement("div");
          fill.className = "st-bar-fill";
          fill.style.width = `${Math.max(4, pct)}%`;
          fill.style.background = b.color;
          track.appendChild(fill);

          card.append(head, meta, track);
          if (b.founderId && stats.graph.byId.has(b.founderId)) {
            card.addEventListener("click", () => jumpToPerson(stats.graph.byId.get(b.founderId), people));
          }
          mount.appendChild(card);
        }
      }
    }
  }

  function runMobile() {
    const K = window.FTKinship;
    const stats = K.computeTreeStats(
      getPeople(), getBranches(), window.FTAppState?.getRootId?.() || localStorage.getItem("ft_root_id_v1")
    );
    setText("stTotal", stats.total);
    setText("stAlive", stats.alive);
    setText("stMale", stats.male);
    setText("stFemale", stats.female);
    setText("stDeadNote", `(${stats.deceased} ${t("deadShort")})`);
    setText("stSub", `${stats.generationsCount} ${t("genLabelShort")} · ${stats.branchCount} ${t("branchSuffix")}`);

    const mount = document.getElementById("stClans");
    mount.replaceChildren();
    if (!stats.branches.length) {
      const empty = document.createElement("div");
      empty.className = "st-empty";
      empty.textContent = t("noData");
      mount.appendChild(empty);
    }
    for (const branch of stats.branches) {
      const ls = K.computeLineageStats(getPeople(), getBranches(), window.FTAppState?.getRootId?.() || localStorage.getItem("ft_root_id_v1"), branch.key);
      const row = document.createElement("div");
      row.className = "st-clan";
      row.style.borderLeft = "4px solid " + branch.color;
      const name = document.createElement("div");
      name.className = "st-clan-name";
      name.textContent = branch.name;
      const meta = document.createElement("div");
      meta.className = "st-clan-meta";
      meta.textContent = `${branch.total} ${t("statsTotal").toLowerCase()} · ${branch.alive} ${t("aliveShort")} · ${branch.deceased} ${t("deadShort")} · ${branch.male} ${t("maleShort")} / ${branch.female} ${t("femaleShort")} · ${branch.generations} ${t("genLabelShort")}`;
      row.append(name, meta);
      if (ls?.surnames?.length) {
        const sur = document.createElement("div");
        sur.className = "st-clan-meta";
        sur.style.marginTop = "2px";
        sur.textContent = `${t("lineageTopSurnames")}: ` + ls.surnames.slice(0, 3).map((s) => `${s.surname} (${s.count})`).join(", ");
        row.appendChild(sur);
      }
      mount.appendChild(row);
    }
  }

  function run() {
    if (document.getElementById("desktop-stats") && window.FTKinship) {
      runDesktop();
    } else if (document.getElementById('stClans') && window.FTKinship) {
      runMobile();
    }
  }

  window.FTStats = { render: run };
  if (document.getElementById("desktop-stats")) return;
  window.FTGenSync?.ready?.then((ready) => {
    if (!ready) return;
    document.addEventListener("visibilitychange", () => { if (!document.hidden) run(); });
    run();
  });
})();
