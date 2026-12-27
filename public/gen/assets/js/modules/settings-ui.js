(function(){
  "use strict";
  const BRANCHES_KEY = "ft_branches_v1";
  const PEOPLE_KEY = "ft_people_v1";
  const SESSION_KEY = "ft_session_v1";

  const jparse = (r, f) => { try { return JSON.parse(r); } catch { return f; } };
  const sstore = (k, v) => sessionStorage.setItem(k, JSON.stringify(v));

  const toast = (m) => {
    const t = document.getElementById("toast");
    if(!t) return;
    t.textContent = String(m ?? "");
    t.classList.remove("hidden");
    t.style.display = "block";
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { t.classList.add("hidden"); t.style.display = "none"; }, 1800);
  };

  const getSession = () => jparse(sessionStorage.getItem(SESSION_KEY), null);
  const getPeople = () => {
    const saved = jparse(sessionStorage.getItem(PEOPLE_KEY), null);
    return Array.isArray(saved) ? saved : (window.FT?.people || []);
  };
  const getBranches = () => {
    const saved = jparse(sessionStorage.getItem(BRANCHES_KEY), null);
    return Array.isArray(saved) ? saved : (window.FT?.branches || []);
  };
  const saveBranches = (arr) => {
    sstore(BRANCHES_KEY, arr);
    window.FT = window.FT || {};
    window.FT.branches = arr;
    window.FTGenSync?.scheduleSave?.();
    window.dispatchEvent(new Event("ft:branches"));
  };

  function buildColorsPanel(){
    const p = document.createElement("div");
    p.className = "set-panel";
    p.dataset.panel = "colors";
    p.innerHTML = `
      <div class="set-box">
        <h3>Ֆոնի ընտրություն</h3>
        <div class="set-note" style="margin-top:6px;">Ընտրած ֆոնն անմիջապես կկիրառվի այս սարքում։</div>
        <div class="bg-presets" style="display:grid;gap:10px;grid-template-columns:repeat(4,minmax(0,1fr));margin-top:10px;">
          <button type="button" class="bgp" data-bgp="1" aria-pressed="false">Օվկիանոս</button>
          <button type="button" class="bgp" data-bgp="2" aria-pressed="false">Մայրամուտ</button>
          <button type="button" class="bgp" data-bgp="3" aria-pressed="false">Անտառ</button>
          <button type="button" class="bgp" data-bgp="4" aria-pressed="false">Մանուշակ</button>
        </div>
        <div class="ft-switch-list" style="margin-top:10px;">
          <div class="ft-switch-row">
            <div class="ft-switch-text">
              <div class="ft-switch-title">Անիմացիա</div>
              <div class="ft-switch-sub">Շարժման էֆեկտներ տոհմածառում</div>
            </div>
            <label class="ft-switch">
              <input id="animToggle" type="checkbox">
              <span class="ft-slider"></span>
            </label>
          </div>
        </div>
        <hr class="sep" style="margin:12px 0;">
        <h3>Ճյուղերի գույներ</h3>
        <div id="colors-list" class="colors-list"></div>
        <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="c-save" class="btn primary">Պահել գույները</button>
        </div>
      </div>
    `;

    const list = p.querySelector("#colors-list");
    const BGP_KEY = "ft_bg_preset_v1";
    const ANIM_KEY = "ft_anim_on";

    function applyBgPreset(){
      const v = String(localStorage.getItem(BGP_KEY) || "1");
      p.querySelectorAll(".bgp").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.bgp === v)));
      if(typeof window.FT_applyBgPreset === "function") window.FT_applyBgPreset();
    }
    p.querySelectorAll(".bgp").forEach(btn => {
      btn.addEventListener("click", () => {
        localStorage.setItem(BGP_KEY, btn.getAttribute("data-bgp") || "1");
        applyBgPreset();
      });
    });

    function applyAnim(){
      const on = (localStorage.getItem(ANIM_KEY) ?? "1") !== "0";
      document.documentElement.classList.toggle("anim-off", !on);
      const t = p.querySelector("#animToggle");
      if(t) t.checked = on;
    }
    p.querySelector("#animToggle")?.addEventListener("change", (e) => {
      localStorage.setItem(ANIM_KEY, e.target.checked ? "1" : "0");
      applyAnim();
    });
    applyAnim();
    applyBgPreset();

    function render(){
      const people = getPeople();
      const cur = getBranches();
      const map = new Map(cur.map(b => [b.clan, b]));
      for(const per of people){
        const clan = (per?.clan || "").trim();
        if(clan && !map.has(clan)){
          map.set(clan, { clan, name: per.name || clan, color: "#55C9A5" });
        }
      }
      list.replaceChildren();
      const branches = [...map.values()].sort((a, b) => (a.name || a.clan).localeCompare(b.name || b.clan));
      p.querySelector("#c-save").hidden = !branches.length;
      if(!branches.length){
        const empty = document.createElement("div");
        empty.className = "set-note";
        empty.textContent = "Առաջին ճյուղը ստեղծելու համար տոհմածառի հիմնադրին երեխա ավելացրեք։";
        list.appendChild(empty);
        return;
      }
      for(const b of branches){
        const row = document.createElement("div");
        row.className = "color-row";
        const left = document.createElement("div");
        left.className = "color-left";
        const dot = document.createElement("div");
        dot.className = "dot";
        dot.style.background = b.color || "#55C9A5";
        const meta = document.createElement("div");
        meta.className = "meta";
        const nm = document.createElement("div");
        nm.className = "nm";
        nm.textContent = b.name || b.clan;
        const slg = document.createElement("div");
        slg.className = "slg";
        slg.textContent = b.clan;
        meta.append(nm, slg);
        left.append(dot, meta);

        const inp = document.createElement("input");
        inp.className = "color-input";
        inp.type = "color";
        inp.value = /^#[0-9a-f]{6}$/i.test(b.color || "") ? b.color : "#55C9A5";
        inp.dataset.clan = b.clan;
        inp.setAttribute("aria-label", nm.textContent);
        inp.addEventListener("input", () => { dot.style.background = inp.value; });
        row.append(left, inp);
        list.appendChild(row);
      }
    }

    p.querySelector("#c-save").addEventListener("click", () => {
      const cur = getBranches();
      const map = new Map(cur.map(x => [x.clan, x]));
      p.querySelectorAll(".color-input").forEach(inp => {
        const clan = inp.dataset.clan;
        if(!clan) return;
        if(map.has(clan)) map.get(clan).color = inp.value;
        else map.set(clan, { clan, name: clan, color: inp.value });
      });
      saveBranches([...map.values()]);
      toast("Գույները պահվեցին ✅");
      render();
    });

    p._refresh = render;
    render();
    return p;
  }

  function buildPrefsPanel(){
    const p = document.createElement("div");
    p.className = "set-panel hidden";
    p.dataset.panel = "settings";
    p.innerHTML = `
      <div class="set-box">
        <h3>Ցուցադրման կարգավորումներ</h3>
        <div class="ft-switch-list" style="margin-top:10px;">
          <div class="ft-switch-row">
            <div class="ft-switch-text">
              <div class="ft-switch-title">Ժամացույց</div>
              <div class="ft-switch-sub">Ցուցադրել ժամացույցը էկրանին</div>
            </div>
            <label class="ft-switch">
              <input id="pref-show-clock" type="checkbox">
              <span class="ft-slider"></span>
            </label>
          </div>
          <div class="ft-switch-row">
            <div class="ft-switch-text">
              <div class="ft-switch-title">Ճյուղերի ցանկ</div>
              <div class="ft-switch-sub">Ցուցակը ցույց տալ ձախ կողմում</div>
            </div>
            <label class="ft-switch">
              <input id="pref-show-legend" type="checkbox">
              <span class="ft-slider"></span>
            </label>
          </div>
        </div>
      </div>
    `;
    const ckClock = p.querySelector("#pref-show-clock");
    const ckLegend = p.querySelector("#pref-show-legend");

    function sync(){
      if(ckClock) ckClock.checked = window.FTDesktopUI?.getShowClock ? window.FTDesktopUI.getShowClock() : (localStorage.getItem("ft_desktop_showClock") !== "0");
      if(ckLegend) ckLegend.checked = localStorage.getItem("ft_ui_showLegend") !== "0";
    }
    ckClock?.addEventListener("change", () => {
      const on = !!ckClock.checked;
      if(window.FTDesktopUI?.setShowClock) window.FTDesktopUI.setShowClock(on);
      else localStorage.setItem("ft_desktop_showClock", on ? "1" : "0");
    });
    ckLegend?.addEventListener("change", () => {
      const on = !!ckLegend.checked;
      localStorage.setItem("ft_ui_showLegend", on ? "1" : "0");
      const el = document.getElementById("legend");
      if(el) el.style.display = on ? "" : "none";
    });
    p._refresh = sync;
    sync();
    return p;
  }

  function buildBackupPanel(){
    const p = document.createElement("div");
    p.className = "set-panel hidden";
    p.dataset.panel = "backup";
    p.innerHTML = `
      <div class="set-box">
        <h3>Պահուստային պատճեն</h3>
        <div class="set-note">Արտահանեք կամ վերականգնեք ձեր ընտանիքի ամբողջ տոհմածառը։</div>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="set-export" class="btn primary">Ներբեռնել պատճենը</button>
          <a class="btn" href="/gen/backup.html">Բացել պահուստի էջը</a>
        </div>
        <div style="margin-top:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <input id="set-import-file" class="inp" type="file" accept="application/json,.json">
          <button type="button" id="set-import" class="btn danger">Վերականգնել ֆայլից</button>
          <span id="impStatus" class="pill"></span>
        </div>
        <div class="set-note" style="margin-top:8px;">Վերականգնումը կփոխարինի ձեր ընթացիկ տոհմածառը։</div>
      </div>
    `;

    const btnExport = p.querySelector("#set-export");
    const fileInp = p.querySelector("#set-import-file");
    const btnImport = p.querySelector("#set-import");
    const status = p.querySelector("#impStatus");

    btnExport?.addEventListener("click", async () => {
      try{
        const res = await window.FTUsers.exportBackup();
        const backup = res.backup;
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `royalarm-gen-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        if(status) status.textContent = `Ներբեռնվել է (${backup.data.people.length})`;
        toast("Պահուստը ներբեռնվեց ✅");
      }catch(e){
        toast(e?.message || "Չհաջողվեց արտահանել");
      }
    });

    btnImport?.addEventListener("click", async () => {
      const file = fileInp?.files?.[0];
      if(!file) return toast("Ընտրեք .json պահուստային ֆայլը");
      if(!confirm("Փոխարինե՞լ ձեր հաշվի տոհմածառը ընտրված ֆայլով։")) return;
      if(status) status.textContent = "Վերականգնվում է…";
      try{
        const obj = JSON.parse(await file.text());
        const res = await window.FTUsers.restoreBackup(obj);
        if(status) status.textContent = `OK (${res.restored})`;
        toast(`Վերականգնվեց ✅ (${res.restored} անձ)`);
        setTimeout(() => location.reload(), 400);
      }catch(e){
        if(status) status.textContent = "Սխալ";
        toast(e?.message || "Անվավեր պահուստային ֆայլ");
      }finally{
        if(fileInp) fileInp.value = "";
      }
    });
    return p;
  }

  function buildHelpPanel(){
    const p = document.createElement("div");
    p.className = "set-panel hidden";
    p.dataset.panel = "help";
    p.innerHTML = `
      <div class="set-box">
        <h3>Օգնություն</h3>
        <ul style="margin:8px 0 0;padding-left:18px;line-height:1.7;font-size:13px;">
          <li>Սեղմեք ցանկացած անձի վրա՝ բացելու համար նրա քարտը (տարիք, ծնողներ, կին/ամուսին, երեխաներ, թոռներ և ծոռներ)։</li>
          <li><b>+ Որդի / + Դուստր / + Կին</b>՝ ավելացրեք ժառանգներ կամ ամուսնական զույգ՝ ճիշտ կապերով։</li>
          <li><b>⋯ Այլ գործողություններ</b>՝ ավելացրեք նախնի, հայր, մայր կամ փոխեք ազգակցական կապերը։</li>
          <li><b>Փնտրել / Վիճակագրություն</b>՝ գտնվում են վերևի աջ անկյունի պրոֆիլի ցանկում։</li>
          <li>Փակելու համար սեղմեք Esc։</li>
        </ul>
      </div>
    `;
    return p;
  }

  function buildAuthorPanel(){
    const p = document.createElement("div");
    p.className = "set-panel hidden";
    p.dataset.panel = "author";
    p.innerHTML = `
      <div class="set-box">
        <h3>Հեղինակ • RoyalArm GEN</h3>
        <p style="line-height:1.65;font-size:13.5px;">
          Հեղինակ՝ <b>Սիփան Դանիելյան</b> (<b>RoyalArm</b>)։
          RoyalArm էկոհամակարգի մասնավոր տոհմածառի հարթակ՝ ձեր ընտանիքի պատմությունը գրանցելու և պահպանելու համար։
        </p>
        <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
          <a class="btn" href="https://www.royalarm.uk/" target="_blank" rel="noopener">royalarm.uk ↗</a>
          <button class="btn" type="button" data-open-help>Օգնություն</button>
        </div>
      </div>
    `;
    return p;
  }

  function boot(){
    const s = getSession();
    if(!s) return;
    const modal = document.getElementById("usersModal");
    if(!modal) return;
    const card = modal.querySelector(".modal-card");
    if(!card || card.dataset.settingsReady === "1") return;
    card.dataset.settingsReady = "1";


    const wrap = document.createElement("div");
    wrap.className = "set-wrap";

    const tabs = document.createElement("div");
    tabs.className = "set-tabs";
    tabs.innerHTML = `
      <button type="button" class="set-tab active" data-tab="colors">Արտաքին տեսք</button>
      <button type="button" class="set-tab" data-tab="settings">Ցուցադրում</button>
      <button type="button" class="set-tab" data-tab="backup">Պահուստ</button>
      <button type="button" class="set-tab" data-tab="help">Օգնություն</button>
      <button type="button" class="set-tab" data-tab="author">Հեղինակ</button>
    `;

    const icons = {
      colors: "M12 2a10 10 0 1 0 0 20c3 0 3-3 2-4.5S14 14 16 14h2c6 0 5-12-6-12Z M7 11h.5 M10 7h.5 M15 7h.5 M18 10h.5",
      settings: "M4 4h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM12 18v3m-5 0h10",
      backup: "M3 3h18v5H3zM5 8v12h14V8m-9 4h4",
      help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2.2c-1 .8-2 1-2 3M12 17h.1",
      author: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0"
    };
    for (const tab of tabs.children) {
      tab.setAttribute("aria-pressed", String(tab.classList.contains("active")));
      tab.insertAdjacentHTML("afterbegin", '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + icons[tab.dataset.tab] + '"/></svg>');
    }
    const panels = document.createElement("div");
    panels.className = "set-panels";

    const pColors = buildColorsPanel();
    const pPrefs = buildPrefsPanel();
    const pBackup = buildBackupPanel();
    const pHelp = buildHelpPanel();
    const pAuthor = buildAuthorPanel();
    panels.append(pColors, pPrefs, pBackup, pHelp, pAuthor);
    for (const row of panels.querySelectorAll(".ft-switch-row")) {
      row.querySelector("input").setAttribute("aria-label", row.querySelector(".ft-switch-title").textContent);
    }

    pAuthor.querySelector("[data-open-help]").addEventListener("click", () => {
      tabs.querySelector('[data-tab="help"]').click();
    });
    wrap.append(tabs, panels);

    card.appendChild(wrap);
    new MutationObserver(() => {
      if (modal.classList.contains("hidden")) {
        document.getElementById("profile-toggle")?.focus();
      } else {
        tabs.querySelector(".active")?.focus();
      }
    }).observe(modal, {attributes:true, attributeFilter:["class"]});
    modal.addEventListener("keydown", e => {
      if (e.key !== "Tab") return;
      const controls = [...card.querySelectorAll("button, input, a[href]")].filter(el => !el.disabled && el.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    });

    tabs.addEventListener("click", (e) => {
      const b = e.target.closest(".set-tab");
      if(!b) return;
      const tab = b.dataset.tab;
      for (const x of tabs.children) {
        x.classList.toggle("active", x === b);
        x.setAttribute("aria-pressed", String(x === b));
      }
      panels.scrollTop = 0;
      panels.querySelectorAll(".set-panel").forEach(p => p.classList.toggle("hidden", p.dataset.panel !== tab));
      if(tab === "colors") pColors._refresh?.();
      if(tab === "settings") pPrefs._refresh?.();
    });

    window.addEventListener("ft:people", () => pColors._refresh?.());
  }

  window.FTSettingsUI = { boot };
  if(document.readyState !== "loading") boot();
  else document.addEventListener("DOMContentLoaded", boot, { once: true });
  window.addEventListener("ft:session", boot);
})();
