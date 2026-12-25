(function(){
  const BRANCHES_KEY="ft_branches_v1";
  const PEOPLE_KEY="ft_people_v1";
  const USERS_KEY  ="ft_users_v1";
  const SESSION_KEY ="ft_session_v1";

  const jparse=(r,f)=>{ try{return JSON.parse(r);}catch{return f;} };
  const jstore=(k,v)=>localStorage.setItem(k, JSON.stringify(v));

  const toast=(m)=>{
    const t=document.getElementById("toast");
    if(!t) return alert(m);
    t.textContent=m;
    t.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t=setTimeout(()=>t.classList.add("hidden"),1600);
  };

  const getSession=()=>jparse(localStorage.getItem(SESSION_KEY), null);

  const getBranchesFallback=()=> (window.FT && Array.isArray(window.FT.branches)) ? window.FT.branches : [];
  const getBranches=()=>{
    const saved=jparse(localStorage.getItem(BRANCHES_KEY), null);
    return Array.isArray(saved) ? saved : getBranchesFallback();
  };
  const saveBranches=(arr)=>{
    jstore(BRANCHES_KEY, arr);
    window.FT=window.FT||{};
    window.FT.branches=arr;
  };

  const redraw=()=>window.dispatchEvent(new Event("ft:session"));

  function refreshUsersList(){
    const sel=document.getElementById("u-list");
    if(!sel || !window.FTUsers?.listActive) return;
    const cur=sel.value;
    sel.innerHTML="";
    for(const u of window.FTUsers.listActive()){
      const o=document.createElement("option");
      o.value=u.username;
      o.textContent=`${u.username} • ${u.role}${u.disabled?" (disabled)":""}`;
      sel.appendChild(o);
    }
    if([...sel.options].some(o=>o.value===cur)) sel.value=cur;
  }

  function ensureArchiveBtn(card){
    if(document.getElementById("u-archive")) return;
    const row = card.querySelector(".row") || card.querySelector(".actions") || card;
    const b=document.createElement("button");
    b.id="u-archive";
    b.className="btn danger";
    b.textContent="Remove (archive)";
    b.style.marginLeft="8px";
    row.appendChild(b);

    b.addEventListener("click", ()=>{
      try{
        const s=getSession();
        if(!s || s.role!=="admin") return toast("Admin only");
        const sel=document.getElementById("u-list");
        const username=sel?.value;
        if(!username) return toast("Ընտրիր user");
        if(!window.FTUsers?.archiveUser) return toast("archiveUser չկա");
        if (!confirm("Archive (Remove) անել՞։ Data-ն չի կորում։")) return;
        window.FTUsers.archiveUser(username);
        refreshUsersList();
        toast("Archived ✅");
      }catch(e){
        toast(e?.message||"Չստացվեց");
      }
    });
  }

  function removeLegacyBlocks(card, wrap){
    card.querySelectorAll(".set-box").forEach(box=>{
      if(!wrap.contains(box)) box.remove();
    });
  }

  function buildSecurityPanel(){
    const p=document.createElement("div");
    p.className="set-panel";
    p.dataset.panel="security";
    p.innerHTML=`
      <div class="set-box">
        <h3>Security (Admin)</h3>
        <div class="set-note">Password/PIN փոփոխություն (Admin)</div>

        <div style="display:grid; gap:8px; grid-template-columns:1fr 1fr;">
          <input id="adm-cur-pass" class="inp" placeholder="Current password" type="password" autocomplete="current-password">
          <input id="adm-cur-pin"  class="inp" placeholder="Current PIN" type="password" inputmode="numeric" autocomplete="current-password">
          <input id="adm-new-pass" class="inp" placeholder="New password" type="password" autocomplete="new-password">
          <input id="adm-new-pin"  class="inp" placeholder="New PIN" type="password" inputmode="numeric" autocomplete="new-password">
        </div>

        <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
          <button id="adm-save" class="btn primary">Save</button>
        </div>

        <div class="set-note">password ≥ 6 • PIN ≥ 3</div>
      </div>
    `;

    p.querySelector("#adm-save").addEventListener("click", ()=>{
      try{
        const s=getSession();
        if(!s || s.role!=="admin") return toast("Admin only");
        if(!window.FTUsers?.updateAdminCreds) return toast("FTUsers missing");

        window.FTUsers.updateAdminCreds({
          currentPassword:(p.querySelector("#adm-cur-pass").value||"").trim(),
          currentPin:(p.querySelector("#adm-cur-pin").value||"").trim(),
          newPassword:(p.querySelector("#adm-new-pass").value||"").trim(),
          newPin:(p.querySelector("#adm-new-pin").value||"").trim(),
        });
        toast("Saved ✅");
      }catch(e){
        toast(e?.message||"Չստացվեց");
      }
    });

    return p;
  }

  function buildColorsPanel(){
    const p=document.createElement("div");
    p.className="set-panel hidden";
    p.dataset.panel="colors";
    p.innerHTML=`
      <div class="set-box">
        <h3>Clan Colors</h3>
        <div class="set-note" style="margin-top:6px;">Background animation (հետնամաս)</div>
        <div class="bg-presets" style="display:grid; gap:10px; grid-template-columns:repeat(4, minmax(0,1fr)); margin-top:10px;">
          <button type="button" class="bgp" data-bgp="1" title="Aurora">1</button>
          <button type="button" class="bgp" data-bgp="2" title="Drift">2</button>
          <button type="button" class="bgp" data-bgp="3" title="Orbit">3</button>
          <button type="button" class="bgp" data-bgp="4" title="Pulse">4</button>
        </div>
        <div class="ft-switch-list" style="margin-top:10px;">
  <div class="ft-switch-row">
    <div class="ft-switch-text">
      <div class="ft-switch-title">Անիմացիա</div>
      <div class="ft-switch-sub">Միացնել անիմացիաները</div>
    </div>
    <label class="ft-switch">
      <input id="animToggle" type="checkbox">
      <span class="ft-slider"></span>
    </label>
  </div>
</div>
        <hr class="sep" style="margin:12px 0;">
        <div class="set-note">Շատ լինելու դեպքում ավտոմատ դասավորվում է grid-ով։</div>
        <div id="colors-list" class="colors-list"></div>
        <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
          <button id="c-save" class="btn primary">Save colors</button>
          <button id="c-reset" class="btn">Reset</button>
        </div>
      </div>
    `;

    const list=p.querySelector("#colors-list");

    const BGP_KEY="ft_bg_preset_v1";
    const ANIM_KEY="ft_anim_on";

    function applyBgPreset(){
      const v = String(localStorage.getItem(BGP_KEY) || "1");
      p.querySelectorAll(".bgp").forEach(b=>{
        b.classList.toggle("active", b.getAttribute("data-bgp")===v);
      });
      if(typeof window.FT_applyBgPreset === "function") window.FT_applyBgPreset();
    }
    p.querySelectorAll(".bgp").forEach(btn=>{
      btn.addEventListener("click", ()=>{
        localStorage.setItem(BGP_KEY, btn.getAttribute("data-bgp")||"1");
        applyBgPreset();
      });
    });

    function applyAnim(){
      const on = (localStorage.getItem(ANIM_KEY) ?? "1") !== "0";
      document.documentElement.classList.toggle("anim-off", !on);
      const t = p.querySelector("#animToggle");
      if(t) t.checked = on;
    }
    p.querySelector("#animToggle")?.addEventListener("change", (e)=>{
      localStorage.setItem(ANIM_KEY, e.target.checked ? "1" : "0");
      applyAnim();
    });

    applyAnim();
    applyBgPreset();

    function getPeople(){
      const saved = jparse(localStorage.getItem(PEOPLE_KEY), null);
      if(Array.isArray(saved)) return saved;
      return (window.FT && Array.isArray(window.FT.people)) ? window.FT.people : [];
    }

    function randBright(){
      const hues=[30,55,90,140,190,220,260,300];
      const h=hues[Math.floor(Math.random()*hues.length)];
      return `hsl(${h} 95% 55%)`;
    }

    function syncBranchesFromPeople(){
      const people=getPeople();
      const clans=new Set(people.map(p=>(p?.clan||"").trim()).filter(Boolean));
      const cur=getBranches();
      const map=new Map(cur.map(b=>[b.clan,b]));
      let added=0;

      // Prefer clan head names (Martiros' direct children) for display labels.
      const root = (people||[]).find(p=>p && p.parentId===null) || null;
      const headByClan = new Map();
      if(root){
        for(const p of (people||[])){
          if(p && p.parentId===root.id && p.clan){
            headByClan.set(String(p.clan), String(p.name||"").trim());
          }
        }
      }

      for(const clan of clans){
        if(!map.has(clan)){
          map.set(clan, { clan, name: headByClan.get(clan) || clan, color: randBright() });
          added++;
        }else{
          // If renamed, update branch label so UI updates immediately.
          const hn = headByClan.get(clan);
          if(hn) map.get(clan).name = hn;
        }
      }
      if(added>0) saveBranches([...map.values()]);
    }

    function render(){
      syncBranchesFromPeople();
      list.innerHTML="";
      const branches=getBranches().slice().sort((a,b)=>(a.name||a.clan).localeCompare(b.name||b.clan));
      for(const b of branches){
        const row=document.createElement("div");
        row.className="color-row";
        row.innerHTML=`
          <div class="color-left">
            <div class="dot" style="background:${b.color||"#999"}"></div>
            <div class="meta">
              <div class="nm">${b.name||b.clan}</div>
              <div class="slg">${b.clan}</div>
            </div>
          </div>
          <input class="color-input" type="color" value="${(b.color||"#999999").slice(0,7)}" data-clan="${b.clan}">
        `;
        list.appendChild(row);
      }
    }

    p.querySelector("#c-save").addEventListener("click", ()=>{
      const s=getSession();
      if(!s || s.role!=="admin") return toast("Admin only");
      const cur=getBranches();
      const map=new Map(cur.map(x=>[x.clan,x]));
      p.querySelectorAll(".color-input").forEach(inp=>{
        const clan=inp.dataset.clan;
        if(map.has(clan)) map.get(clan).color=inp.value;
      });
      saveBranches([...map.values()]);
      redraw();
      toast("Colors saved ✅");
      render();
    });

    p.querySelector("#c-reset").addEventListener("click", ()=>{
      const s=getSession();
      if(!s || s.role!=="admin") return toast("Admin only");
      localStorage.removeItem(BRANCHES_KEY);
      window.FT.branches=getBranchesFallback();
      redraw();
      toast("Reset ✅");
      render();
    });

    p._refresh=render;
    // Live sync: if a clan head is renamed, update the list without requiring Reset.
    try{
      if(!buildColorsPanel._wired){
        buildColorsPanel._wired = true;
        window.addEventListener("ft:people", ()=>{
          const active = document.querySelector('.set-panel[data-panel="colors"]');
          if(active && typeof active._refresh==="function") active._refresh();
        });
      }
    }catch(e){}
    render();
    return p;
  }

  function buildBackupPanel(){
    const p=document.createElement("div");
    p.className="set-panel hidden";
    p.dataset.panel="backup";
    p.innerHTML=`
      <div class="set-box">
        <h3>Backup / Import-Export</h3>
        <div class="set-note">Export / Import ամբողջ տվյալները (Users + Branches + People)</div>

        <div class="set-box" style="margin-top:12px">
          <h3>Auto-backup</h3>
          <div id="ab-info" class="set-note">Auto-backup: —</div>
          <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
            <button id="btnRestoreAuto" class="btn primary">Restore last auto-backup</button>
          </div>
        </div>

        <div class="set-box" style="margin-top:12px">
          <h3>Reset</h3>
          <div class="set-note">Սա կջնջի ամբողջ տվյալները այս բրաուզերում։</div>
          <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
            <button id="btnResetAll" class="btn danger">Reset / Delete all data</button>
          </div>
        </div>

        <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
          <button id="set-export" class="btn primary">Export backup</button>
        </div>

        <div style="margin-top:12px; display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <input id="set-import-file" class="inp" type="file" accept="application/json">
          <button id="set-import" class="btn danger">Import backup</button>
        </div>

        <div class="toggle-row" style="margin-top:10px; justify-content:space-between; align-items:center;">
  <div class="ft-switch-row" style="flex:1; margin-right:10px;">
    <div class="ft-switch-text">
      <div class="ft-switch-title">Session</div>
      <div class="ft-switch-sub">Keep session (չդուրս գա login-ից)</div>
    </div>
    <label class="ft-switch">
      <input id="keepSession" type="checkbox">
      <span class="ft-slider"></span>
    </label>
  </div>
  <span id="impStatus" class="pill">—</span>
</div>

        <div class="set-note" style="margin-top:8px;">
          ⚠️ Import-ը կփոխարինի ներկա տվյալները
        </div>
      </div>
    `;
    return p;
  }

  function wireAutoBackupUI(panel){
    const info = panel.querySelector("#ab-info");
    const btnRestore = panel.querySelector("#btnRestoreAuto");

    function refreshInfo(){
      try{
        const has = !!localStorage.getItem("ft_autobackup_v1");
        const t = localStorage.getItem("ft_autobackup_time");
        const c = JSON.parse(localStorage.getItem("ft_autobackup_counts") || "null");
        if(info){
          info.textContent = has
            ? `Auto-backup: ${t || "—"} | people=${c?.people ?? "?"}, branches=${c?.branches ?? "?"}, users=${c?.users ?? "?"}`
            : "Auto-backup: չկա";
        }
      }catch{
        if(info) info.textContent = "Auto-backup: error";
      }
    }

    btnRestore?.addEventListener("click", ()=>{
      const raw = localStorage.getItem("ft_autobackup_v1");
      if(!raw) return toast("Auto-backup չկա");

      if(!confirm("Վերականգնե՞լ վերջին auto-backup-ը։ Ներկա տվյալները կփոխարինվեն։")) return;

      try{
        const obj = JSON.parse(raw);
        if(!obj?.data) throw new Error("Invalid auto-backup");

        localStorage.setItem(USERS_KEY, JSON.stringify(Array.isArray(obj.data.users)?obj.data.users:[]));
        localStorage.setItem(BRANCHES_KEY, JSON.stringify(Array.isArray(obj.data.branches)?obj.data.branches:[]));
        localStorage.setItem(PEOPLE_KEY, JSON.stringify(Array.isArray(obj.data.people)?obj.data.people:[]));

        localStorage.removeItem(SESSION_KEY);

        toast("Restored from auto-backup");
        setTimeout(()=>location.reload(), 300);
      }catch(e){
        console.error(e);
        alert(e.message || e);
      }
    });

    refreshInfo();
  }

  function wireResetUI(panel){
    const btn = panel.querySelector("#btnResetAll");
    btn?.addEventListener("click", ()=>{
      const ok = confirm("Վստա՞հ ես։ Սա կջնջի ամբողջ բազան (people/branches/users/session)։");
      if(!ok) return;

      // Hard reset for the whole app (so user doesn't need to clear site data in browser)
      // Remove ALL keys that belong to Tohmatsar (ft_*), including gate/demo flags.
      try{
        const keys=[];
        for(let i=0;i<localStorage.length;i++){
          const k = localStorage.key(i);
          if(!k) continue;
          if(k.startsWith("ft_")) keys.push(k);
        }
        keys.forEach(k=>{ try{ localStorage.removeItem(k); }catch{} });
      }catch{
        // fallback
        [
          PEOPLE_KEY, BRANCHES_KEY, USERS_KEY, SESSION_KEY,
          "ft_gate_unlocked_v1","ft_onboard_done_v1","ft_demo_mode_v1","ft_gate_pin_label_v1",
          "ft_autobackup_v1","ft_autobackup_time","ft_autobackup_counts"
        ].forEach(k=>{ try{ localStorage.removeItem(k); }catch{} });
      }

      try{ sessionStorage.clear(); }catch{}

      toast("Reset ✅");
      // Force user back to Gate so they can start Setup from zero
      setTimeout(()=>{ location.href = "/gen/index.html"; }, 250);
    });
  }

  function wireBackup(pBackup){
    if(!pBackup || pBackup.dataset.wired==="1") return;
    pBackup.dataset.wired="1";

    const btnExport = pBackup.querySelector("#set-export");
    const fileInp   = pBackup.querySelector("#set-import-file");
    const btnImport = pBackup.querySelector("#set-import");
    const keep      = pBackup.querySelector("#keepSession");
    const status    = pBackup.querySelector("#impStatus");

    const jget = (k,f)=>jparse(localStorage.getItem(k), f);

    function setStatus(txt){
      if(status) status.textContent = txt;
    }

    function buildBackupObject(){
  const users = jget(USERS_KEY, []);
  const branches = jget(BRANCHES_KEY, []);
  const people = jget(PEOPLE_KEY, []);

  // Export UI prefs so mobile/desktop keep same config after restore
  const prefs = {};
  ["ft_mobile_showClock_v2", "ft_mobile_showTitle_v2", "ft_ui_animations_v1", "ft_ui_showLegend_v1", "ft_mobile_admin_autologin_v1"].forEach((k)=>{
    const v = localStorage.getItem(k);
    if(v !== null && v !== undefined) prefs[k] = v;
  });

  return {
    meta:{ app:"tohmatsar-local", version:1, exportedAt:new Date().toISOString() },
    data:{ users, branches, people, prefs }
  };
}

    function exportBackup(){
      const backup = buildBackupObject();
      const json = JSON.stringify(backup, null, 2);
      const blob = new Blob([json], {type:"application/json"});

      const a=document.createElement("a");
      const ts=backup.meta.exportedAt.replace(/[:.]/g,"-");
      a.href=URL.createObjectURL(blob);
      a.download=`tohmatsar-backup-v${backup.meta.version}-${ts}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),500);

      toast(`Export OK • people=${backup.data.people.length}, branches=${backup.data.branches.length}, users=${backup.data.users.length}`);
      setStatus("Exported");
    }

    async function importBackup(file, {keepSession=false}={}){
      if(!file) throw new Error("No file selected");

      const text = await file.text();
      const obj = jparse(text, null);

      if(!obj || !obj.meta || !obj.data) throw new Error("Invalid backup format");
      if(obj.meta.app && obj.meta.app !== "tohmatsar-local") throw new Error("Wrong backup app");
      if(obj.meta.version !== 1) throw new Error(`Backup version mismatch (found v${obj.meta.version}, need v1)`);

      const users    = Array.isArray(obj.data.users)    ? obj.data.users    : [];
      const branches = Array.isArray(obj.data.branches) ? obj.data.branches : [];
      const people   = Array.isArray(obj.data.people)   ? obj.data.people   : [];

      jstore(USERS_KEY, users);
      jstore(BRANCHES_KEY, branches);
      jstore(PEOPLE_KEY, people);

      if(!keepSession){
        localStorage.removeItem(SESSION_KEY);
      }

      return { users: users.length, branches: branches.length, people: people.length };
    }

    setStatus("Ready");

    btnExport?.addEventListener("click", ()=>{
      try{ exportBackup(); }
      catch(e){ console.error(e); alert(e.message||e); }
    });

    btnImport?.addEventListener("click", async ()=>{
      const file = fileInp?.files?.[0];
      if(!file) return toast("Ընտրիր backup .json ֆայլը");

      setStatus("Importing...");
      try{
        const r = await importBackup(file, { keepSession: !!keep?.checked });
        toast(`Import OK • people=${r.people}, branches=${r.branches}, users=${r.users}`);
        setStatus("OK");
        setTimeout(()=>location.reload(), 350);
      }catch(e){
        console.error(e);
        setStatus("Error");
        alert(e.message || e);
      }finally{
        if(fileInp) fileInp.value="";
      }
    });
  }

  function buildHelpPanel(){
    const p=document.createElement("div");
    p.className="set-panel hidden";
    p.dataset.panel="help";
    p.innerHTML=`
      <div class="set-box">
        <h3>Օգնություն</h3>
        <div class="set-note">Տոհմածառ — private access, offline-first ընտանեկան արխիվ (localStorage + JSON backup)։</div>

        <div style="display:grid; gap:12px; margin-top:10px;">
          <div class="set-note" style="font-weight:700; opacity:.95;">Արագ սկսում</div>
          <ul style="margin:0; padding-left:18px; line-height:1.6;">
            <li><b>Backup → Export</b>՝ պահեք ամբողջ բազան մեկ JSON ֆայլով։</li>
            <li><b>Backup → Import</b>՝ մաքրում է հինը և վերականգնում է ամբողջը։ PC ↔ Mobile համատեղելի է։</li>
            <li><b>Colors</b>՝ փոխեք ֆոնի/ճյուղերի գույները և անիմացիաների preset-ները։</li>
          </ul>

          <div class="set-note" style="font-weight:700; opacity:.95;">Դերեր</div>
          <ul style="margin:0; padding-left:18px; line-height:1.6;">
            <li><b>Guest</b>՝ միայն դիտում</li>
            <li><b>Admin</b>՝ լիարժեք կառավարում (ավելացնել/խմբագրել/ջնջել, users, colors, backup)</li>
            <li><b>Operator</b>՝ կարող է կառավարել միայն իր թույլատրված clan-ը</li>
          </ul>

          <div class="set-note" style="font-weight:700; opacity:.95;">Mobile օգտագործում</div>
          <ul style="margin:0; padding-left:18px; line-height:1.6;">
            <li>Mobile-ում աշխատում է <b>Focus Tree</b>՝ մեծ տոհմերի համար արագ։</li>
            <li>Մատով քաշիր՝ <b>Pan</b>, երկու մատով՝ <b>Zoom</b>։</li>
            <li>Menu → <b>Admin</b>՝ կբացի <b>＋/−</b> արագ ավելացնելու/ջնջելու համար։</li>
          </ul>

          <div class="set-note" style="font-weight:700; opacity:.95;">Ինչ նոր է (v9.7)</div>
          <ul style="margin:0; padding-left:18px; line-height:1.6;">
            <li>Mobile Focus Tree + search disambiguation (նույն անունների համար «հայրի անունը»)։</li>
            <li>Admin Quick Add/Delete (mobile modal + confirm)։</li>
            <li>Pan/Zoom և Menu/overlay կայունացում՝ Android/Chrome բագերի փակմամբ։</li>
          </ul>

          <div class="set-note" style="opacity:.9;">Եթե խնդիր կա՝ փորձեք Refresh կամ Backup-ից Import անել վերջին export-ը։</div>
        </div>
      </div>
`;
    return p;
  }

  function buildAuthorPanel(){
    const p=document.createElement("div");
    p.className="set-panel hidden";
    p.dataset.panel="author";
    p.innerHTML=`
      <div class="set-box">
        <h3>Հեղինակ</h3>
        <div style="line-height:1.7;">
          Ես՝ <b>Սիփան Դանիելյանը</b> (<b>RoyalArm</b>), հանդիսանում եմ «Տոհմածառ» համակարգի հեղինակը և մշակողը։
          Նախագծի նպատակը՝ պահել ընտանիքի պատմությունը սերունդ առ սերունդ՝ անվտանգ, պարզ և տեսողական “ծառի” տեսքով։
        </div>

        <hr class="sep" style="margin:12px 0;">

        <div class="set-note" style="font-weight:700; opacity:.95;">Գաղտնիություն</div>
        <ul style="margin:0; padding-left:18px; line-height:1.6;">
          <li>Կայքը չի պահպանում տվյալներ սերվերում։</li>
          <li>Տվյալները պահվում են միայն ձեր սարքում (localStorage)։</li>
          <li>Խորհուրդ է տրվում պարբերաբար անել Export և պահել backup-ը անվտանգ տեղում։</li>
        </ul>

        <hr class="sep" style="margin:12px 0;">

        <div class="set-note" style="font-weight:700; opacity:.95;">Կապ</div>
        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:8px;">
          <a class="btn" href="tel:+37491733633">📞 091 733 633</a>
        </div>

        <hr class="sep" style="margin:12px 0;">

        <div class="set-note" style="font-weight:700; opacity:.95;">© Հեղինակային իրավունք</div>
        <div style="line-height:1.7;">
          «Տոհմածառ»-ը հեղինակային նախագիծ է (All rights reserved)։
          Արգելվում է կայքի ամբողջական կամ մասնակի կրկնօրինակումը կամ տարածումը՝ առանց հեղինակի գրավոր թույլտվության։
        </div>
      </div>
`;
    return p;
  }

  function buildPrefsPanel(){
    const p=document.createElement("div");
    p.className="set-panel hidden";
    p.dataset.panel="settings";
    p.innerHTML=`
      <div class="set-box">
        <h3>Settings</h3>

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
              <div class="ft-switch-title">Ձախ ցուցակ</div>
              <div class="ft-switch-sub">Ցուցադրել ձախ մարդկանց ցուցակը</div>
            </div>
            <label class="ft-switch">
              <input id="pref-show-legend" type="checkbox">
              <span class="ft-slider"></span>
              
            </label>
          </div>
        </div>

          <div class="set-note" style="margin-top:2px;">
            Փոփոխությունները պահվում են localStorage-ում և ուժի մեջ են անմիջապես։
          </div>
        </div>
      </div>
    `;

    const ckClock = p.querySelector("#pref-show-clock");
    const ckLegend= p.querySelector("#pref-show-legend");

    function sync(){
      try{
        const showClock = (window.FTDesktopUI?.getShowClock ? window.FTDesktopUI.getShowClock() : (window.FTMobileUI?.getShowClock ? window.FTMobileUI.getShowClock() : (localStorage.getItem("ft_mobile_showClock")!=="0")));
        if(ckClock) ckClock.checked = !!showClock;
      }catch(e){}
      try{
        const showLegend = window.FTUI?.getShowLegend ? window.FTUI.getShowLegend() : (localStorage.getItem("ft_ui_showLegend")!=="0");
        if(ckLegend) ckLegend.checked = !!showLegend;
      }catch(e){}
    }

    ckClock?.addEventListener("change", ()=>{
  const on = !!ckClock.checked;
  if(window.FTMobileUI?.setShowClock) window.FTMobileUI.setShowClock(on);
  else localStorage.setItem("ft_mobile_showClock", on ? "1":"0");
  if(window.FTDesktopUI?.setShowClock) window.FTDesktopUI.setShowClock(on);
  else {
    const el = document.getElementById("title-clock");
    if(el) el.style.display = on ? "" : "none";
  }
});

    ckLegend?.addEventListener("change", ()=>{
      const on = !!ckLegend.checked;
      if(window.FTUI?.setShowLegend) window.FTUI.setShowLegend(on);
      else {
        localStorage.setItem("ft_ui_showLegend", on ? "1":"0");
        const el = document.getElementById("legend");
        if(el) el.style.display = on ? "" : "none";
      }
    });

    p._refresh = sync;
    sync();
    return p;
  }


  function boot(){
    const s=getSession();
    if(!s || s.role!=="admin") return;

    const modal =
      document.getElementById("settingsModal") ||
      document.getElementById("usersModal") ||
      document.getElementById("settings");
    if(!modal) return;

    const card=modal.querySelector(".modal-card");
    if(!card) return;

    if(card.dataset.settingsReady==="1") return;
    card.dataset.settingsReady="1";

    const title=card.querySelector(".modal-title");
    if(title) title.textContent="Կարգավորումներ (Admin)";

    const sub=card.querySelector(".modal-sub");
    if(sub) sub.textContent="Security / Users / Colors / Backup / Help / Author";

    const usersBlock=card.querySelector(".grid.one");
    const actionsBlock=card.querySelector(".actions");

    const wrap=document.createElement("div");
    wrap.className="set-wrap";

    const tabs=document.createElement("div");
    tabs.className="set-tabs";
    tabs.innerHTML=`
      <button class="set-tab active" data-tab="security">Security</button>
      <button class="set-tab" data-tab="users">Users</button>
      <button class="set-tab" data-tab="colors">Colors</button>
      <button class="set-tab" data-tab="settings">Settings</button>
      <button class="set-tab" data-tab="backup">Backup</button>
      <button class="set-tab" data-tab="help">Help</button>
      <button class="set-tab" data-tab="author">Author</button>
`;

    const panels=document.createElement("div");
    panels.className="set-panels";

    const pSecurity=buildSecurityPanel();

    const pUsers=document.createElement("div");
    pUsers.className="set-panel hidden";
    pUsers.dataset.panel="users";
    if(usersBlock) pUsers.appendChild(usersBlock);

    const pColors=buildColorsPanel();
    const pBackup=buildBackupPanel();
    const pHelp=buildHelpPanel();
    const pAuthor=buildAuthorPanel();
    const pPrefs=buildPrefsPanel();

    panels.appendChild(pSecurity);
    panels.appendChild(pUsers);
    panels.appendChild(pColors);
    panels.appendChild(pBackup);
    panels.appendChild(pHelp);
    panels.appendChild(pAuthor);
    panels.appendChild(pPrefs);

    wireBackup(pBackup);
    wireAutoBackupUI(pBackup);
    wireResetUI(pBackup);

    wrap.appendChild(tabs);
    wrap.appendChild(panels);

    if(actionsBlock) card.insertBefore(wrap, actionsBlock);
    else card.appendChild(wrap);

    removeLegacyBlocks(card, wrap);
    ensureArchiveBtn(card);
    refreshUsersList();

    tabs.addEventListener("click",(e)=>{
      const b=e.target.closest(".set-tab");
      if(!b) return;
      const tab=b.dataset.tab;

      tabs.querySelectorAll(".set-tab").forEach(x=>x.classList.toggle("active", x===b));
      panels.querySelectorAll(".set-panel").forEach(p=>p.classList.toggle("hidden", p.dataset.panel!==tab));

      if(tab==="users") refreshUsersList();
      if(tab==="colors" && typeof pColors._refresh==="function") pColors._refresh();
      if(tab==="prefs" && typeof pPrefs._refresh==="function") pPrefs._refresh();
    });
  }

  window.FTSettingsUI = { boot };

  if(document.readyState!=="loading") boot();
  else document.addEventListener("DOMContentLoaded", boot, {once:true});

  window.addEventListener("ft:session", ()=> {
    boot();
    refreshUsersList();
  });
})();
