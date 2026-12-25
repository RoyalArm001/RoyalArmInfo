// assets/js/gate/gate.js
(function(){
  const CFG = window.FT_GATE_CONFIG || { USER_PINS: [], OWNER_PIN: "1234", CONTACT_TEXT: "" };

  const KEY_UNLOCK = "ft_gate_unlocked_v1";
  const KEY_ONBOARD = "ft_onboard_done_v1";
  const KEY_DEMO = "ft_demo_mode_v1";
  const KEY_PIN_LABEL = "ft_gate_pin_label_v1";

  // Remote PINs (Google Sheet) — optional
  const KEY_SHEET_URL = "ft_sheet_pins_url_v1";
  const KEY_REMOTE_PINS_CACHE = "ft_remote_pins_cache_v1";

  const PEOPLE_KEY = "ft_people_v1";
  const BRANCHES_KEY = "ft_branches_v1";

  
  function hasTreeData(){
    try{
      const p = localStorage.getItem(PEOPLE_KEY);
      const b = localStorage.getItem(BRANCHES_KEY);
      return (p && p.length > 10) || (b && b.length > 10);
    }catch(e){
      return false;
    }
  }

  function isMobile(){
    try{
      return (window.matchMedia && window.matchMedia('(max-width: 820px)').matches) || (navigator.maxTouchPoints > 0);
    }catch(e){
      return false;
    }
  }

const $ = (s)=>document.querySelector(s);

  function safeJsonParse(s, fallback){
    try{ return JSON.parse(s); }catch{ return fallback; }
  }

  function parseGvizResponse(text){
    // Google visualization JSON comes as: google.visualization.Query.setResponse({...});
    const i = text.indexOf("(");
    const j = text.lastIndexOf(")");
    if(i>=0 && j>i){
      const payload = text.slice(i+1, j);
      return safeJsonParse(payload, null);
    }
    return safeJsonParse(text, null);
  }

  function rowsToPins(table){
    // Expect columns like: pin | label | active
    const out = [];
    const rows = table?.rows || [];
    for(const r of rows){
      const c = r?.c || [];
      const pin = String(c?.[0]?.v ?? "").trim();
      if(!pin) continue;
      const label = String(c?.[1]?.v ?? "User").trim() || "User";
      const activeRaw = c?.[2]?.v;
      const active = (activeRaw == null) ? true : !!activeRaw;
      out.push({ pin, label, active });
    }
    return out;
  }

  async function loadRemotePins(){
    const url = String(CFG.SHEET_PINS_URL || localStorage.getItem(KEY_SHEET_URL) || "").trim();
    if(!url) return null;
    // remember last working url
    localStorage.setItem(KEY_SHEET_URL, url);

    try{
      const res = await fetch(url, { cache:"no-store" });
      if(!res.ok) throw new Error("HTTP " + res.status);
      const text = await res.text();
      // Try GVIZ
      const g = parseGvizResponse(text);
      let pins = null;
      if(g?.table){
        pins = rowsToPins(g.table);
      }else{
        // Try JSON array fallback
        const j = safeJsonParse(text, null);
        if(Array.isArray(j)){
          pins = j
            .map(x=>({ pin:String(x?.pin||"").trim(), label:String(x?.label||"User").trim(), active:x?.active !== false }))
            .filter(x=>x.pin);
        }
      }
      if(Array.isArray(pins) && pins.length){
        localStorage.setItem(KEY_REMOTE_PINS_CACHE, JSON.stringify({ at: Date.now(), pins }));
        return pins;
      }
      throw new Error("No pins");
    }catch{
      // Offline: use cached pins
      const cached = safeJsonParse(localStorage.getItem(KEY_REMOTE_PINS_CACHE) || "null", null);
      const pins = cached?.pins;
      if(Array.isArray(pins) && pins.length) return pins;
      return null;
    }
  }

  function show(id){
    ["step-pin","step-contact","step-onboard","step-done"].forEach(x=>{
      const el = document.getElementById(x);
      if(el) el.classList.toggle("hidden", x!==id);
    });
  }

  function msg(id, text){
    const el = document.getElementById(id);
    if(el) el.textContent = text || "";
  }

  function normalizeName(s){
    return String(s||"").trim().replace(/\s+/g," ");
  }

  function slugify(s){
    // keep Armenian letters + latin + digits
    return normalizeName(s)
      .toLowerCase()
      .replace(/\s+/g,"-")
      .replace(/[^\u0531-\u0587a-z0-9\-]/g, "");
  }

  function nextId(people){
    let max=0;
    for(const p of people){
      const m = String(p?.id||"").match(/^M-(\d+)$/);
      if(m){
        const n = parseInt(m[1],10);
        if(Number.isFinite(n)) max = Math.max(max,n);
      }
    }
    return "M-" + String(max+1).padStart(4,"0");
  }

  function loadJSON(key, fallback){
    try{ const v = JSON.parse(localStorage.getItem(key) || "null"); return v ?? fallback; }catch{ return fallback; }
  }

  function saveJSON(key, value){
    localStorage.setItem(key, JSON.stringify(value));
  }

  function wipeTreeData(){
    // Force "start from zero" — empty DB so onboarding is always possible
    saveJSON(PEOPLE_KEY, []);
    saveJSON(BRANCHES_KEY, []);
    window.FT = window.FT || {};
    window.FT.people = [];
    window.FT.branches = [];
  }

  function clearAll(){
    [KEY_UNLOCK, KEY_ONBOARD, KEY_DEMO, KEY_PIN_LABEL].forEach(k=>localStorage.removeItem(k));
    localStorage.removeItem(PEOPLE_KEY);
    localStorage.removeItem(BRANCHES_KEY);
    try{ delete window.FT; }catch{}
  }

  function findPinEntry(pin){
    const p = String(pin||"").trim();
    if(!p) return null;
    const list = Array.isArray(CFG.USER_PINS) ? CFG.USER_PINS : [];
    const hit = list.find(x => x && x.active !== false && String(x.pin) === p);
    if(hit) return { kind: "user", label: hit.label || "User" };
    // Back-compat: OWNER_PIN (եթե դեռ օգտագործում ես)
    if(CFG.OWNER_PIN && p === String(CFG.OWNER_PIN)) return { kind: "owner", label: "Owner" };
    // Optional master pin
    if(CFG.MASTER_PIN && p === String(CFG.MASTER_PIN)) return { kind: "master", label: "Master" };
    return null;
  }

  function seedDemoTree(){
    // Demo: Պարզ ու ընթեռնելի կառուցվածք
    // Հիմնադիր → 5 որդի → յուրաքանչյուրից 3 որդի → յուրաքանչյուրից 2 որդի
    // Նշում․ դեմոյում ժառանգական գիծը պահում ենք տղամարդկանցով (կանայք չեն ունենում հետնորդներ)
    const branches = [];
    const people = [];

    const rootId = "M-0001";
    people.push({
      id: rootId,
      name: "Մարտիրոս",
      parentId: null,
      clan: null,
      birthYear: 1806,
      deathYear: 1882,
      deceased: true,
      photoUrl: "",
      socialUrl: "",
      note: "Դեմո • Հիմնադիր",
    });

    const founders = [
      { child: "Ստեփան", clan: "stepanyan", label: "Ստեփանյան", color: "#8faadc" },
      { child: "Վարդան", clan: "vardanyan", label: "Վարդանյան", color: "#77c8b6" },
      { child: "Գևորգ", clan: "gevorgyan", label: "Գևորգյան", color: "#d58aa4" },
      { child: "Ավետիս", clan: "avetisyan", label: "Ավետիսյան", color: "#c79a6b" },
      { child: "Հակոբ", clan: "hakobyan", label: "Հակոբյան", color: "#bda4ff" },
    ];

    const poolM = [
      "Արմեն","Արամ","Տիգրան","Գագիկ","Հովհաննես","Դավիթ","Սամվել","Աշոտ","Կարեն","Արթուր",
      "Վահան","Վարդան","Սարգիս","Մկրտիչ","Ալեքս","Հրանտ","Գոռ","Հայկ","Նարեկ","Մհեր"
    ];

    let idCounter = 1;
    function newId(){ idCounter++; return "M-" + String(idCounter).padStart(4,"0"); }
    let nameIx = 0;
    function nextName(){ const n = poolM[nameIx % poolM.length]; nameIx++; return n; }

    // Root -> 5 founders
    const founderIds = [];
    founders.forEach((c, idx)=>{
      branches.push({ clan: c.clan, name: c.label, color: c.color });
      const fid = newId();
      founderIds.push({ id: fid, clan: c.clan, idx });
      people.push({
        id: fid,
        name: c.child,
        parentId: rootId,
        clan: c.clan,
        birthYear: 1830 + idx,
        deathYear: null,
        deceased: false,
        photoUrl: "",
        socialUrl: "",
        note: "Դեմո • Հիմնադրի որդի",
      });
    });

    // Each of 5 -> 3 sons
    const level2 = [];
    founderIds.forEach((f)=>{
      for(let i=0;i<3;i++){
        const id = newId();
        level2.push({ id, clan: f.clan, idx: f.idx, i });
        people.push({
          id,
          name: nextName(),
          parentId: f.id,
          clan: f.clan,
          birthYear: 1860 + f.idx*2 + i,
          deathYear: null,
          deceased: false,
          photoUrl: "",
          socialUrl: "",
          note: "Դեմո",
        });
      }
    });

    // Each of 3 -> 2 sons
    level2.forEach((n)=>{
      for(let j=0;j<2;j++){
        const id = newId();
        people.push({
          id,
          name: nextName(),
          parentId: n.id,
          clan: n.clan,
          birthYear: 1890 + n.idx*2 + n.i + j,
          deathYear: null,
          deceased: false,
          photoUrl: "",
          socialUrl: "",
          note: "Դեմո",
        });
      }
    });

    saveJSON(PEOPLE_KEY, people);
    saveJSON(BRANCHES_KEY, branches);
    window.FT = window.FT || {};
    window.FT.people = people;
    window.FT.branches = branches;
  }

  function addChildRow(values){
    const wrap = document.getElementById("children");
    if(!wrap) return;

    const row = document.createElement("div");
    row.className = "gate-row";

    const name = document.createElement("input");
    name.className = "gate-input";
    name.placeholder = "որդու անուն (օր. Ստեփան)";
    name.value = values?.name || "";

    const year = document.createElement("input");
    year.className = "gate-input";
    year.type = "number";
    year.placeholder = "տարի (օր. 1830)";
    year.value = (values?.year ?? "");

    const rm = document.createElement("button");
    rm.className = "btn rm";
    rm.type = "button";
    rm.textContent = "✕";
    rm.title = "Հեռացնել";
    rm.onclick = ()=>{ row.remove(); };

    const l1 = document.createElement("label");
    l1.className = "gate-label";
    l1.textContent = "Որդու անուն";
    l1.appendChild(name);

    const l2 = document.createElement("label");
    l2.className = "gate-label";
    l2.textContent = "Ծնված (տարի)";
    l2.appendChild(year);

    row.appendChild(l1);
    row.appendChild(l2);
    row.appendChild(rm);

    wrap.appendChild(row);
  }

  function readChildren(){
    const rows = Array.from(document.querySelectorAll("#children .gate-row"));
    const out = [];
    for(const r of rows){
      const inputs = r.querySelectorAll("input");
      const nm = normalizeName(inputs?.[0]?.value);
      const y = parseInt(String(inputs?.[1]?.value||"").trim(), 10);
      if(nm){ out.push({ name: nm, year: Number.isFinite(y) ? y : null }); }
    }
    // NOTE: allow duplicate names (same-name relatives are common)
    return out;
  }

  function seedTree({ rootName, rootYear, children }){
    // branches: each child becomes a clan (like existing model)
    const branches = [];
    const people = [];

    const rootId = "M-0001";
    const now = Date.now();
    people.push({
      id: rootId,
      name: rootName,
      parentId: null,
      clan: null,
      orderIndex: 0,
      createdAt: now,
      birthYear: rootYear,
      deathYear: null,
      deceased: true,
      photoUrl: "",
      socialUrl: "",
      note: "Հիմնադիր",
    });

    let idCounter = 1;
    const colors = ["#c79a6b", "#8faadc", "#77c8b6", "#d58aa4", "#bda4ff", "#ffb86b", "#6fe3ff", "#a4ffa6"]; // fallback

    children.forEach((ch, idx)=>{
      const clanSlug = slugify(ch.name) || ("clan-" + (idx+1));
      // clan display name (do NOT auto-append "յան" / "յաններ")
      const clanName = ch.name;
      branches.push({ clan: clanSlug, name: clanName, color: colors[idx % colors.length] });

      const id = "M-" + String(idCounter+1).padStart(4,"0");
      idCounter++;

      people.push({
        id,
        name: ch.name,
        parentId: rootId,
        clan: clanSlug,
        orderIndex: idx,
        createdAt: now + (idx+1),
        birthYear: ch.year,
        deathYear: null,
        deceased: false,
        photoUrl: "",
        socialUrl: "",
        note: "Ազգի ղեկավար",
      });
    });

    // Persist to localStorage (app reads from these keys)
    saveJSON(PEOPLE_KEY, people);
    saveJSON(BRANCHES_KEY, branches);

    // Keep in-memory FT cache in sync (safety for modules that read window.FT.*)
    window.FT = window.FT || {};
    window.FT.people = people;
    window.FT.branches = branches;
  }

  function goApp(){
    location.replace("/gen/index.html");
  }

  async function wire(){
    // Try remote pins first (Google Sheet). If exists, it replaces local USER_PINS.
    const remotePins = await loadRemotePins();
    if(remotePins){
      CFG.USER_PINS = remotePins;
    }
    // If already unlocked:
    const already = localStorage.getItem(KEY_UNLOCK) === "1";
    let onboardDone = localStorage.getItem(KEY_ONBOARD) === "1";

    // Author blurb + phone
    const blurb = CFG.AUTHOR_BLURB || "";
    const phone = String(CFG.AUTHOR_PHONE || "").trim();
    if($("#author-blurb") && blurb) $("#author-blurb").textContent = blurb;
    if($("#author-phone") && phone){
      $("#author-phone").textContent = phone;
      $("#author-phone").setAttribute("href", "tel:" + phone.replace(/\s+/g,""));
    }
    $("#contact-text") && ($("#contact-text").textContent = CFG.CONTACT_TEXT || $("#contact-text").textContent);

    try{ if(isMobile()) document.documentElement.classList.add("ft-is-mobile"); }catch(e){}

    // Seed rows (2 by default)
    if(document.getElementById("children") && document.getElementById("children").children.length===0){
      addChildRow();
      addChildRow();
    }

    const demoMode = localStorage.getItem(KEY_DEMO) === "1";

    // 🔐 Optional remote PINs from Google Sheet
    // If available, they override CFG.USER_PINS for this session.
    // Works offline using last cached list.
    try{
      const remotePins = await loadRemotePins();
      if(Array.isArray(remotePins) && remotePins.length){
        CFG.USER_PINS = remotePins;
      }
    }catch{}

    // If user is already unlocked and onboard is done -> jump straight to app
    if(already && (onboardDone || demoMode) && hasTreeData()){
      goApp();
      return;
    }

    // If unlocked/onboard but data is missing, force onboarding/import instead of blank app
    if(already && (onboardDone || demoMode) && !hasTreeData()){
      try{ localStorage.removeItem(KEY_ONBOARD); }catch(e){}
      onboardDone = false;
    }

    // Step selection
    if(already && !onboardDone){
      show("step-onboard");
    } else {
      show("step-pin");
    }

    $("#btn-pin")?.addEventListener("click", (e)=>{
      e.preventDefault();
      const v = String($("#pin")?.value || "").trim();
      if(!v){ msg("pin-note", "Մուտքագրեք 8 նիշանոց PIN-ը"); return; }
      const hit = findPinEntry(v);
      if(!hit){ msg("pin-note", "Սխալ PIN ❌"); return; }

      // Real access: leave demo mode, force empty base for onboarding
      localStorage.removeItem(KEY_DEMO);
      localStorage.setItem(KEY_UNLOCK, "1");
      localStorage.setItem(KEY_PIN_LABEL, hit.label || "User");
      if(localStorage.getItem(KEY_ONBOARD) !== "1") wipeTreeData();

      localStorage.setItem(KEY_UNLOCK, "1");
      msg("pin-note", "");
      show("step-contact");
    });

    $("#pin")?.addEventListener("keydown", (e)=>{
      if(e.key === "Enter") $("#btn-pin")?.click();
    });

    $("#btn-exit")?.addEventListener("click", ()=>{
      // lock again if they exit
      localStorage.removeItem(KEY_UNLOCK);
      localStorage.removeItem(KEY_DEMO);
      show("step-pin");
    });

    $("#btn-reset")?.addEventListener("click", ()=>{
      clearAll();
      show("step-pin");
      msg("pin-note", "✅ Մաքրվեց։ Կարող եք սկսել զրոյից։");
    });

    $("#btn-open-mine")?.addEventListener("click", (e)=>{
      e.preventDefault();
      show("step-import");
      msg("import-note", "");
    });

    function goQuickRestore(e){
      e?.preventDefault?.();
      // Always go to /backup (rewritten to backup.html by _redirects)
      location.href = "/backup";
    }

    // Quick restore (from PIN step)
    $("#btn-quick-import")?.addEventListener("click", goQuickRestore);
    // Quick restore (from onboarding step)
    $("#btn-quick-import-onboard")?.addEventListener("click", goQuickRestore);

    $("#quick-import-file")?.addEventListener("change", async (e)=>{
      try{
        const file = e.target?.files?.[0];
        if(!file){ return; }
        msg("pin-note", "⏳ Վերականգնում ենք...");
        await window.FTDB?.importBackupFromFile(file, { keepSession:false });
        // unlock + open app
        localStorage.setItem(KEY_UNLOCK, "1");
        localStorage.setItem(KEY_PIN_LABEL, "RESTORED");
        msg("pin-note", "✅ Վերականգնվեց։ Բացում ենք ծառը...");
        
        const appUrl = (()=>{
          try{
            const u = new URL(location.href);
            u.pathname = u.pathname.replace(/gate\.html$/i, "index.html");
            u.search = "";
            u.hash = "";
            return u.toString();
          }catch{
            return "index.html";
          }
        })();
        if(location.protocol === "file:"){
          msg("pin-note", "✅ Վերականգնվեց։ Բացումը՝ index.html (խորհուրդ՝ բացեք localhost-ով) ...");
        }
        setTimeout(()=>location.replace(appUrl), 250);
}catch(err){
        console.error(err);
        msg("pin-note", "❌ Չստացվեց վերականգնել (ֆայլ/ձևաչափ)");
      }finally{
        // reset input so same file can be selected again
        const inp = $("#quick-import-file");
        if(inp) inp.value = "";
      }
    });


    
    // Import (Open my tree)
    async function readBackupFile(file){
      if(!file) throw new Error("NO_FILE");
      const text = await file.text();
      let obj = null;
      try { obj = JSON.parse(text); } catch { obj = null; }
      if(!obj || !obj.meta || !obj.data) throw new Error("BAD_FORMAT");
      return obj;
    }

    function findUserInBackup(obj, username){
      const users = Array.isArray(obj?.data?.users) ? obj.data.users : [];
      return users.find(u => u && String(u.username||"") === String(username||""));
    }

    $("#btn-import-back")?.addEventListener("click", (e)=>{
      e.preventDefault();
      show("step-pin");
    });

    $("#btn-import-do")?.addEventListener("click", async (e)=>{
      e.preventDefault();
      const file = $("#import-file")?.files?.[0] || null;
      const username = String($("#import-login")?.value || "").trim();
      const password = String($("#import-pass")?.value || "");
      const pin = String($("#import-pin")?.value || "").trim();

      if(!file){ msg("import-note", "Ընտրեք backup ֆայլը (.json)"); return; }
      if(!username){ msg("import-note", "Մուտքագրեք Login-ը"); return; }
      if(!password){ msg("import-note", "Մուտքագրեք Password-ը"); return; }
      if(!pin){ msg("import-note", "Մուտքագրեք PIN-ը"); return; }

      try{
        const obj = await readBackupFile(file);

        const u = findUserInBackup(obj, username);
        if(!u){ msg("import-note", "❌ Սխալ Login"); return; }
        if(String(u.password||"") !== String(password)){ msg("import-note", "❌ Սխալ Password"); return; }
        if(String(u.pin||"") !== String(pin)){ msg("import-note", "❌ Սխալ PIN"); return; }

        // OK -> import then login
        await window.FTDB?.importBackupFromFile(file, { keepSession:false });

        const res = window.FTAuth?.login(username, password, pin);
        if(!res || !res.ok){
          msg("import-note", "❌ Մուտքը չհաջողվեց (ստուգեք տվյալները)");
          return;
        }

        localStorage.removeItem(KEY_DEMO);
        localStorage.setItem(KEY_UNLOCK, "1");
        localStorage.setItem(KEY_PIN_LABEL, "IMPORT");
        msg("import-note", "✅ Վերականգնվեց։ Բացում ենք ծառը...");
        
        const appUrl = (()=>{
          try{
            const u = new URL(location.href);
            u.pathname = u.pathname.replace(/gate\.html$/i, "index.html");
            u.search = "";
            u.hash = "";
            return u.toString();
          }catch{
            return "index.html";
          }
        })();
        if(location.protocol === "file:"){
          msg("pin-note", "✅ Վերականգնվեց։ Բացումը՝ index.html (խորհուրդ՝ բացեք localhost-ով) ...");
        }
        setTimeout(()=>location.replace(appUrl), 250);
} catch(err){
        console.error(err);
        msg("import-note", "❌ Չստացվեց import-ը (ֆայլ/ձևաչափ)");
      }
    });

$("#btn-demo")?.addEventListener("click", ()=>{
      // Demo mode without PIN
      clearAll();
      localStorage.setItem(KEY_DEMO, "1");
      localStorage.setItem(KEY_UNLOCK, "1");
      localStorage.setItem(KEY_ONBOARD, "1");
      localStorage.setItem(KEY_PIN_LABEL, "DEMO");
      seedDemoTree();
      goApp();
    });

    $("#btn-next")?.addEventListener("click", ()=>{
      // Next -> onboarding
      show("step-onboard");
    });

    $("#btn-add-row")?.addEventListener("click", (e)=>{
      e.preventDefault();
      addChildRow();
    });

    $("#btn-start")?.addEventListener("click", (e)=>{
      e.preventDefault();
      const rootName = normalizeName($("#root-name")?.value);
      const y = parseInt(String($("#root-year")?.value||"").trim(), 10);
      const rootYear = Number.isFinite(y) ? y : null;

      const children = readChildren();

      if(!rootName){ msg("onboard-note", "Հիմնադրի անունը պարտադիր է"); return; }
      if(children.length < 1){ msg("onboard-note", "Գոնե 1 որդի լրացրեք"); return; }

      // Build + save
      seedTree({ rootName, rootYear, children });
      localStorage.setItem(KEY_ONBOARD, "1");
      localStorage.removeItem(KEY_DEMO);
      msg("onboard-note", "");
      show("step-done");
    });

    $("#btn-go")?.addEventListener("click", ()=>goApp());
  }

  if(document.readyState !== "loading") wire();
  else document.addEventListener("DOMContentLoaded", wire, { once:true });
})();
