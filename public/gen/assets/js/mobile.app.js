/* assets/js/mobile.app.js
   Mobile-only lightweight UI for Tohmatsar.
   - Focus Tree renderer (focused person + 1 generation)
   - Bottom navigation (Home/Search/Backup/Menu)
   - Drawer (menu) closes on dim click
   - Preferences stored in localStorage (clock, anim, legend, background)
   - Search list that can disambiguate same names by showing parent name

   IMPORTANT:
   This file is intentionally independent from the desktop boot pipeline.
*/
(function(){
  'use strict';

  const $  = (s, r=document)=>r.querySelector(s);
  const $$ = (s, r=document)=>Array.from(r.querySelectorAll(s));

  window.FTMobileUI = window.FTMobileUI || {};

  const K = window.FTKinship;
  const tr = (k, ...a) => (window.FTI18N?.t ? window.FTI18N.t(k, ...a) : k);
  let activeLineageKey = null; // strict mobile lineage filter
  let shareScopeTarget = null; // { key, name } | null

  const LS = {
    PEOPLE: 'ft_people_v1',
    FOCUS:  'ft_mobile_focus_id_v1',
    VIEW:   'ft_mobile_view_v1',
    ANIM: 'ft_ui_animations_v1',
    // clock is always shown on mobile now (no toggle)
    BG_MODE: 'ft_mobile_bg_mode_v1',
    BG_ANIM: 'ft_mobile_bg_anim_v1',
    COLOR_ROOT: 'ft_mobile_color_root_v1',
    COLOR_CHILD: 'ft_mobile_color_child_v1',
  };

  function escH(s){
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  }

  function getSession(){
    return jparse(sessionStorage.getItem('ft_session_v1'), null);
  }

  function isMobileOwner(){
    const s = getSession();
    return Boolean(s && s.id !== 'share' && s.accessType !== 'collaborator' && s.role !== 'viewer' && !s.accessRole);
  }

  function isTreeMode(m){
    const view = m ?? getMobileView();
    return view === 'roots' || view === 'fan';
  }

  function canMobileEdit(person){
    const s = getSession();
    if(!s) return false;
    if(s.role === 'viewer' || s.shareMode === 'view' || s.accessRole === 'view') return false;
    const allowed = Array.isArray(s.allowedClans) ? s.allowedClans : [];
    const scoped = Boolean(s.scopeClan) && !allowed.includes('*');
    if(!person) return !scoped || allowed.length > 0;
    if(!scoped && (s.role === 'admin' || s.role === 'user')) return true;
    return Boolean(person?.clan && (allowed.includes('*') || allowed.includes(person.clan)));
  }

  function isAdminOn(person){
    return person ? canMobileEdit(person) : canMobileEdit(null);
  }

  function toast(msg){

    try{
      const ib = document.getElementById('mInfobar');
      if(ib){
        ib.textContent = String(msg ?? '');
        ib.classList.add('is-pulse');
        ib.classList.add('is-show');
        clearTimeout(toast._hide);
        toast._hide = setTimeout(()=>{ try{ ib.classList.remove('is-show'); ib.textContent=''; }catch(e){} }, 2400);

        clearTimeout(toast._ib);
        toast._ib = setTimeout(()=>ib.classList.remove('is-pulse'), 650);
      }
    }catch(e){}

  }

  function jparse(s, fallback){ try{return JSON.parse(s);}catch{ return fallback; } }
  function readBool(key, def=true){
    const v = localStorage.getItem(key);
    if(v===null) return def;
    return v==='1' || v==='true';
  }
  function writeBool(key, on){ try{ localStorage.setItem(key, on ? '1':'0'); }catch{} }

  // ----- Account data -----
  function getBranches(){
    const list = jparse(sessionStorage.getItem('ft_branches_v1'), []);
    return Array.isArray(list) ? list : (window.FT?.branches || []);
  }

  function applyMobileLang(lang){
    const safeLang = (lang === 'en' || lang === 'ru') ? lang : 'hy';
    document.documentElement.lang = safeLang;
    try { localStorage.setItem('ft_lang_v1', safeLang); } catch {}
    document.querySelectorAll('[data-gen-i18n]').forEach(el=>{
      const k = el.getAttribute('data-gen-i18n');
      if(k && window.FTI18N) el.textContent = window.FTI18N.t(k);
    });
    const sel = $('#mLangSelect');
    if(sel) sel.value = safeLang;
    const ac = $('#mLnAutoCreate');
    if(ac) ac.textContent = '+ ' + tr('lineageAutoCreate');
    const as = $('#mLnAutoSurnames');
    if(as) as.textContent = tr('lineageAutoSurnames');
    renderMobileLineageDrawer();
    renderActiveTree({ keepTransform: true });
  }

  function getActiveScopedTree(people){
    if(!activeLineageKey) return null;
    const branches = getBranches();
    const rootId = localStorage.getItem('ft_root_id_v1') || null;
    const scoped = K.filterPeopleByLineage(people, branches, rootId, activeLineageKey);
    if(!scoped || !scoped.people.length){
      activeLineageKey = null;
      return null;
    }
    return scoped;
  }

  function syncMobileLineageChip(scoped){
    const chip = $('#mLineageChip');
    if(!chip) return;
    if(!scoped){ chip.hidden = true; return; }
    chip.hidden = false;
    chip.querySelector('.m-lc-dot').style.background = scoped.color || '#55C9A5';
    chip.querySelector('.m-lc-text').textContent = `${scoped.name} · ${scoped.people.length}`;
  }

  function openMobileShare(clanKey, clanName){
    if(!isAdminOn()) { toast('Նախ մուտք գործեք։'); return; }
    shareScopeTarget = clanKey ? { key: clanKey, name: clanName || clanKey } : null;
    const m = $('#mShareModal');
    if(!m) return;
    $('#mShareTitle').textContent = tr('mShareTitle');
    $('#mShareScopeName').textContent = shareScopeTarget
      ? `${tr('shareScopeLabel')}: ${shareScopeTarget.name}`
      : `${tr('shareScopeLabel')}: ${tr('shareScopeAll')}`;
    $('#mShareLabel').value = shareScopeTarget ? shareScopeTarget.name : '';
    $('#mShareUrl').value = '';
    $('#mShareResult').hidden = true;
    openDrawer(false);
    setOverlay(m, true);
    document.body.classList.add('m-modal-open');
  }

  function closeMobileShare(){
    const m = $('#mShareModal');
    if(!m) return;
    setOverlay(m, false);
    document.body.classList.remove('m-modal-open');
  }

  async function submitMobileShare(){
    const label = ($('#mShareLabel').value || '').trim();
    if(!label) return toast(tr('shareLabelRequired'));
    const mode = $('#mShareMode').value === 'edit' ? 'edit' : 'view';
    const days = Number($('#mShareDays').value);
    const btn = $('#mShareCreate');
    btn.disabled = true;
    try{
      const payload = { action: 'create', label, mode, days };
      if(shareScopeTarget?.key){
        payload.scopeClan = shareScopeTarget.key;
        payload.scopeName = shareScopeTarget.name;
      }
      const res = await fetch('/api/gen/share', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(()=>({}));
      if(!res.ok || !data?.ok || !data?.url){
        return toast(data?.error || tr('shareErrGeneric'));
      }
      $('#mShareUrl').value = data.url;
      $('#mShareResult').hidden = false;
      toast(tr('shareCreatedTitle'));
    }catch{
      toast(tr('shareErrGeneric'));
    }finally{
      btn.disabled = false;
    }
  }

  function renderMobileLineageDrawer(){
    const editLineage = canMobileEdit(null);
    for(const btn of $$('#mLnAutoCreate, #mLnAutoSurnames')) btn.hidden = !editLineage || !isMobileOwner();
    const pillsWrap = $('#mLineagePills');
    const listWrap = $('#mLineageList');
    const patEl = $('#mLineagePatriarch');
    if(!pillsWrap || !listWrap) return;

    const people = getPeople();
    const branches = getBranches();
    const savedRoot = localStorage.getItem('ft_root_id_v1') || null;
    const stats = K.computeTreeStats(people, branches, savedRoot);
    if(patEl){
      patEl.textContent = stats.patriarch
        ? `${tr('lineagePatriarch')}: ${K.getFullName(stats.patriarch)}`
        : tr('lineageNoPatriarch');
    }

    pillsWrap.replaceChildren();
    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'm-ln-pill' + (!activeLineageKey ? ' is-active' : '');
    allBtn.textContent = `${tr('mAllTree')} (${stats.total})`;
    allBtn.addEventListener('click', ()=>{
      activeLineageKey = null;
      resetView();
      RVIEW.manual = false;
      renderMobileLineageDrawer();
      renderActiveTree({ resetRadial: true });
      openDrawer(false);
    });
    pillsWrap.appendChild(allBtn);

    listWrap.replaceChildren();
    for(const b of stats.branches){
      const isAct = activeLineageKey && (activeLineageKey === b.key || activeLineageKey === String(b.founderId));
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'm-ln-pill' + (isAct ? ' is-active' : '');
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.background = b.color || '#55C9A5';
      pill.append(dot, document.createTextNode(`${b.name} (${b.total})`));
      pill.addEventListener('click', ()=>{
        activeLineageKey = b.key;
        if(b.founderId) try{ localStorage.setItem(LS.FOCUS, String(b.founderId)); }catch{}
        resetView();
        RVIEW.manual = false;
        renderMobileLineageDrawer();
        renderActiveTree({ resetRadial: true });
        openDrawer(false);
      });
      pillsWrap.appendChild(pill);

      const item = document.createElement('div');
      item.className = 'm-ln-item';
      item.style.setProperty('--ln-c', b.color || '#55C9A5');
      const top = document.createElement('div');
      top.className = 'm-ln-item-top';
      const title = document.createElement('strong');
      title.textContent = b.name;
      const cnt = document.createElement('span');
      cnt.className = 'm-ln-item-stats';
      cnt.textContent = `${b.total} · ${b.male}${tr('maleShort')}/${b.female}${tr('femaleShort')} · ${b.generations}${tr('genLabelShort')}`;
      top.append(title, cnt);

      const editRow = document.createElement('div');
      editRow.className = 'm-ln-item-edit';
      const nameInp = document.createElement('input');
      nameInp.type = 'text';
      nameInp.maxLength = 120;
      nameInp.value = b.name;
      nameInp.placeholder = tr('lineageNameLabel');
      const surInp = document.createElement('input');
      surInp.type = 'text';
      surInp.maxLength = 80;
      surInp.value = b.surname || '';
      surInp.placeholder = tr('lineageSurnamePlaceholder');
      const colInp = document.createElement('input');
      colInp.type = 'color';
      colInp.value = /^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color : '#55C9A5';
      colInp.setAttribute('aria-label', tr('lineageColorLabel'));
      editRow.append(nameInp, surInp, colInp);

      const btns = document.createElement('div');
      btns.className = 'm-ln-item-btns';
      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'primary';
      saveBtn.textContent = tr('save');
      saveBtn.addEventListener('click', ()=>{
        const nextBranches = getBranches().map(x=>({...x}));
        const idx = nextBranches.findIndex(x => String(x.clan) === String(b.key));
        const nm = nameInp.value.trim() || b.key;
        const sr = surInp.value.trim();
        const entry = {
          ...(idx >= 0 ? nextBranches[idx] : { clan: b.key, founderId: b.founderId }),
          clan: b.key,
          name: nm,
          customName: true,
          color: colInp.value,
          customColor: true,
          surname: sr,
          autoSurname: Boolean(sr),
        };
        if(idx >= 0) nextBranches[idx] = entry;
        else nextBranches.push(entry);
        if(!setPeople(getPeople(), nextBranches)) return;
        notifySave(tr('lineageSaved'));
        renderMobileLineageDrawer();
        renderActiveTree({ keepTransform: true });
      });

      const shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.textContent = tr('lineageShareBtn');
      shareBtn.addEventListener('click', ()=>openMobileShare(b.key, nameInp.value.trim() || b.name));

      saveBtn.hidden = !editLineage;
      editRow.hidden = !editLineage;
      colInp.disabled = !editLineage;
      shareBtn.hidden = !isMobileOwner();
      btns.append(saveBtn, shareBtn);
      item.append(top, editRow, btns);
      listWrap.appendChild(item);
    }
  }

  function getPeople(){
    const list = jparse(sessionStorage.getItem(LS.PEOPLE), []);
    return Array.isArray(list) ? K.fillSurnames(list.filter(Boolean)) : [];
  }

  function getRootId(people, graph = K.buildGraph(people)){
    const root = K.pickPatriarch(graph, localStorage.getItem('ft_root_id_v1'));
    return root ? String(root.id) : null;
  }

  // ----- Clock -----
  function tickClock(){
    const el = document.querySelector('[data-ft="mobile-time"]');
    if(!el) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2,'0');
    const mm = String(now.getMinutes()).padStart(2,'0');
    el.textContent = `${hh}:${mm}`;
  }


  // ----- Preferences (UI) -----
  function applyPrefs(){
    const animOn = readBool(LS.ANIM, true);
    document.documentElement.classList.toggle('no-anim', !animOn);

    // background
    const mode = background?.choice || 'auto';
    const anim = (localStorage.getItem(LS.BG_ANIM) || 'off').toLowerCase();
    document.body.classList.remove('bg-dark','bg-light','bg-anim1','bg-anim2');
    document.body.classList.add(window.FTDaylight.light(mode) ? 'bg-light' : 'bg-dark');
    if(anim==='anim1') document.body.classList.add('bg-anim1');
    if(anim==='anim2') document.body.classList.add('bg-anim2');

    // colors
    const cRoot = (localStorage.getItem(LS.COLOR_ROOT) || '#7dd3fc').trim();
    const cChild = (localStorage.getItem(LS.COLOR_CHILD) || '#c4b5fd').trim();
    document.documentElement.style.setProperty('--m-root', cRoot);
    document.documentElement.style.setProperty('--m-child', cChild);


    // sync segmented controls
    const modeSeg = document.querySelector('[data-bg-mode]');
    if(modeSeg){
      modeSeg.querySelectorAll('button[data-mode]').forEach(btn=>{
        btn.classList.toggle('is-active', (btn.getAttribute('data-mode')||'dark').toLowerCase() === mode);
      });
    }
    const animSeg = document.querySelector('[data-bg-anim]');
    if(animSeg){
      animSeg.querySelectorAll('button[data-anim]').forEach(btn=>{
        btn.classList.toggle('is-active', (btn.getAttribute('data-anim')||'off').toLowerCase() === (['off','anim1','anim2'].includes(anim)?anim:'off'));
      });
    }
  }

  function initSwitches(){
    const map = {
      ft_pref_anim: LS.ANIM,
    };
    $$('.m-switch[data-pref]').forEach(sw=>{
      const raw = sw.getAttribute('data-pref') || '';
      const key = map[raw] || raw;
      const def = (sw.getAttribute('data-default') || '1') !== '0';
      const on = readBool(key, def);
      sw.classList.toggle('is-on', on);
      sw.setAttribute('aria-checked', on ? 'true' : 'false');
      sw.addEventListener('click', ()=>{
        const next = !readBool(key, def);
        writeBool(key, next);
        sw.classList.toggle('is-on', next);
        sw.setAttribute('aria-checked', next ? 'true' : 'false');
        applyPrefs();
        try{ renderActiveTree({ keepTransform: true }); }catch{}
      });
    });
  }

  function initColorPickers(){
    $$('.m-color[data-color]').forEach(inp=>{
      const kind = (inp.getAttribute('data-color')||'').toLowerCase();
      const key = kind==='root' ? LS.COLOR_ROOT : LS.COLOR_CHILD;
      const val = localStorage.getItem(key);
      if(val) inp.value = val;
      inp.addEventListener('input', ()=>{
        try{ localStorage.setItem(key, inp.value); }catch{}
        applyPrefs();
        renderActiveTree({ keepTransform: true });
      });
    });
  }

  // ----- Drawer / Search -----
  // Return focus before making an overlay inert or hiding it from assistive technology.
  const openers = new WeakMap();
  function setOverlay(panel, open, fallback = '#mModeBar .is-active'){
    if(!panel || open === panel.classList.contains('is-open')) return;
    if(open){
      const active = document.activeElement;
      if(active && active !== document.body && !panel.contains(active)) openers.set(panel, active);
      panel.inert = false;
      panel.setAttribute('aria-hidden', 'false');
      panel.classList.add('is-open');
      panel.querySelector('button:not([disabled]):not([hidden]), input:not([disabled])')?.focus({preventScroll:true});
      return;
    }
    if(panel.contains(document.activeElement)){
      const opener = openers.get(panel);
      const target = opener?.isConnected && opener.getClientRects().length ? opener : $(fallback);
      target?.focus({preventScroll:true});
      if(panel.contains(document.activeElement)) document.activeElement.blur();
    }
    openers.delete(panel);
    panel.inert = true;
    panel.setAttribute('aria-hidden', 'true');
    panel.classList.remove('is-open');
  }

  function openDrawer(on){
    $('.m-dim')?.classList.toggle('is-open', on);
    setOverlay($('.m-drawer'), on, '.m-nav[data-action="menu"]');
  }

  let searchParent = null;
  function openSearch(on, parentId = null){
    searchParent = on ? parentId : null;
    const sheet = $('#mSearchSheet');
    if(!sheet) return;
    setOverlay(sheet, on, '.m-nav[data-action="search"]');
    if(on){
      const inp = $('#mSearchInput');
      if(inp){ inp.value=''; if (!searchParent) inp.focus(); }
      $('.m-sheet-title').textContent = searchParent ? 'Բոլոր երեխաները' : 'Փնտրել';
      renderSearch('');
    }
  }

  function safeMobilePhotoUrl(raw){
    const s = String(raw || '').trim();
    if(!s || s.length > 240000) return '';
    if(/^data:image\/(?:jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s)) return s;
    if(/^https?:\/\//i.test(s) && s.length <= 2048) return s;
    return '';
  }

  function compressMobilePhoto(file){
    return new Promise((resolve, reject)=>{
      if(!file) return reject(new Error('Ֆայլ ընտրված չէ։'));
      if(!/^image\/(jpeg|png|webp|gif)$/i.test(file.type || '')){
        return reject(new Error('Թույլատրվում են միայն JPG, PNG, WebP կամ GIF նկարներ։'));
      }
      if(file.size > 8 * 1024 * 1024){
        return reject(new Error('Նկարի չափը գերազանցում է 8MB-ը։'));
      }
      const reader = new FileReader();
      reader.onerror = ()=>reject(new Error('Չհաջողվեց կարդալ ֆայլը։'));
      reader.onload = ()=>{
        const img = new Image();
        img.onerror = ()=>reject(new Error('Անվավեր նկարի ֆայլ։'));
        img.onload = ()=>{
          const maxSide = 240;
          const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round((img.width || 1) * scale));
          const h = Math.max(1, Math.round((img.height || 1) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  // ----- Export current database (mobile) -----
function exportBackupMobile(){
  try{
    const DB_KEYS = {
      PEOPLE:   "ft_people_v1",
      BRANCHES: "ft_branches_v1",
    };
    const PREF_KEYS = [
      "ft_mobile_bg_mode_v1",
      "ft_mobile_bg_anim_v1",
      "ft_mobile_color_root_v1",
      "ft_mobile_color_child_v1",
      "ft_ui_animations_v1",
    ];
    const jread = (k, fallback)=>{
      try{
        const v = sessionStorage.getItem(k);
        if(v===null) return fallback;
        return JSON.parse(v);
      }catch(e){
        return fallback;
      }
    };

    const backup = {
      meta: {
        app: "royalarm-gen",
        version: 1,
        exportedAt: new Date().toISOString(),
      },
      data: {
        branches: jread(DB_KEYS.BRANCHES, []),
        people: jread(DB_KEYS.PEOPLE, []),
        prefs: PREF_KEYS.reduce((acc,k)=>{
          const v = localStorage.getItem(k);
          if(v!==null) acc[k]=v;
          return acc;
        }, {}),
      },
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], {type:"application/json"});
    const a = document.createElement("a");
    const ts = new Date().toISOString().replace(/[:.]/g,'-');
    a.download = `royalarm-gen-backup-${ts}.json`;
    a.href = URL.createObjectURL(blob);
    document.body.appendChild(a);
    a.click();
    setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('Պատճենը պատրաստ է։');
  }catch(e){
    toast(e?.message || "Չստացվեց");
  }
}

document.addEventListener('click', (e)=>{
  const btn = e.target && e.target.closest ? e.target.closest('[data-action="export"]') : null;
  if(btn){
    e.preventDefault();
    exportBackupMobile();
  }
}, {passive:false});

// ----- Focus Tree Renderer -----
  let focusTimer;
  function setFocus(id, opts={}){
    clearTimeout(focusTimer);
    if(!id) return;
    if(isTreeMode()){
      const sid = String(id);
      try{ localStorage.setItem(LS.FOCUS, sid); }catch{}
      activeFoldState()?.reveal(sid);
      renderRadialTree({ highlightId: sid, keepTransform: !opts.fit });
      if(opts.fit) fitRadialView();
      else focusRadialPerson(sid);
      return;
    }
    const animate = opts.animate !== false && !document.documentElement.classList.contains('no-anim') && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const prev = localStorage.getItem(LS.FOCUS);
    if(prev === id){
      // ensure centered render
      resetView();
      renderFocusTree();
      return;
    }

    const nodesWrap = $('#mFocusNodes');
    if(animate && nodesWrap){
      // collapse existing nodes toward center
      const wrap = $('#mFocusTree');
      const r = wrap ? wrap.getBoundingClientRect() : null;
      const cx = r ? r.width/2 : 0;
      const cy = r ? Math.max(120, r.height*0.34) : 0;

      nodesWrap.querySelectorAll('.m-node').forEach((n,i)=>{
        const nid = n.dataset.id;
        // keep clicked node visible a bit longer
        if(nid === id){
          n.style.transition = 'transform .22s ease, opacity .22s ease';
          n.style.transform = 'translate(-50%, -50%) scale(1.03)';
          return;
        }
        try{
          const nb = n.getBoundingClientRect();
          const wb = wrap.getBoundingClientRect();
          const nx = (nb.left - wb.left) + nb.width/2;
          const ny = (nb.top  - wb.top)  + nb.height/2;
          const dx = (cx - nx);
          const dy = (cy - ny) + (i%6)*4; // stack slightly
          n.style.transition = 'transform .28s ease, opacity .28s ease';
          n.style.opacity = '0';
          n.style.transform = `translate(-50%, -50%) translate3d(${dx}px, ${dy}px, 0) scale(.86)`;
        }catch{
          n.style.transition = 'transform .28s ease, opacity .28s ease';
          n.style.opacity = '0';
          n.style.transform = 'translate(-50%, -50%) scale(.86)';
        }
      });

      // wait for transition then render new focus
      focusTimer = setTimeout(()=>{
        try{ localStorage.setItem(LS.FOCUS, id); }catch{}
        resetView();
        renderFocusTree({animateIn:true});
      }, 240);
      return;
    }

    try{ localStorage.setItem(LS.FOCUS, id); }catch{}
    resetView();
    renderFocusTree({animateIn:true});
  }

  function getFocusId(people, graph){
    const saved = localStorage.getItem(LS.FOCUS);
    if(saved && graph.byId.has(saved)) return saved;
    const root = getRootId(people, graph);
    if(root) localStorage.setItem(LS.FOCUS, root);
    return root;
  }

  function clearFocusTree(){
    const nodes = $('#mFocusNodes');
    const lines = $('#mFocusLines');
    if(nodes) nodes.innerHTML = '';
    if(lines) lines.innerHTML = '';
  }

  // ----- Pan / Zoom (touch) -----
  const VIEW = { x: 0, y: 0, scale: 1 };
  function applyView(){
    const nodesWrap = $('#mFocusNodes');
    const linesSvg = $('#mFocusLines');
    if(!nodesWrap || !linesSvg) return;
    const t = `translate(${VIEW.x}px, ${VIEW.y}px) scale(${VIEW.scale})`;
    nodesWrap.style.transform = t;
    nodesWrap.style.transformOrigin = '0 0';
    linesSvg.style.transform = t;
    linesSvg.style.transformOrigin = '0 0';
  }

  function resetView(){
    Object.assign(VIEW, {x:0,y:0,scale:1,manual:false});
    applyView();
  }

  function initPanZoom(){
    const wrap = $('#mFocusTree');
    const pointers = new Map();
    let start, drag;
    const point = e => {
      const rect = wrap.getBoundingClientRect();
      return {x:e.clientX-rect.left, y:e.clientY-rect.top};
    };
    function center(){
      const [a,b] = pointers.values();
      if(!b) return a;
      return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(b.x-a.x,b.y-a.y)};
    }
    function move(from,to,factor){
      VIEW.manual = true;
      const scale = Math.max(.3,Math.min(2.5,VIEW.scale*factor));
      VIEW.x = to.x - (from.x-VIEW.x)*scale/VIEW.scale;
      VIEW.y = to.y - (from.y-VIEW.y)*scale/VIEW.scale;
      VIEW.scale = scale;
      applyView();
    }
    wrap.addEventListener('pointerdown', e=>{
      if(e.button !== 0 || e.target.closest('.m-controls, .m-bubble')) return;
      if(!pointers.size){ start = point(e); drag = false; }
      else drag = true;
      pointers.set(e.pointerId,point(e));
      // Keep native click targeting for taps on relatives.
      (e.target.closest('.m-node') || wrap).setPointerCapture(e.pointerId);
    });
    wrap.addEventListener('pointermove', e=>{
      if(!pointers.has(e.pointerId)) return;
      const before = center(), p = point(e);
      if(!drag && Math.hypot(p.x-start.x,p.y-start.y)<8) return;
      drag = true;
      pointers.set(e.pointerId,p);
      const after = center();
      move(before,after,before.d ? after.d/before.d : 1);
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture']){
      wrap.addEventListener(event,e=>pointers.delete(e.pointerId));
    }
    wrap.addEventListener('click',e=>{
      if(drag && e.detail && !e.target.closest('.m-controls, .m-bubble')) e.stopPropagation();
    },true);
    wrap.addEventListener('wheel',e=>{
      e.preventDefault();
      move(point(e),point(e),Math.exp(-.001*e.deltaY));
    },{passive:false});
  }

  function elNode(person, width, {focus=false,relation=''}={}){
    const id = String(person.id);
    const el = document.createElement(focus ? 'div' : 'button');
    el.className = 'm-node ' + (focus ? 'is-focus' : 'is-child');
    el.dataset.id = id;
    el.style.width = width+'px';
    let holdTimer = null;
    let holdStart = null;
    let longPressed = false;
    const clearHold = () => {
      if(holdTimer){ clearTimeout(holdTimer); holdTimer = null; }
      holdStart = null;
    };
    const triggerSheet = () => {
      clearHold();
      longPressed = true;
      try{ navigator.vibrate?.(18); }catch{}
      openMobilePersonSheet(person);
    };
    el.addEventListener('pointerdown', (e) => {
      if(e.button !== 0 && e.pointerType === 'mouse') return;
      longPressed = false;
      holdStart = { x: e.clientX, y: e.clientY };
      clearTimeout(holdTimer);
      holdTimer = setTimeout(triggerSheet, 460);
    });
    el.addEventListener('pointermove', (e) => {
      if(!holdStart || !holdTimer) return;
      if(Math.hypot(e.clientX - holdStart.x, e.clientY - holdStart.y) > 10) clearHold();
    });
    for(const ev of ['pointerup','pointercancel','pointerleave']) el.addEventListener(ev, clearHold);
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      triggerSheet();
    });
    if(!focus){
      el.type = 'button';
      el.addEventListener('click', (e) => {
        if(longPressed){ e.preventDefault(); e.stopPropagation(); longPressed = false; return; }
        setFocus(id);
      });
    }else{
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'group');
      el.setAttribute('aria-label', K.getFullName(person));
      el.addEventListener('click', () => {
        if(longPressed){ longPressed = false; return; }
      });
      el.addEventListener('keydown', (e) => {
        if(e.target === el && (e.key === 'Enter' || e.key === ' ')){
          e.preventDefault();
          openMobilePersonSheet(person);
        }
      });
    }
    function label(target,cls,text){
      const span = document.createElement('span');
      span.className = cls;
      span.textContent = text;
      target.appendChild(span);
      return span;
    }
    if(relation) label(el,'m-relation',relation);
    const row = label(el,'m-name-row','');
    const photo = safeMobilePhotoUrl(person.photoUrl || person.photo);
    if(photo){
      const avatar = new Image();
      avatar.className = 'm-node-avatar';
      avatar.alt = '';
      avatar.draggable = false;
      avatar.addEventListener('error',()=>avatar.remove());
      avatar.src = photo;
      row.appendChild(avatar);
    }
    label(row,'m-name',K.getFullName(person));
    const death = person.deathYear || (person.deceased || person.status === 'deceased' ? 'Մահացած' : '');
    const meta = [person.birthYear,death].filter(Boolean).join(' – ');
    if(meta) label(el,'m-meta',meta);
    if(focus && person.spouse) label(el,'m-spouse','Կողակից՝ '+person.spouse);
    return el;
  }

  function setPeople(arr, branches = window.FT.branches || []){
    const previous = sessionStorage.getItem(LS.PEOPLE);
    try {
      const data = JSON.stringify(K.fillSurnames(arr));
      const branchData = JSON.stringify(branches);
      if (new Blob([data, branchData]).size > 2 * 1024 * 1024 - 256) {
        toast('Տվյալների չափը մեծ է։ Փոքրացրեք լուսանկարները։');
        return false;
      }
      sessionStorage.setItem(LS.PEOPLE, data);
      sessionStorage.setItem('ft_branches_v1', branchData);
    } catch {
      if (previous === null) sessionStorage.removeItem(LS.PEOPLE);
      else sessionStorage.setItem(LS.PEOPLE,previous);
      toast('Սարքում բավարար ազատ տեղ չկա։');
      return false;
    }
    window.FT.people = arr;
    window.FT.branches = branches;
    window.FTGenSync.scheduleSave();
    return true;
  }
  async function notifySave(message){
    if(await window.FTGenSync.pushNow()) toast(message);
  }

  function byId(arr, id){ return arr.find(p=>p && String(p.id)===String(id)); }

  function genMobileId(){
    return 'p_' + Math.random().toString(36).slice(2,8) + Date.now().toString(36).slice(2,6);
  }

  // ----- Mobile-friendly modals (Add / Edit / Confirm) -----
  let _modalMode = 'add'; // 'add' | 'edit'
  let _addParentId = null;
  let _editPersonId = null;
  let _confirmDeleteId = null;

  function setMobilePhotoPreview(url){
    const prev = $('#mAddPhotoPreview');
    const clr = $('#mAddPhotoClear');
    const safe = safeMobilePhotoUrl(url);
    if(prev){
      if(safe){ prev.src = safe; prev.style.display = 'block'; }
      else { prev.removeAttribute('src'); prev.style.display = 'none'; }
    }
    if(clr){ clr.style.display = safe ? 'inline-flex' : 'none'; }
  }

  let _mBulkContext = null;

  function setMobileAddCountUi(count){
    const isBulk = count > 1;
    const single = $('#mAddSingle');
    const list = $('#mBulkChildren');
    const saveBtn = $('#mAddSave');
    if(single) single.hidden = isBulk;
    if(list) list.hidden = !isBulk;
    if(saveBtn) saveBtn.textContent = isBulk ? tr('bulkSaveBtn', count) : tr('save');
    $$('#mBulkBar .m-bulk-pill').forEach(b => b.classList.toggle('is-active', Number(b.dataset.mbulk) === count));
    const cnt = $('#mChildCount');
    if(cnt && Number(cnt.value) !== count) cnt.value = String(count);
  }

  function snapMobileBulkRows(){
    return $$('#mBulkChildren .m-bulk-card').map(card => ({
      name: card.querySelector('.mb-name')?.value || '',
      surname: card.querySelector('.mb-sur')?.value || '',
      gender: card.querySelector('.mb-sex')?.value || '',
      birthYear: card.querySelector('.mb-birth')?.value || '',
    }));
  }

  function renderMobileBulkRows(nextCount, seedRows){
    const count = Math.max(1, Math.min(20, Math.round(Number(nextCount) || 1)));
    const list = $('#mBulkChildren');
    if(!list || !_mBulkContext){ setMobileAddCountUi(1); return; }
    const prev = Array.isArray(seedRows) ? seedRows : snapMobileBulkRows();
    if(count === 1){
      if(prev.length && $('#mAddName') && !$('#mAddName').value){
        const full = [prev[0].name, prev[0].surname].filter(Boolean).join(' ').trim();
        $('#mAddName').value = full;
        if(prev[0].gender) $('#mAddGender').value = prev[0].gender;
        if(prev[0].birthYear){
          $('#mAddBirth').value = prev[0].birthYear;
          _mDateState.birth.touched = true;
          _mDateState.birth.cleared = false;
          updateMobileDateHints();
        }
      }
      list.replaceChildren();
      setMobileAddCountUi(1);
      return;
    }
    const seeded = !prev.length && $('#mAddSingle') && !$('#mAddSingle').hidden
      ? [{ name: $('#mAddName')?.value || '', surname: _mBulkContext.defLastName || '', gender: $('#mAddGender')?.value || '', birthYear: $('#mAddBirth')?.value || '' }]
      : prev;
    list.replaceChildren();
    for(let i = 0; i < count; i += 1){
      const s = seeded[i] || {};
      const card = document.createElement('div');
      card.className = 'm-bulk-card';
      const head = document.createElement('div');
      head.className = 'm-bulk-card-head';
      const ttl = document.createElement('span');
      ttl.textContent = tr('bulkChildHeading', i + 1);
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'm-bulk-del';
      del.textContent = '×';
      del.hidden = count <= 2;
      del.addEventListener('click', () => {
        const rows = snapMobileBulkRows();
        rows.splice(i, 1);
        renderMobileBulkRows(rows.length, rows);
      });
      head.append(ttl, del);

      const r1 = document.createElement('div');
      r1.className = 'row';
      const w1 = document.createElement('div');
      const l1 = document.createElement('label'); l1.textContent = tr('firstName') + ' *';
      const i1 = document.createElement('input'); i1.type='text'; i1.maxLength=80; i1.className='mb-name'; i1.value = s.name || ''; i1.placeholder = tr('firstName');
      w1.append(l1, i1);
      const w2 = document.createElement('div');
      const l2 = document.createElement('label'); l2.textContent = tr('lastName');
      const i2 = document.createElement('input'); i2.type='text'; i2.maxLength=80; i2.className='mb-sur'; i2.value = s.surname !== undefined && s.surname !== '' ? s.surname : (_mBulkContext.defLastName || ''); i2.placeholder = tr('lastName');
      w2.append(l2, i2);
      r1.append(w1, w2);

      const r2 = document.createElement('div');
      r2.className = 'row';
      const w3 = document.createElement('div');
      const l3 = document.createElement('label'); l3.textContent = tr('sex');
      const sel = document.createElement('select'); sel.className='mb-sex';
      for(const [val, txt] of [['', tr('sexUnknown')], ['m', tr('male')], ['f', tr('female')]]){
        const o = document.createElement('option'); o.value = val; o.textContent = txt; sel.appendChild(o);
      }
      sel.value = s.gender || '';
      w3.append(l3, sel);
      const w4 = document.createElement('div');
      const l4 = document.createElement('label'); l4.textContent = tr('birthYear');
      const i4 = document.createElement('input'); i4.type='date'; i4.max=mobileTodayIso(); i4.className='mb-birth'; i4.value = isMobileIsoDate(s.birthYear) ? s.birthYear : '';
      w4.append(l4, i4);
      r2.append(w3, w4);

      card.append(head, r1, r2);
      list.appendChild(card);
    }
    if(count < 20){
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'm-mini-btn';
      moreBtn.textContent = '+ ' + tr('childCountLabel');
      moreBtn.addEventListener('click', () => renderMobileBulkRows(count + 1));
      list.appendChild(moreBtn);
    }
    setMobileAddCountUi(count);
  }

  function mobileTodayIso(){
    const now = new Date();
    return `${String(now.getFullYear()).padStart(4,'0')}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  }
  function isMobileIsoDate(v){ return /^\d{4}-\d{2}-\d{2}$/.test(String(v||'').trim()); }
  let _mDateState = {
    birth: { origYear: null, origDate: '', touched: false, cleared: false },
    death: { origYear: null, origDate: '', touched: false, cleared: false },
  };
  function updateMobileDateHints(){
    for(const [k, sel] of [['birth','#mAddBirthHint'],['death','#mAddDeathHint']]){
      const st = _mDateState[k];
      const el = $(sel);
      if(!el) continue;
      const show = !st.touched && !isMobileIsoDate(st.origDate) && (Boolean(st.origDate) || st.origYear != null);
      el.textContent = show ? `Նախկին՝ ${st.origDate || st.origYear}` : '';
      el.hidden = !show;
    }
  }
  function resolveMobileDate(k){
    const st = _mDateState[k];
    if(!st.touched) return { year: st.origYear, date: st.origDate };
    const el = k === 'birth' ? $('#mAddBirth') : $('#mAddDeath');
    const raw = String(el?.value || '').trim();
    if(st.cleared || !raw) return { year: null, date: '' };
    if(isMobileIsoDate(raw)) return { year: Number(raw.slice(0,4)), date: raw };
    return { year: K.parseYear(raw), date: raw };
  }

  function openAddModal(parentId, initialCount = 1){
    _modalMode = 'add';
    _addParentId = String(parentId||'');
    _editPersonId = null;
    const m = $('#mAddModal');
    if(!m) return;
    const parent = byId(getPeople(), _addParentId);
    if(!parent) return;
    if(!canMobileEdit(parent)) { toast('Այս գործողությունը թույլատրված չէ։'); return; }
    const pSex = K.normSex(parent);
    const pParts = K.splitLegacyName(parent);
    const br = parent.clan ? getBranches().find(b => b && b.clan === parent.clan) : null;
    const defLastName = pParts.lastName || br?.surname || '';
    const relation = { M:'Հայր', F:'Մայր', U:'Ծնող' }[pSex];
    $('#mAddContext').textContent = relation + '՝ ' + K.getFullName(parent);
    $('#mAddSpouse').readOnly = false;
    $('#mAddGender').disabled = false;
    const safeCount = Math.max(1, Math.min(20, Math.round(Number(initialCount) || 1)));
    const title = $('#mAddTitle');
    if(title) title.textContent = safeCount > 1 ? tr('addMultipleChildren').replace(/^\+\s*/, '') : 'Ավելացնել երեխա';
    $('#mAddName').value = '';
    $('#mAddBirth').max = mobileTodayIso();
    $('#mAddDeath').max = mobileTodayIso();
    $('#mAddBirth').value = '';
    $('#mAddDeath').value = '';
    _mDateState = {
      birth: { origYear: null, origDate: '', touched: false, cleared: false },
      death: { origYear: null, origDate: '', touched: false, cleared: false },
    };
    updateMobileDateHints();
    $('#mAddGender').value = '';
    if($('#mAddDeceased')) $('#mAddDeceased').value = 'false';
    if($('#mAddSpouse')) $('#mAddSpouse').value = '';
    if($('#mAddPhoto')) $('#mAddPhoto').value = '';
    if($('#mAddPhotoFile')) $('#mAddPhotoFile').value = '';
    if($('#mAddNote')) $('#mAddNote').value = '';
    setMobilePhotoPreview('');
    _mBulkContext = { parent, pSex, defLastName, patronymic: pSex === 'M' ? K.patronymicFromFather(parent) : '' };
    if($('#mBulkBar')) $('#mBulkBar').hidden = false;
    renderMobileBulkRows(safeCount, safeCount > 1 ? [] : undefined);
    setOverlay(m, true);
    document.body.classList.add('m-modal-open');
    m.querySelector('.m-form').scrollTop = 0;
    if(safeCount === 1) $('#mAddName').focus({preventScroll:true});
    else $('#mBulkChildren .mb-name')?.focus?.({preventScroll:true});
  }

  function openEditModal(personId){
    const p = byId(getPeople(), personId);
    if(!p) return;
    if(!canMobileEdit(p)) { toast('Այս գործողությունը թույլատրված չէ։'); return; }
    _modalMode = 'edit';
    _editPersonId = String(p.id);
    _addParentId = p.parentId || p.fatherId || null;
    const m = $('#mAddModal');
    if(!m) return;
    _mBulkContext = null;
    if($('#mBulkBar')) $('#mBulkBar').hidden = true;
    $('#mBulkChildren')?.replaceChildren();
    setMobileAddCountUi(1);
    const title = $('#mAddTitle');
    if(title) title.textContent = 'Խմբագրել անձին';
    $('#mAddContext').textContent = '';
    $('#mAddName').value = K.getFullName(p);
    $('#mAddSpouse').readOnly = !!p.unions?.length;
    $('#mAddGender').disabled = getPeople().some(child => child.fatherId === p.id || child.motherId === p.id);
    const rawBDate = String(p.birthDate || '').trim();
    const rawDDate = String(p.deathDate || '').trim();
    _mDateState = {
      birth: { origYear: p.birthYear ?? null, origDate: rawBDate, touched: false, cleared: false },
      death: { origYear: p.deathYear ?? null, origDate: rawDDate, touched: false, cleared: false },
    };
    $('#mAddBirth').max = mobileTodayIso();
    $('#mAddDeath').max = mobileTodayIso();
    $('#mAddBirth').value = isMobileIsoDate(rawBDate) ? rawBDate : '';
    $('#mAddDeath').value = isMobileIsoDate(rawDDate) ? rawDDate : '';
    updateMobileDateHints();
    const gender = K.normSex(p);
    $('#mAddGender').value = gender === 'U' ? '' : gender.toLowerCase();
    if($('#mAddDeceased')) $('#mAddDeceased').value = (p.deceased || p.deathYear || p.status === 'deceased') ? 'true' : 'false';
    if($('#mAddSpouse')) $('#mAddSpouse').value = p.spouse || '';
    const photoVal = p.photoUrl || p.photo || '';
    if($('#mAddPhoto')) $('#mAddPhoto').value = photoVal;
    if($('#mAddPhotoFile')) $('#mAddPhotoFile').value = '';
    if($('#mAddNote')) $('#mAddNote').value = p.note || '';
    setMobilePhotoPreview(photoVal);
    setOverlay(m, true);
    document.body.classList.add('m-modal-open');
    m.querySelector('.m-form').scrollTop = 0;
    $('#mAddName').focus({preventScroll:true});
  }

  function closeAddModal(){
    cancelPhoto();
    const m = $('#mAddModal');
    if(!m) return;
    setOverlay(m, false);
    document.body.classList.remove('m-modal-open');
    _addParentId = null;
    _editPersonId = null;
    _modalMode = 'add';
    _mBulkContext = null;
    if($('#mBulkBar')) $('#mBulkBar').hidden = true;
    $('#mBulkChildren')?.replaceChildren();
    setMobileAddCountUi(1);
  }

  function saveAddModal(){
    const bulkCards = $$('#mBulkChildren .m-bulk-card');
    if(_modalMode === 'add' && bulkCards.length > 1){
      if(!_addParentId) return;
      const people = getPeople();
      const parentObj = byId(people, _addParentId);
      if(!parentObj) return toast('Չհաջողվեց գտնել ընտրված անձին։');
      const role = K.normSex(parentObj);
      const graph = K.buildGraph(people);
      const baseOrder = (graph.childrenOf.get(_addParentId) || []).length;
      const rootId = getRootId(people, graph);
      const branches = jparse(sessionStorage.getItem('ft_branches_v1'), []) || [];
      const curYear = new Date().getFullYear();
      const parentParts = K.splitLegacyName(parentObj);
      const pat = role === 'M' ? K.patronymicFromFather(parentObj) : '';
      const defLast = parentParts.lastName || (_mBulkContext?.defLastName || '');
      const addedIds = [];

      for(let i = 0; i < bulkCards.length; i += 1){
        const card = bulkCards[i];
        const fn = card.querySelector('.mb-name')?.value.trim() || '';
        const ln = card.querySelector('.mb-sur')?.value.trim() || '';
        const g = card.querySelector('.mb-sex')?.value || '';
        const by = card.querySelector('.mb-birth')?.value.trim() || '';
        if(!fn){
          card.querySelector('.mb-name')?.focus({preventScroll:true});
          return toast(tr('bulkFillNameErr', i + 1));
        }
        if(by && !isMobileIsoDate(by)){
          card.querySelector('.mb-birth')?.focus({preventScroll:true});
          return toast('Ընտրեք ճիշտ ամսաթիվ։');
        }
        const birthDate = isMobileIsoDate(by) ? by : '';
        const byN = birthDate ? Number(birthDate.slice(0,4)) : null;
        const dChk = K.validatePersonDates({ birthYear: byN, birthDate, deathYear: null, deathDate: '' });
        if(!dChk.ok) return toast(dChk.error);
        const id = genMobileId() + '_' + i;
        let clan = parentObj.clan || null;
        if(_addParentId === rootId && g === 'm'){
          clan = 'branch-' + id;
          branches.push({
            clan,
            name: fn,
            color: K.BRANCH_PALETTE[branches.length % K.BRANCH_PALETTE.length],
            founderId: id,
            autoCreated: true,
            customName: false,
            customColor: false,
            surname: '',
            autoSurname: false,
          });
        }
        const child = {
          id,
          name: K.composeName(fn, ln),
          firstName: fn,
          lastName: ln,
          patronymic: pat,
          parentId: _addParentId,
          fatherId: role === 'M' ? _addParentId : null,
          motherId: role === 'F' ? _addParentId : null,
          clan,
          orderIndex: baseOrder + i,
          gender: g,
          sex: g.toUpperCase(),
          birthYear: byN,
          birthDate,
          deathYear: null,
          deathDate: '',
          deceased: false,
          status: 'alive',
          spouse: '',
          photoUrl: '',
          note: '',
          autoPatronymic: Boolean(pat),
          autoLastName: Boolean(!ln || (defLast && ln === defLast)),
        };
        people.push(child);
        addedIds.push(id);
      }
      if(!setPeople(people, branches)) return;
      closeAddModal();
      notifySave(tr('bulkAddedMsg', addedIds.length));
      renderActiveTree({ animateIn:false, highlightId: addedIds[0], keepTransform:true });
      return;
    }

    const name = ($('#mAddName').value||'').trim();
    if(!name){ toast('Գրեք անունը'); return; }
    const bRes = resolveMobileDate('birth');
    const dRes = resolveMobileDate('death');
    const byN = bRes.year;
    const dyN = dRes.year;
    const bDate = bRes.date;
    const dDate = dRes.date;
    const g = $('#mAddGender').value;
    const decSel = $('#mAddDeceased') ? $('#mAddDeceased').value === 'true' : false;
    const spouse = ($('#mAddSpouse')?.value || '').trim();
    const photoUrl = safeMobilePhotoUrl($('#mAddPhoto')?.value || '');
    if(!photoUrl && $('#mAddPhoto').value.trim()) return toast('Ստուգեք լուսանկարի հղումը։');
    const note = ($('#mAddNote')?.value || '').trim();
    if(_mDateState.birth.touched || _mDateState.death.touched){
      const dChk = K.validatePersonDates({ birthYear: byN, birthDate: bDate, deathYear: dyN, deathDate: dDate });
      if(!dChk.ok) return toast(dChk.error);
    }
    const deceased = decSel || dyN !== null || Boolean(dDate);

    const people = getPeople();
    if(_modalMode === 'edit' && _editPersonId){
      const target = byId(people, _editPersonId);
      if(!target){ closeAddModal(); return; }
      const oldName = K.getFullName(target);
      const branches = window.FT.branches.map(branch=>
        target.clan === 'branch-'+target.id && branch.clan === target.clan && branch.name === oldName
          ? {...branch,name} : branch
      );
      if(name !== oldName){
        const parts = K.splitLegacyName({name});
        if (parts.lastName !== target.lastName) target.autoLastName = !parts.lastName;
        target.firstName = parts.firstName;
        target.lastName = parts.lastName;
        if(parts.patronymic) target.patronymic = parts.patronymic;
      }
      if(_mDateState.birth.touched){
        target.birthYear = byN;
        target.birthDate = bDate;
      }
      if(_mDateState.death.touched){
        target.deathYear = dyN;
        target.deathDate = dDate;
      }
      if(!decSel && _mDateState.death.touched && !dDate && dyN === null){
        target.deathYear = null;
        target.deathDate = '';
      }
      target.name = name;
      target.deceased = deceased;
      target.status = deceased ? 'deceased' : 'alive';
      target.gender = g;
      target.sex = g.toUpperCase();
      if (!target.unions?.length) target.spouse = spouse;
      for (const partner of people) {
        if (partner.unions?.some(u => u.partnerId === target.id)) K.syncSpouseLegacyString(people, partner);
      }
      target.photoUrl = photoUrl;
      target.note = note;
      if(!setPeople(people,branches)) return;
      closeAddModal();
      notifySave('Պահպանվեց');
      renderActiveTree({ animateIn:false, keepTransform:true });
      return;
    }

    if(!_addParentId) return;
    const parentObj = byId(people, _addParentId);
    if (!parentObj) return toast('Չհաջողվեց գտնել ընտրված անձին։');
    const role = K.normSex(parentObj);
    const id = genMobileId();
    const graph = K.buildGraph(people);
    const siblings = graph.childrenOf.get(_addParentId) || [];
    let clan = parentObj.clan || null;
    const branches = jparse(sessionStorage.getItem('ft_branches_v1'), []) || [];
    if (_addParentId === getRootId(people, graph) && g === 'm') {
      clan = 'branch-' + id;
      const parts = K.splitLegacyName({name});
      branches.push({
        clan,
        name: parts.firstName || name,
        color: K.BRANCH_PALETTE[branches.length % K.BRANCH_PALETTE.length],
        founderId: id,
        autoCreated: true,
        customName: false,
        customColor: false,
        surname: '',
        autoSurname: false,
      });
    }
    const parentParts = K.splitLegacyName(parentObj);
    const childParts = K.splitLegacyName({name});
    const child = {
      id,
      name,
      firstName: childParts.firstName,
      lastName: childParts.lastName,
      parentId: _addParentId,
      fatherId: role === 'M' ? _addParentId : null,
      motherId: role === 'F' ? _addParentId : null,
      clan,
      orderIndex: siblings.length,
      gender: g,
      sex: g.toUpperCase(),
      birthYear: byN,
      birthDate: bDate,
      deathYear: dyN,
      deathDate: dDate,
      deceased,
      status: deceased ? 'deceased' : 'alive',
      spouse,
      photoUrl,
      note,
      autoLastName: Boolean(!childParts.lastName || (parentParts.lastName && childParts.lastName === parentParts.lastName)),
    };

    people.push(child);
    if(!setPeople(people,branches)) return;
    closeAddModal();
    notifySave('Ավելացվեց');
    renderActiveTree({ animateIn:false, highlightId: child.id, keepTransform:true });
  }

  function openDeleteConfirm(id){
    _confirmDeleteId = String(id||'');
    const p = byId(getPeople(), _confirmDeleteId);
    if(!p || !canMobileEdit(p)) { toast('Այս գործողությունը թույլատրված չէ։'); return; }
    const label = K.getFullName(p);
    const m = $('#mConfirmModal');
    if(!m) { if(confirm(`Ջնջե՞լ՝ ${label} ?`)) quickDeletePerson(_confirmDeleteId); return; }
    $('#mConfirmText').textContent = `Ջնջե՞լ՝ ${label}։`;
    setOverlay(m, true);
    document.body.classList.add('m-modal-open');
  }
  function closeDeleteConfirm(){
    const m = $('#mConfirmModal');
    if(!m) return;
    setOverlay(m, false);
    document.body.classList.remove('m-modal-open');
    _confirmDeleteId = null;
  }
  function confirmDelete(){
    if(!_confirmDeleteId) return;
    const id = _confirmDeleteId;
    closeDeleteConfirm();
    quickDeletePerson(id);
  }
  function quickDeletePerson(id){
    const people = getPeople();
    const p = byId(people, id);
    if(!p) return;
    const graph = K.buildGraph(people);
    if(id === getRootId(people,graph) || people.length === 1) return toast('Տոհմի հիմնական անձին ջնջել հնարավոր չէ։');
    if(graph.childrenOf.get(id)?.length) return toast('Անձն ունի երեխաներ։ Նախ ստուգեք կապերը։');
    if(graph.unionsOf.get(id)?.length) return toast('Նախ հեռացրեք ամուսնական կապը։');
    const next = people.filter(x=>String(x.id)!==String(id));
    const branches = window.FT.branches.filter(branch=>
      branch.clan !== 'branch-'+id || next.some(other=>other.clan === branch.clan)
    );
    if(!setPeople(next,branches)) return;

    // if deleted was focus -> fallback to parent or root
    const focus = localStorage.getItem(LS.FOCUS) || '';
    if(String(focus)===String(id)){
      const fallback = byId(next, p.parentId || p.fatherId || p.motherId) || next.find(x=>x.id) || null;
      if(fallback) localStorage.setItem(LS.FOCUS, String(fallback.id));
    }
    notifySave('Ջնջվեց');
    renderActiveTree({ keepTransform: true });
  }


  function elBubble(text, x, y, onClick){
    const b = document.createElement('button');
    b.type='button';
    b.className='m-bubble';
    b.style.left=`${x}px`;
    b.style.top=`${y}px`;
    b.textContent=text;
    b.addEventListener('click', onClick);
    return b;
  }

  function drawLine(x1,y1,x2,y2, opts={}){
    const svg = $('#mFocusLines');
    if(!svg) return;
    const p = document.createElementNS('http://www.w3.org/2000/svg','path');
    // smooth curve with a bit more bow (looks nicer on mobile)
    const midY = (y1+y2)/2;
    const dx = (x2-x1);
    const bow = Math.min(110, Math.max(30, Math.abs(dx)*0.35));
    const c1x = x1 + dx*0.30;
    const c2x = x2 - dx*0.30;
    const c1y = midY - bow*0.15;
    const c2y = midY + bow*0.15;
    const d = `M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`;
    p.setAttribute('d', d);
    p.setAttribute('fill','none');
    const cRoot = getComputedStyle(document.documentElement).getPropertyValue('--m-root').trim() || '#7dd3fc';
    const cChild = getComputedStyle(document.documentElement).getPropertyValue('--m-child').trim() || '#c4b5fd';
    const activeStroke = `color-mix(in srgb, ${cRoot} 90%, #ffffff)`;
    const idleStroke = `color-mix(in srgb, ${cChild} 55%, rgba(15,23,42,.25))`;
    p.setAttribute('stroke', opts.active ? activeStroke : idleStroke);
    p.setAttribute('stroke-width', opts.active ? '4' : '3');
    p.setAttribute('stroke-linecap','round');
    p.classList.add('m-link');
    if(opts.active) p.classList.add('is-active');

    svg.appendChild(p);

    // animate draw using real path length (unless animations are disabled)
    try{
      const len = Math.max(1, Math.ceil(p.getTotalLength()));
      p.style.setProperty('--dash', String(len));
      p.classList.add('is-anim');
      if(!document.documentElement.classList.contains('anim-off')){
        // kick to end on next frame
        requestAnimationFrame(()=>{ p.style.strokeDashoffset = '0'; });
      }else{
        p.style.strokeDashoffset = '0';
      }
    }catch{}
  }
  // Mobile views: Card ("focus"), Roots ("roots"), Fan ("fan").
  function createMobileFoldState(){
    let key, parents = new Map(), counts = new Map(), foldable = new Set(), closed = new Set();
    let lastChildren = new Map();
    function sync(model){
      const { layoutRootId, treeChildren, attachedPartners } = model;
      const reset = key !== layoutRootId;
      if(reset) closed.clear();
      const prevFoldable = foldable;
      key = layoutRootId;
      lastChildren = treeChildren;
      parents = new Map();
      counts = new Map();
      foldable = new Set();
      for(const [id, kids] of [...treeChildren].reverse()){
        let c = 0;
        for(const kid of kids){
          const cid = String(kid.id);
          parents.set(cid, id);
          c += 1 + (counts.get(cid) || 0);
        }
        for(const pt of attachedPartners.get(id) || []) parents.set(String(pt.person.id), id);
        counts.set(id, c);
        if(kids.length && id !== key){
          foldable.add(id);
          if(reset || !prevFoldable.has(id)) closed.add(id);
        }
      }
      for(const id of [...closed]) if(!foldable.has(id)) closed.delete(id);
    }
    return {
      sync,
      rootId: () => key,
      count: (id) => counts.get(String(id)) || 0,
      hasKids: (id) => foldable.has(String(id)),
      collapsed: (id) => closed.has(String(id)),
      get hasBranches(){ return foldable.size > 0; },
      get allOpen(){ return closed.size === 0; },
      get childrenOf(){ return lastChildren; },
      toggle(id){
        const k = String(id);
        if(closed.delete(k)) return true;
        if(foldable.has(k)){ closed.add(k); return false; }
        return false;
      },
      toggleAll(){
        if(closed.size) closed.clear();
        else for(const id of foldable) closed.add(id);
      },
      reveal(id){
        let cur = parents.get(String(id));
        while(cur){ closed.delete(cur); cur = parents.get(cur); }
      },
    };
  }
  const rootsFold = createMobileFoldState();
  const fanFold = createMobileFoldState();
  const activeFoldState = (mode = getMobileView()) => mode === 'fan' ? fanFold : rootsFold;
  const RVIEW = { x: 0, y: 0, scale: 0.55, fit: 0.55, manual: false, box: null };

  function getMobileView(){
    const saved = localStorage.getItem(LS.VIEW);
    if(saved === 'radial') return 'roots'; // Migrate the old mobile preference.
    if(saved === 'focus' || saved === 'roots' || saved === 'fan') return saved;
    return getPeople().length >= 6 ? 'roots' : 'focus';
  }

  function closeLineagePopover(){
    const pop = $('#mLineagePopover');
    const btn = $('#mBranchFoldBtn');
    if(pop) pop.hidden = true;
    if(btn) btn.setAttribute('aria-expanded', 'false');
  }

  function renderLineagePopover(){
    const pop = $('#mLineagePopover');
    const btn = $('#mBranchFoldBtn');
    if(!pop || !btn) return;
    const people = getPeople();
    const branches = getBranches();
    const savedRoot = localStorage.getItem('ft_root_id_v1') || null;
    const stats = K.computeTreeStats(people, branches, savedRoot);
    const active = stats.branches.find(b => activeLineageKey && (activeLineageKey === b.key || activeLineageKey === String(b.founderId)));

    btn.replaceChildren();
    if(active){
      const d = document.createElement('span');
      d.className = 'm-ln-btn-dot';
      d.style.background = active.color || '#55C9A5';
      btn.append(d);
    }
    const txt = document.createElement('span');
    txt.className = 'm-ln-btn-txt';
    txt.textContent = active ? active.name : 'Ազգեր';
    const caret = document.createElement('span');
    caret.className = 'm-ln-caret';
    caret.setAttribute('aria-hidden', 'true');
    caret.textContent = '▴';
    btn.append(txt, caret);

    pop.replaceChildren();
    const head = document.createElement('div');
    head.className = 'm-ln-pop-head';
    head.textContent = 'Ազգերի ցանկ';
    pop.appendChild(head);

    const pick = (key, founderId) => {
      activeLineageKey = key || null;
      if(founderId) try{ localStorage.setItem(LS.FOCUS, String(founderId)); }catch{}
      closeLineagePopover();
      resetView();
      RVIEW.manual = false;
      renderMobileLineageDrawer();
      renderActiveTree({ resetRadial: true });
    };

    const makeItem = (name, count, color, isAct, onClick) => {
      const it = document.createElement('button');
      it.type = 'button';
      it.role = 'menuitem';
      it.className = 'm-ln-pop-item' + (isAct ? ' is-active' : '');
      const lbl = document.createElement('span');
      lbl.className = 'lbl';
      if(color){
        const dot = document.createElement('span');
        dot.className = 'dot';
        dot.style.background = color;
        lbl.appendChild(dot);
      }
      const nm = document.createElement('span');
      nm.textContent = name;
      lbl.appendChild(nm);
      const cnt = document.createElement('span');
      cnt.className = 'cnt';
      cnt.textContent = String(count);
      it.append(lbl, cnt);
      it.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
      return it;
    };

    pop.appendChild(makeItem(tr('mAllTree'), stats.total, '#076c66', !active, () => pick(null, null)));
    for(const b of stats.branches){
      const isAct = Boolean(active && active.key === b.key);
      pop.appendChild(makeItem(b.name, b.total, b.color || '#55C9A5', isAct, () => pick(b.key, b.founderId)));
    }
  }

  function syncFoldAllButton(){
    const btn = $('#mBranchFoldBtn');
    if(!btn) return;
    const mode = getMobileView();
    if(!isTreeMode(mode)){
      btn.hidden = true;
      closeLineagePopover();
      return;
    }
    btn.hidden = false;
    renderLineagePopover();
  }

  function setMobileView(mode, opts = {}){
    const next = (isTreeMode(mode) || mode === 'focus') ? mode : 'roots';
    closeLineagePopover();
    try{ localStorage.setItem(LS.VIEW, next); }catch{}
    $('#mFocusTree')?.classList.toggle('hidden', next !== 'focus');
    const radialWrap = $('#mRadialTree');
    radialWrap?.classList.toggle('hidden', !isTreeMode(next));
    radialWrap?.setAttribute('data-mview', next);
    $('#mRadialSvg')?.setAttribute('data-mview', next);
    $$('#mModeBar .m-mode-btn').forEach(btn => {
      const on = btn.dataset.mview === next;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    if(opts.render !== false){
      clearTimeout(focusTimer);
      renderMobileLineageDrawer();
      renderActiveTree({
        resetRadial: opts.resetRadial !== false,
        highlightId: localStorage.getItem(LS.FOCUS),
      });
    }
    syncFoldAllButton();
  }

  function renderActiveTree(opts = {}){
    if(isTreeMode()){
      renderRadialTree(opts);
    }else{
      renderFocusTree(opts);
      syncFoldAllButton();
    }
  }

  let radialCamera;
  function applyRadialView(moving = false){
    const vp = $('#mRadialViewport');
    if(!vp) return;
    radialCamera ??= window.FTTreeView.camera(vp, applyRadialView);
    const transform = moving ? radialCamera.preview : radialCamera.commit;
    transform(RVIEW.x, RVIEW.y, RVIEW.scale);
    const pct = $('#mZoomPct');
    const label = Math.max(1, Math.round(RVIEW.scale * 100)) + '%';
    if(pct && pct.textContent !== label) pct.textContent = label;
  }

  function fitRadialView(){
    const wrap = $('#mRadialTree');
    const vp = $('#mRadialViewport');
    if(!wrap || !vp) return;
    const W = wrap.clientWidth, H = wrap.clientHeight;
    if(!W || !H) return;
    let bb = null;
    try{ bb = vp.getBBox(); }catch{}
    if(!bb || !bb.width || !bb.height){
      bb = RVIEW.box || { x: -420, y: -420, width: 840, height: 840 };
    }else{
      RVIEW.box = { x: bb.x, y: bb.y, width: bb.width, height: bb.height };
    }
    // Fit the actual rendered bounds between the lineage chip and the zoom dock.
    const top = $('#mLineageChip')?.hidden ? 12 : 54;
    const bottom = Math.max(top + 1, H - ($('#mRadialZoomBar')?.offsetHeight || 46) - 24);
    const fitScale = Math.max(.001, Math.min(1.12, (W - 24) / bb.width, (bottom - top) / bb.height));
    RVIEW.fit = RVIEW.scale = fitScale;
    RVIEW.x = W / 2 - (bb.x + bb.width / 2) * fitScale;
    RVIEW.y = (top + bottom) / 2 - (bb.y + bb.height / 2) * fitScale;
    RVIEW.manual = false;
    applyRadialView();
  }

  // A fan can open sideways. Frame the parent and its immediate children
  // using their label bounds instead of assuming descendants are above it.
  function focusFamily(id){
    const wrap = $('#mRadialTree');
    const family = new Set([String(id)]);
    for(const child of activeFoldState().childrenOf.get(String(id)) || []) family.add(String(child.id));
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for(const node of wrap.querySelectorAll('[data-person-id]')){
      if(!family.has(node.dataset.personId)) continue;
      const point = window.FT_NODE_POS.get(node.dataset.personId);
      if(!point) continue;
      const box = node.getBBox();
      left = Math.min(left, point.x + box.x);
      top = Math.min(top, point.y + box.y);
      right = Math.max(right, point.x + box.x + box.width);
      bottom = Math.max(bottom, point.y + box.y + box.height);
    }
    if(!Number.isFinite(left)) return fitRadialView();
    const start = $('#mLineageChip')?.hidden ? 12 : 54;
    const width = wrap.clientWidth, height = wrap.clientHeight - start - 74;
    RVIEW.scale = Math.min(1.12, (width - 26) / (right - left), Math.max(60, height) / (bottom - top));
    RVIEW.x = width / 2 - (left + right) * RVIEW.scale / 2;
    RVIEW.y = start + height / 2 - (top + bottom) * RVIEW.scale / 2;
    RVIEW.manual = true;
    applyRadialView();
  }

  function zoomRadialBy(factor, cx, cy){
    const wrap = $('#mRadialTree');
    if(!wrap) return;
    const W = wrap.clientWidth, H = wrap.clientHeight;
    const fx = Number.isFinite(cx) ? cx : W / 2;
    const fy = Number.isFinite(cy) ? cy : H / 2;
    const nextScale = Math.max(Math.min(.08, RVIEW.fit || .08), Math.min(3.8, RVIEW.scale * factor));
    const ratio = nextScale / RVIEW.scale;
    RVIEW.x = fx - (fx - RVIEW.x) * ratio;
    RVIEW.y = fy - (fy - RVIEW.y) * ratio;
    RVIEW.scale = nextScale;
    RVIEW.manual = true;
    radialCamera?.move();
  }

  function focusRadialPerson(id){
    const wrap = $('#mRadialTree');
    const pt = window.FT_NODE_POS?.get?.(String(id));
    if(!wrap || !pt) return;
    const W = wrap.clientWidth, H = wrap.clientHeight;
    if(!W || !H) return;
    RVIEW.scale = Math.min(3.4, Math.max(RVIEW.scale, 0.66));
    RVIEW.x = W / 2 - pt.x * RVIEW.scale;
    RVIEW.y = (H - 54) / 2 - pt.y * RVIEW.scale;
    RVIEW.manual = true;
    applyRadialView();
  }

  function initRadialPanZoom(){
    const wrap = $('#mRadialTree');
    if(!wrap) return;
    const pointers = new Map();
    let start = null;
    let drag = false;

    const ptOf = e => {
      const r = wrap.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const centerOf = () => {
      const vals = Array.from(pointers.values());
      if(vals.length < 2) return vals[0];
      const [a, b] = vals;
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(b.x - a.x, b.y - a.y) };
    };

    wrap.addEventListener('pointerdown', e => {
      if(e.button !== 0 || e.target.closest('#mRadialZoomBar,#mBranchFoldBtn,#mLineagePopover')) return;
      if(!$('#mLineagePopover')?.hidden) closeLineagePopover();
      if(!pointers.size){ start = ptOf(e); drag = false; }
      else drag = true;
      pointers.set(e.pointerId, ptOf(e));
      if(!e.target.closest('.node,.r-node,.r-daughter-chip,.collapse-badge,.m-fold-pill')){
        try{ wrap.setPointerCapture(e.pointerId); }catch{}
      }
    });
    wrap.addEventListener('pointermove', e => {
      if(!pointers.has(e.pointerId)) return;
      const before = centerOf();
      const cur = ptOf(e);
      if(!drag && start && Math.hypot(cur.x - start.x, cur.y - start.y) < 8) return;
      drag = true;
      pointers.set(e.pointerId, cur);
      const after = centerOf();
      if(!before || !after) return;
      RVIEW.manual = true;
      const factor = before.d ? after.d / Math.max(1, before.d) : 1;
      const nextScale = Math.max(Math.min(.08, RVIEW.fit || .08), Math.min(3.8, RVIEW.scale * factor));
      const ratio = nextScale / RVIEW.scale;
      RVIEW.x = after.x - (before.x - RVIEW.x) * ratio;
      RVIEW.y = after.y - (before.y - RVIEW.y) * ratio;
      RVIEW.scale = nextScale;
      radialCamera?.move();
    });
    for(const ev of ['pointerup', 'pointercancel', 'lostpointercapture']){
      wrap.addEventListener(ev, e => pointers.delete(e.pointerId));
    }
    wrap.addEventListener('click', e => {
      if(drag && e.detail && !e.target.closest('#mRadialZoomBar,#mBranchFoldBtn,#mLineagePopover')) e.stopPropagation();
    }, true);
    wrap.addEventListener('wheel', e => {
      if(!isTreeMode() || e.target.closest('#mLineagePopover')) return;
      e.preventDefault();
      const p = ptOf(e);
      zoomRadialBy(Math.exp(-0.0012 * e.deltaY), p.x, p.y);
    }, { passive: false });

    $('#mZoomIn')?.addEventListener('click', () => zoomRadialBy(1.32));
    $('#mZoomOut')?.addEventListener('click', () => zoomRadialBy(1 / 1.32));
    $('#mZoomFit')?.addEventListener('click', () => fitRadialView());
    $('#mBranchFoldBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const pop = $('#mLineagePopover');
      const btn = $('#mBranchFoldBtn');
      if(!pop || !btn) return;
      const openNow = pop.hidden;
      if(openNow) renderLineagePopover();
      pop.hidden = !openNow;
      btn.setAttribute('aria-expanded', String(openNow));
    });
  }

  function svgEl(tag, attrs = {}, text = null){
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for(const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if(text != null) node.textContent = text;
    return node;
  }

  function buildVisChildren(model, fold){
    const vis = new Map();
    const walk = (id) => {
      const kids = fold.collapsed(id) ? [] : (model.treeChildren.get(id) || []);
      vis.set(id, kids);
      for(const k of kids) walk(String(k.id));
    };
    walk(model.layoutRootId);
    return vis;
  }

  function mobileToggleFamily(id){
    const st = activeFoldState();
    const opening = st.toggle(id);
    renderRadialTree({ keepTransform: true, resetRadial: false });
    if(opening) focusFamily(id);
    else fitRadialView();
  }

  // Two short branches per tier, leaving a clear channel for the next tier.
  function portraitCrown(tips, lower, limbs){
    let base = 0;
    for(let i = 0; i < tips.length; i += 2){
      const pair = tips.slice(i, i + 2);
      pair.forEach((kid, j) => {
        const x = pair.length === 1 && !limbs ? 0 : (j ? 139 : -139);
        lower.push({kid, x, rise: base + 218, base});
      });
      base += 178;
    }
    return base;
  }

  function renderMobileRootsTree(vp, defs, model, fold){
    const { layoutRootId, chosenPatriarchId, graph, branchOfPerson, treeChildren, attachedPartners, extraParentLinks } = model;
    const { width, partnerStep: SPOUSE_GAP } = window.FTScheme;
    const SHIFT = { x: 0, y: 0 };
    const visChildren = buildVisChildren(model, fold);
    const pos = window.FTScheme.roots(layoutRootId, visChildren, attachedPartners, RVIEW.portrait ? portraitCrown : undefined);
    const colorOf = (id) => (id === chosenPatriarchId || id === layoutRootId ? '#f5c96a' : (branchOfPerson.get(id)?.color || '#55C9A5'));
    const splitName = (nm) => window.FTRadial.splitName2(nm);
    const fmtDates = (p, dead) => window.FTRadial.formatDates(p, dead);
    const measureCtx = document.createElement('canvas').getContext('2d');
    const fitCardText = (val, type, maxW = width - 14) => {
      if(!measureCtx) return val;
      measureCtx.font = (type === 'given-name' ? '700 17px' : '500 14px') + ' system-ui, sans-serif';
      const fits = (s) => measureCtx.measureText(s).width <= maxW;
      if(fits(val)) return val;
      let s = val;
      while(s && !fits(s + '…')) s = s.slice(0, -1);
      return s + '…';
    };
    const textBottom = (id) => {
      const p = graph.byId.get(id);
      if(!p) return 47;
      const surname = splitName(K.getFullName(p))[1];
      const dates = fmtDates(p, K.isDeceased(p));
      return 47 + (surname ? 19 : 0) + (dates ? 19 : 0);
    };

    const gLinks = svgEl('g', { class: 'links' });
    const gUnions = svgEl('g', { class: 'unions' });
    const gNodes = svgEl('g', { class: 'nodes' });
    vp.append(gLinks, gUnions, gNodes);

    const joined = new Map();
    for(const { parentId, childId } of extraParentLinks){
      const partner = pos.get(parentId);
      if(!partner?.isSpouse) continue;
      const main = pos.get(partner.partnerId);
      if(main && partner.x - main.x === SPOUSE_GAP && graph.parentsOf.get(childId)?.all.includes(partner.partnerId)){
        joined.set(childId, (main.x + partner.x) / 2);
      }
    }
    const drawnStems = new Set();
    const connect = (parent, child, secondary = false) => {
      const a = pos.get(parent), b = pos.get(child);
      if(!a || !b) return;
      const joint = joined.get(child);
      if(joint !== undefined && secondary) return;
      const x1 = SHIFT.x + (joint ?? a.x);
      const y1 = SHIFT.y + a.y + (joint != null ? 0 : -73);
      const x2 = SHIFT.x + b.x, y2 = SHIFT.y + b.y;
      const col = colorOf(child);
      const fork = secondary ? 0 : (b.fork || 0);
      const sx = fork ? SHIFT.x + b.stem : x1;
      const sy = y1 - fork;
      const stemKey = parent + '/' + fork + '/' + x1;
      if(fork && !drawnStems.has(stemKey)){
        drawnStems.add(stemKey);
        const stem = svgEl('path', { class: 'root-strand', d: `M${x1-9} ${y1} Q${sx-18} ${sy+fork/2} ${sx-4} ${sy} H${sx+4} Q${sx-3} ${sy+fork/2} ${x1+9} ${y1}Z` });
        stem.style.setProperty('--branch', colorOf(parent));
        gLinks.appendChild(stem);
      }
      const tip = y2 + textBottom(child);
      const dx = x2 - sx, dy = sy - tip;
      const bend = dx * .08;
      const thickness = Math.max(2.5, 10 - a.depth * 1.5);
      const start = sy - Math.min(dy * 0.46, 72);
      const end = tip + dy * 0.52;
      const path = svgEl('path');
      if(secondary){
        path.setAttribute('class', 'coparent-link' + (K.isDeceased(graph.byId.get(child)) ? ' is-deceased-link' : ''));
        path.setAttribute('stroke', K.isDeceased(graph.byId.get(child)) ? '#64748b' : col);
        path.setAttribute('d', `M${sx} ${sy} C${sx} ${start} ${x2} ${end} ${x2} ${tip}`);
      }else{
        path.setAttribute('class', 'root-strand');
        path.style.setProperty('--branch', col);
        if(b.via != null){
          const via = SHIFT.x + b.via;
          const forkY = sy - 50, joinY = y2 - 28;
          path.setAttribute('d', `M${sx} ${sy} C${sx} ${forkY} ${via} ${forkY} ${via} ${forkY-36} V${joinY+34} Q${via} ${joinY} ${x2-45} ${joinY}`);
          path.classList.add('root-rail');
        }else if(b.longRoot){
          const elbow = sy - 110;
          path.setAttribute('d', `M${sx-thickness} ${sy} C${sx+bend-thickness} ${start} ${x2-5} ${sy-28} ${x2-5} ${elbow} C${x2-5} ${elbow-42} ${x2-28} ${tip+48} ${x2} ${tip} C${x2-16} ${tip+48} ${x2+5} ${elbow-42} ${x2+5} ${elbow} C${x2+5} ${sy-28} ${sx+bend+thickness} ${start} ${sx+thickness} ${sy}Z`);
        }else{
          path.setAttribute('d', `M${sx-thickness} ${sy} C${sx+bend-thickness} ${start} ${x2-bend-2} ${end} ${x2} ${tip} C${x2-bend+4} ${end} ${sx+bend+thickness} ${start} ${sx+thickness} ${sy}Z`);
        }
      }
      gLinks.appendChild(path);
    };

    const drawnPairs = new Set();
    for(const [pid, kids] of visChildren){
      for(const kid of kids){
        const cid = String(kid.id);
        drawnPairs.add(pid + '->' + cid);
        connect(pid, cid);
      }
    }
    for(const { parentId, childId } of extraParentLinks){
      if(pos.has(parentId) && pos.has(childId) && !drawnPairs.has(parentId + '->' + childId)){
        connect(parentId, childId, true);
      }
    }
    for(const [id, pt] of pos){
      if(!pt.isSpouse || !pt.partnerId) continue;
      const partnerPt = pos.get(pt.partnerId);
      if(!partnerPt) continue;
      const status = pt.union?.status || 'married';
      const uDead = K.isDeceased(graph.byId.get(id)) || K.isDeceased(graph.byId.get(pt.partnerId));
      gUnions.appendChild(svgEl('path', {
        class: 'union-link' + (status !== 'married' ? ' is-ended' : '') + (uDead ? ' is-deceased-union' : ''),
        d: `M ${partnerPt.x} ${partnerPt.y} L ${pt.x} ${pt.y}`,
      }));
    }

    let pIdx = 0;
    const nodePositions = new Map();
    for(const [id, pt] of pos){
      const p = graph.byId.get(id);
      if(!p) continue;
      nodePositions.set(id, { x: pt.x, y: pt.y });
    const isPat = id === layoutRootId;
    const isChosenPat = id === chosenPatriarchId;
    const dead = K.isDeceased(p);
    const dCount = fold.count(id);
    const isGold = !isPat && !isChosenPat && pt.depth >= 1 && pt.depth <= 3 && K.normSex(p) === 'M' && dCount > 0;
      const col = colorOf(id);
      const fullName = K.getFullName(p);
      const [first, last] = splitName(fullName);
      const dates = fmtDates(p, dead);
      const gen = (pt.depth || 0) + 1;
      const g = svgEl('g', {
        class: 'node' + (dead ? ' deceased' : '') + (isPat ? ' is-patriarch' : '') + (isGold ? ' is-golden-heir' : '') + (pt.isSpouse ? ' is-spouse' : '') + (!dead && gen >= 5 ? ' is-living' : ''),
        'data-person-id': id,
        transform: `translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})`,
        tabindex: '0',
        role: 'group',
        'aria-label': [fullName, dates, tr('generationFmt', gen)].filter(Boolean).join(' · '),
      });
      g.style.setProperty('--branch', col);
      g.appendChild(svgEl('circle', { class: 'person-surface', cy: -28, r: 45 }));
      const portrait = svgEl('g', { transform: 'translate(0,-28)' });
      portrait.appendChild(svgEl('circle', { class: 'portrait', r: 40 }));
      const initials = [first, last].filter(Boolean).map(s => Array.from(s)[0]).join('').toUpperCase();
      portrait.appendChild(svgEl('text', { class: 'monogram', 'text-anchor': 'middle', 'dominant-baseline': 'central', y: 0 }, initials));
      const photo = String(p.photoUrl || p.photo || '').trim();
      if(photo){
        const cid = 'm-root-p-' + (pIdx++);
        const cp = svgEl('clipPath', { id: cid });
        cp.appendChild(svgEl('circle', { cy: 0, r: 39 }));
        defs.appendChild(cp);
        const img = svgEl('image', { href: photo, x: -39, y: -39, width: 78, height: 78, preserveAspectRatio: 'xMidYMid slice', 'clip-path': `url(#${cid})` });
        img.addEventListener('error', () => img.remove(), { once: true });
        portrait.appendChild(img);
      }
      g.appendChild(portrait);
      if(!isPat){
        g.appendChild(svgEl('text', { class: 'scheme-generation', x: -50, y: -57, 'text-anchor': 'end', 'dominant-baseline': 'central' }, tr('generationShort', gen)));
      }
      const lines = [['given-name', first], ['family-name', last], ['life-dates', dates]].filter(([, v]) => v);
      lines.forEach(([type, val], i) => {
        const text = svgEl('text', { class: type, y: 33 + i * 19, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, fitCardText(val, type));
        g.appendChild(text);
      });
      if(dead) window.FTRadial.addRipBadge(g, 49, -54, 'rip-badge');
      else if(gen >= 5) g.appendChild(svgEl('circle', { class: 'living-mark', cx: 34, cy: -57, r: 7 }));

      if(isPat){
        const bg = svgEl('g', { class: 'patriarch-badge', transform: `translate(0,${42 + lines.length * 19})` });
        bg.append(
          svgEl('rect', { x: -68, y: -14, width: 136, height: 28, rx: 14 }),
          svgEl('path', { d: 'M-51 -4l4 3 4-6 4 6 4-3-2 9h-12z M-48 8h10' }),
          svgEl('text', { class: 'head-label', x: 10, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, tr('patriarch')),
        );
        g.appendChild(bg);
      }else if(fold.hasKids(id) && dCount > 0){
        const isClosed = fold.collapsed(id);
        const w = Math.max(66, 44 + String(dCount).length * 9);
        const btn = svgEl('g', {
          class: 'collapse-badge' + (isClosed ? ' is-collapsed' : ''),
          transform: 'translate(56,-8)',
          role: 'button',
          tabindex: '0',
          'aria-expanded': String(!isClosed),
          'aria-label': tr(isClosed ? 'expandBranch' : 'collapseBranch') + ' · ' + fullName,
        });
        btn.append(
          svgEl('rect', { x: -w / 2, y: -16, width: w, height: 32, rx: 16 }),
          svgEl('path', { d: isClosed ? 'M-5 2L0 -3L5 2' : 'M-5 -2L0 3L5 -2', transform: `translate(${15 - w / 2},0)` }),
          svgEl('text', { class: 'collapse-label', x: 9, y: 0.5, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, String(dCount)),
        );
        const onFold = (e) => { e.stopPropagation(); mobileToggleFamily(id); };
        btn.addEventListener('click', onFold);
        btn.addEventListener('keydown', (e) => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); onFold(e); } });
        g.appendChild(btn);
      }
      g.addEventListener('keydown', e => {
        if(e.target !== g || e.repeat || !['Enter',' '].includes(e.key)) return;
        e.preventDefault();
        openMobilePersonSheet(p);
      });
      g.addEventListener('click', (e) => {
        e.stopPropagation();
        try{ localStorage.setItem(LS.FOCUS, id); }catch{}
        if(!document.documentElement.classList.contains('gen-controls-hidden')) openMobilePersonSheet(p);
      });
      gNodes.appendChild(g);
    }
    window.FT_NODE_POS = nodePositions;
    window.FT_LAST_COUNT = nodePositions.size;
  }

  // The first generation fits a tall half-ellipse on phones. Expanded families
  // and partner groups continue to use the full multi-generation fan layout.
  function portraitFan(vp, model, state, children){
    const {layoutRootId: root, graph, branchOfPerson} = model;
    const links = svgEl('g', {class:'links'});
    const nodes = svgEl('g', {class:'nodes'});
    const colorOf = id => branchOfPerson.get(id)?.color || '#55C9A5';
    const ctx = {graph, K, chosenPatriarchId:root, colorOf, descCount:new Map(), state};
    const pos = new Map([[root, {x:0, y:0}]]);
    const rows = Math.ceil(children.length / 2);
    const radius = Math.max(265, 140 + rows * 100);
    const arc = svgEl('path', {class:'m-fan-arc', d:`M-180 -125 Q-180 -${radius} 0 -${radius} Q180 -${radius} 180 -125`});
    links.append(arc);
    children.forEach((child, index) => {
      const id = String(child.id);
      const rank = Math.min(index, children.length - index - 1);
      const side = Math.sign(index - (children.length - 1) / 2);
      const x = side * (180 - 36 * rank / Math.max(1, rows - 1));
      const y = side ? -(150 + rank * 100) : -radius;
      const path = svgEl('path', {
        class:'m-fan-ray', stroke:colorOf(id),
        d:'M0 0 Q'+(x * .12)+' '+(y * .89)+' '+x+' '+y
      });
      links.append(path);
      pos.set(id,{x,y});
      nodes.append(window.FTRadial.buildRadialNode(ctx,id,x,y,Math.atan2(y,x),1,false,false));
    });
    nodes.append(window.FTRadial.buildRadialNode(ctx,root,0,0,-Math.PI/2,0,false,false));
    vp.append(links,nodes);
    window.FT_NODE_POS = pos;
    window.FT_LAST_COUNT = pos.size;
  }

  function renderMobileFanTree(vp, defs, model, fold){
    const visChildren = buildVisChildren(model, fold);
    const kids = visChildren.get(model.layoutRootId) || [];
    const state = {
      onInfo(person){
        if(!document.documentElement.classList.contains('gen-controls-hidden')) openMobilePersonSheet(person);
      },
    };
    if(RVIEW.portrait && kids.length > 2 &&
       visChildren.size === kids.length + 1 &&
       ![...visChildren.keys()].some(id => model.attachedPartners.get(id)?.length)){
      portraitFan(vp, model, state, kids);
    }else window.FTRadial.renderRadialOrFan({
      mode: 'fan',
      group: vp,
      defs,
      layoutRootId: model.layoutRootId,
      chosenPatriarchId: model.layoutRootId,
      graph: model.graph,
      K,
      gens: model.gens,
      branchOfPerson: model.branchOfPerson,
      treeChildren: visChildren,
      attachedPartners: model.attachedPartners,
      extraParentLinks: model.extraParentLinks,
      minRootWeight: 6,
      state,
    });
    // Decorate every foldable node with its real total descendant count & clickable +N / −N pill,
    // positioned clear of both the node name and any adjacent wife dot/label!
    vp.querySelectorAll('.r-node').forEach(node => {
      const id = node.dataset.personId;
      if(!id || id === model.layoutRootId || !fold.hasKids(id)) return;
      const total = fold.count(id);
      if(!total) return;
      const isClosed = fold.collapsed(id);
      const isFounderSon = node.classList.contains('is-founder-son');
      const pill = node.querySelector('.r-founder-pill');
      const fLbl = node.querySelector('.r-founder-label');
      if(isFounderSon && fLbl){
        const person = model.graph.byId.get(id);
        const [first] = window.FTRadial.splitName2(person ? K.getFullName(person) : id);
        fLbl.textContent = first;
      }
      const txt = (isClosed ? '+' : '\u2212') + total;
      const bw = Math.max(40, 18 + txt.length * 8.5);
      const bh = 32;
      let px = 0, py = 0;
      if(isFounderSon && pill){
        const rightEdge = Number(pill.getAttribute('x')) + Number(pill.getAttribute('width'));
        px = rightEdge - bw / 2 + 8;
        py = Number(pill.getAttribute('y')) + Number(pill.getAttribute('height')) + 10;
        if(!isClosed){
          px = Number(pill.getAttribute('x')) + bw / 2;
          py = Number(pill.getAttribute('y')) - 10;
        }
      }else if(node.classList.contains('is-patriarch')){
        px = 0;
        py = 72;
      }else{
        const lblEl = node.querySelector('.r-label-mid, .r-label-parent, .r-label');
        if(lblEl && lblEl.getBBox){
          try{
            const tb = lblEl.getBBox();
            const isLeft = lblEl.getAttribute('text-anchor') === 'end';
            px = isLeft ? tb.x - bw / 2 - 7 : tb.x + tb.width + bw / 2 + 7;
            py = tb.y + tb.height / 2;
          }catch{
            px = 0; py = 20;
          }
        }else{
          px = 0; py = 20;
        }
      }
      const btn = svgEl('g', {
        class: 'm-fold-pill',
        role: 'button',
        tabindex: '0',
        'aria-expanded': String(!isClosed),
        'aria-label': tr(isClosed ? 'expandBranch' : 'collapseBranch') + ' · ' + K.getFullName(model.graph.byId.get(id)) + ' · ' + total,
        transform: `translate(${px.toFixed(1)},${py.toFixed(1)})`,
      });
      btn.append(
        svgEl('rect', { x: -bw / 2, y: -bh / 2, width: bw, height: bh, rx: bh / 2 }),
        svgEl('text', { x: 0, y: 0.5, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, txt),
      );
      const onFold = (e) => { e.stopPropagation(); mobileToggleFamily(id); };
      btn.addEventListener('click', onFold);
      btn.addEventListener('keydown', (e) => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); onFold(e); } });
      node.appendChild(btn);
    });
  }

  function renderRadialTree(opts = {}){
    const svg = $('#mRadialSvg');
    const vp = $('#mRadialViewport');
    const wrap = $('#mRadialTree');
    if(!svg || !vp || !wrap || !window.FTRadial || !window.FTScheme) return;
    if(!wrap.clientWidth || !wrap.clientHeight) return;

    const mode = getMobileView();
    if(!isTreeMode(mode)) return;
    RVIEW.portrait = wrap.clientHeight > wrap.clientWidth;
    svg.setAttribute('data-mview', mode);
    wrap.setAttribute('data-mview', mode);

    const fullPeople = getPeople();
    const scoped = getActiveScopedTree(fullPeople);
    syncMobileLineageChip(scoped);
    const people = scoped ? scoped.people : fullPeople;
    const branches = getBranches();
    const savedRoot = (scoped && scoped.rootId) ? scoped.rootId : (localStorage.getItem('ft_root_id_v1') || null);
    const model = window.FTRadial.buildSpanningModel(people, branches, savedRoot, K);
    let defs = svg.querySelector('#mRadialDefs');
    if(!defs){
      defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      defs.id = 'mRadialDefs';
      svg.insertBefore(defs, vp);
    }
    defs.replaceChildren();
    vp.replaceChildren();
    if(!model) return;

    const fold = activeFoldState(mode);
    fold.sync(model);
    if(opts.highlightId) fold.reveal(opts.highlightId);

    if(mode === 'fan') renderMobileFanTree(vp, defs, model, fold);
    else renderMobileRootsTree(vp, defs, model, fold);
    syncFoldAllButton();

    if(opts.resetRadial || !opts.keepTransform || !RVIEW.manual){
      fitRadialView();
      if(opts.highlightId && String(opts.highlightId) !== model.layoutRootId && RVIEW.scale < .38){
        focusRadialPerson(String(opts.highlightId));
      }
    }else{
      applyRadialView();
    }
  }

  let _sheetPersonId = null;
  function closePersonSheet(){
    const sh = $('#mPersonSheet');
    if(!sh) return;
    setOverlay(sh, false);
    document.body.classList.remove('m-modal-open');
    _sheetPersonId = null;
  }

  function openMobilePersonSheet(person){
    if(!person) return;
    const id = String(person.id);
    _sheetPersonId = id;
    try{ localStorage.setItem(LS.FOCUS, id); }catch{}

    const fullPeople = getPeople();
    const scoped = getActiveScopedTree(fullPeople);
    const people = scoped ? scoped.people : fullPeople;
    const graph = K.buildGraph(people);
    const live = graph.byId.get(id) || person;

    $('#mPsName').textContent = K.getFullName(live);
    const isDead = K.isDeceased(live);
    const years = [live.birthYear, isDead ? (live.deathYear || '†') : null].filter(Boolean).join(' – ');
    const sexLbl = K.normSex(live) === 'M' ? tr('male') : K.normSex(live) === 'F' ? tr('female') : '';
    const gens = K.computeGenerations(graph, getRootId(people, graph));
    const gNum = gens.get(id);
    $('#mPsMeta').textContent = [years, sexLbl, gNum != null ? tr('generationFmt', gNum + 1) : ''].filter(Boolean).join(' · ');

    const rows = [];
    const pInfo = graph.parentsOf.get(id);
    const father = pInfo?.fatherId ? graph.byId.get(pInfo.fatherId) : null;
    const mother = pInfo?.motherId ? graph.byId.get(pInfo.motherId) : null;
    const legacyParent = !father && !mother && pInfo?.legacyParentId ? graph.byId.get(pInfo.legacyParentId) : null;
    if(father) rows.push(`Հայր՝ <b>${escH(K.getFullName(father))}</b>`);
    if(mother) rows.push(`Մայր՝ <b>${escH(K.getFullName(mother))}</b>`);
    if(legacyParent) rows.push(`Ծնող՝ <b>${escH(K.getFullName(legacyParent))}</b>`);
    const kids = graph.childrenOf.get(id) || [];
    if(kids.length) rows.push(`Երեխաներ՝ <b>${kids.length}</b>`);
    if(live.spouse) rows.push(`Կողակից՝ <b>${escH(live.spouse)}</b>`);
    if(live.note) rows.push(`<span>${escH(live.note)}</span>`);
    $('#mPsDetails').innerHTML = rows.map(r => `<div>${r}</div>`).join('');

    const editable = canMobileEdit(live);
    const canDel = editable && !kids.length && !(graph.unionsOf.get(id)?.length) && id !== getRootId(people, graph) && people.length > 1;
    const mvState = K.getSiblingMoveState ? K.getSiblingMoveState(fullPeople, id) : { canLeft:false, canRight:false };
    $('#mPsEdit').hidden = !editable;
    $('#mPsAddChild').hidden = !editable;
    if($('#mPsAddMulti')) $('#mPsAddMulti').hidden = !(editable && !live.isSpouseCard);
    if($('#mPsMoveLeft')){
      $('#mPsMoveLeft').textContent = tr('moveBranchLeft');
      $('#mPsMoveLeft').hidden = !(editable && (mvState.canLeft || mvState.canRight));
      $('#mPsMoveLeft').disabled = !mvState.canLeft;
    }
    if($('#mPsMoveRight')){
      $('#mPsMoveRight').textContent = tr('moveBranchRight');
      $('#mPsMoveRight').hidden = !(editable && (mvState.canLeft || mvState.canRight));
      $('#mPsMoveRight').disabled = !mvState.canRight;
    }
    const tbBtn = $('#mPsToggleBranch');
    if(tbBtn){
      const st = activeFoldState();
      const mode = getMobileView();
      const showTb = isTreeMode(mode) && id !== st.rootId() && st.hasKids(id);
      tbBtn.hidden = !showTb;
      if(showTb){
        const cnt = st.count(id);
        tbBtn.textContent = st.collapsed(id) ? `${tr('expandBranch')} (+${cnt})` : tr('collapseBranch');
      }
    }
    $('#mPsDelete').hidden = !canDel;

    const sh = $('#mPersonSheet');
    setOverlay(sh, true);
    document.body.classList.add('m-modal-open');
  }

  async function moveMobileBranch(personId, dir){
    if(!K.moveSiblingOrder) return;
    const fullPeople = getPeople();
    const target = byId(fullPeople, personId);
    if(!target || !canMobileEdit(target)) return toast('Այս գործողությունը թույլատրված չէ։');
    const res = K.moveSiblingOrder(fullPeople, personId, dir);
    if(!res?.ok) return;
    if(!setPeople(res.people, getBranches())) return;
    notifySave(tr(dir < 0 ? 'branchMovedLeft' : 'branchMovedRight'));
    renderActiveTree({ highlightId: String(personId), keepTransform: true });
    if($('#mPersonSheet')?.classList.contains('is-open')) openMobilePersonSheet(target);
  }

  let mCollabItems = [];
  let mCollabBusy = false;
  let mCollabLastCreds = '';

  function genMobilePass(len = 14){
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$';
    const buf = new Uint8Array(len);
    (window.crypto || crypto).getRandomValues(buf);
    let out = '';
    for(let i = 0; i < len; i += 1) out += chars[buf[i] % chars.length];
    return out;
  }

  function mobileBranchOptions(chosenKey){
    const people = getPeople();
    const branches = getBranches();
    const savedRoot = localStorage.getItem('ft_root_id_v1') || null;
    const list = K?.computeTreeStats ? (K.computeTreeStats(people, branches, savedRoot)?.branches || []) : [];
    const opts = ['<option value="">Ամբողջ տոհմածառը</option>'];
    for(const b of list){
      opts.push(`<option value="${escH(b.key)}" data-name="${escH(b.name)}">${escH(b.name)} (${b.total})</option>`);
    }
    if(chosenKey && !list.some(b => b.key === chosenKey)){
      opts.push(`<option value="${escH(chosenKey)}">${escH(chosenKey)}</option>`);
    }
    return { html: opts.join(''), list };
  }

  function showMobileCollabSecret(username, password){
    const box = $('#mCollabSecret');
    const url = `${location.origin}/login`;
    mCollabLastCreds = `${url}\nՄուտքանուն: ${username}\nԳաղտնաբառ: ${password}`;
    if($('#mCollabSecUrl')) $('#mCollabSecUrl').textContent = url;
    if($('#mCollabSecUser')) $('#mCollabSecUser').textContent = username;
    if($('#mCollabSecPass')) $('#mCollabSecPass').textContent = password;
    if(box) box.hidden = false;
  }

  function renderMobileCollabList(){
    const listEl = $('#mCollabList');
    const countEl = $('#mCollabCount');
    if(countEl) countEl.textContent = `${mCollabItems.length} / 10`;
    if(!listEl) return;
    if(!mCollabItems.length){
      listEl.innerHTML = `<div class="m-hint">${escH(tr('collabEmpty'))}</div>`;
      return;
    }
    listEl.replaceChildren();
    for(const c of mCollabItems){
      const card = document.createElement('div');
      card.className = 'cu-card' + ((c.disabled || c.expired) ? ' is-paused' : '');
      const statusCls = c.expired ? 'is-exp' : c.disabled ? 'is-off' : 'is-on';
      const statusTxt = c.expired ? tr('collabStatusExpired') : c.disabled ? tr('collabStatusPaused') : tr('collabStatusActive');
      const roleCls = c.role === 'edit' ? 'is-edit' : 'is-view';
      const roleTxt = c.role === 'edit' ? tr('collabRoleEdit') : tr('collabRoleView');
      const scopeTxt = c.scopeName || c.scopeClan || 'Ամբողջ տոհմածառը';
      const { html: scopeOpts } = mobileBranchOptions(c.scopeClan || '');
      card.innerHTML = `
        <div class="cu-card-top">
          <div>
            <strong>${escH(c.fullName)}</strong>
            <span class="cu-user-handle">@${escH(c.username)}</span>
          </div>
          <div class="cu-badges">
            <span class="cu-badge ${roleCls}">${escH(roleTxt)}</span>
            <span class="cu-badge ${statusCls}">${escH(statusTxt)}</span>
          </div>
        </div>
        <div class="cu-meta-row">
          <span>${escH(scopeTxt)}</span>
          <span>•</span>
          <span>${c.expiresAt ? escH(new Date(c.expiresAt).toLocaleDateString()) : 'Անժամկետ'}</span>
        </div>
        <div class="cu-card-controls">
          <select class="cu-row-role" aria-label="Role">
            <option value="view">${escH(tr('collabRoleView'))}</option>
            <option value="edit">${escH(tr('collabRoleEdit'))}</option>
          </select>
          <select class="cu-row-scope" aria-label="Scope">${scopeOpts}</select>
          <button type="button" data-act="toggle">${escH(c.disabled ? tr('collabEnable') : tr('collabPause'))}</button>
          <button type="button" data-act="reset">${escH(tr('collabResetPass'))}</button>
          <button type="button" class="danger" data-act="revoke">${escH(tr('collabDelete'))}</button>
        </div>
      `;
      const rSel = card.querySelector('.cu-row-role');
      const sSel = card.querySelector('.cu-row-scope');
      if(rSel) rSel.value = c.role === 'edit' ? 'edit' : 'view';
      if(sSel) sSel.value = c.scopeClan || '';
      rSel?.addEventListener('change', () => runMobileCollabManage({ action: 'update', slot: c.slot, role: rSel.value === 'edit' ? 'edit' : 'view' }));
      sSel?.addEventListener('change', () => {
        const val = sSel.value || null;
        const nm = val ? (sSel.selectedOptions?.[0]?.dataset?.name || sSel.selectedOptions?.[0]?.textContent || val) : null;
        runMobileCollabManage({ action: 'update', slot: c.slot, scopeClan: val, scopeName: nm });
      });
      card.querySelector('[data-act="toggle"]')?.addEventListener('click', () => runMobileCollabManage({ action: 'update', slot: c.slot, disabled: !c.disabled }));
      card.querySelector('[data-act="reset"]')?.addEventListener('click', async () => {
        const nextPass = prompt(`Նոր գաղտնաբառ @${c.username} համար (10+ նիշ).`, genMobilePass());
        if(nextPass === null) return;
        if(nextPass.length < 10) return toast('Գաղտնաբառը պետք է լինի առնվազն 10 նիշ։');
        const res = await runMobileCollabManage({ action: 'reset_password', slot: c.slot, password: nextPass });
        if(res?.ok){ showMobileCollabSecret(c.username, nextPass); toast('Գաղտնաբառը թարմացվեց ✅'); }
      });
      card.querySelector('[data-act="revoke"]')?.addEventListener('click', async () => {
        if(!confirm(`Հեռացնե՞լ @${c.username} մուտքը։`)) return;
        await runMobileCollabManage({ action: 'revoke', slot: c.slot });
        toast('Հեռացվեց ✅');
      });
      listEl.appendChild(card);
    }
  }

  async function runMobileCollabManage(payload){
    if(mCollabBusy || !window.FTUsers?.manageCollaborators) return null;
    mCollabBusy = true;
    const submitBtn = $('#mCollabSubmit');
    const st = $('#mCollabStatus');
    if(submitBtn) submitBtn.disabled = true;
    if(st) st.textContent = 'Պահպանվում է…';
    try{
      const res = await window.FTUsers.manageCollaborators(payload);
      mCollabItems = Array.isArray(res?.collaborators) ? res.collaborators : mCollabItems;
      if(st) st.textContent = '';
      renderMobileCollabList();
      return res;
    }catch(err){
      const msg = err?.message || 'Սխալ';
      if(st) st.textContent = msg;
      toast(msg);
      return null;
    }finally{
      mCollabBusy = false;
      if(submitBtn) submitBtn.disabled = false;
    }
  }

  async function openMobileCollabModal(){
    if(!isMobileOwner()) { toast('Հասանելի է միայն հաշվի սեփականատիրոջը։'); return; }
    const m = $('#mCollabModal');
    if(!m) return;
    openDrawer(false);
    const scopeSel = $('#mCollabScope');
    if(scopeSel){
      scopeSel.innerHTML = mobileBranchOptions('').html;
    }
    const passInp = $('#mCollabPass');
    if(passInp && !passInp.value) passInp.value = genMobilePass();
    setOverlay(m, true);
    document.body.classList.add('m-modal-open');
    if(window.FTUsers?.listCollaborators){
      const st = $('#mCollabStatus');
      if(st) st.textContent = 'Բեռնվում է…';
      try{
        const res = await window.FTUsers.listCollaborators();
        mCollabItems = Array.isArray(res?.collaborators) ? res.collaborators : [];
        if(st) st.textContent = '';
        renderMobileCollabList();
      }catch(err){
        if(st) st.textContent = err?.message || 'Չհաջողվեց բեռնել';
      }
    }
  }

  function closeMobileCollabModal(){
    const m = $('#mCollabModal');
    if(!m) return;
    setOverlay(m, false);
    document.body.classList.remove('m-modal-open');
  }

  function renderFocusTree({highlightId}={}){
    const wrap = $('#mFocusTree');
    const nodes = $('#mFocusNodes');
    const fullPeople = getPeople();
    const scoped = getActiveScopedTree(fullPeople);
    syncMobileLineageChip(scoped);
    const people = scoped ? scoped.people : fullPeople;
    const graph = K.buildGraph(people);
    const id = scoped && (!graph.byId.has(localStorage.getItem(LS.FOCUS))) ? scoped.rootId : getFocusId(people,graph);
    const focus = graph.byId.get(id);
    clearFocusTree();
    if(!focus) return;
    const W = wrap.clientWidth, H = wrap.clientHeight;
    if(!W || !H) return;
    const children = graph.childrenOf.get(id) || [];
    const parents = graph.parentsOf.get(id);
    const gap = 10;
    const columns = Math.min(5,Math.max(2,Math.floor((W-12)/158)));
    const width = Math.min(180,Math.floor((W-24-gap*(columns-1))/columns));
    const limit = columns * (H >= 540 ? 2 : 1);
    const shown = children.slice(0,limit);
    const highlight = children.find(p=>p.id === highlightId);
    if(highlight && !shown.includes(highlight)) shown[shown.length-1] = highlight;
    const canDelete = !children.length && !graph.unionsOf.get(id)?.length && id !== getRootId(people,graph);
    const main = elNode(focus,Math.min(W-24,280),{focus:true,canDelete});
    const rows = [];
    function row(cards,spacing){
      nodes.append(...cards);
      const height = Math.max(...cards.map(card=>card.offsetHeight || 82));
      rows.push({cards,height,spacing:rows.length ? spacing : 0});
    }
    if(children.length>shown.length){
      const more = elBubble('+'+(children.length-shown.length),0,0,()=>openSearch(true,id));
      more.setAttribute('aria-label','Բոլոր երեխաները՝ '+children.length);
      row([more],0);
    }
    for(let i=0;i<shown.length;i+=columns){
      row(shown.slice(i,i+columns).map(p=>elNode(p,width)),gap);
    }
    const space = H<430 ? 18 : 40;
    row([main],space);
    if(parents?.all.length){
      row(parents.all.map(pid=>{
        const p = graph.byId.get(pid);
        const relation = pid===parents.fatherId ? 'Հայր' : pid===parents.motherId ? 'Մայր' :
          {M:'Հայր',F:'Մայր',U:'Ծնող'}[K.normSex(p)];
        return elNode(p,width,{relation});
      }),space);
    }
    const total = rows.reduce((sum,r)=>sum+r.height+r.spacing,0);
    let top = (H-total)/2;
    const cx = W/2;
    let cy;
    const links = [];
    for(const {cards,height,spacing} of rows){
      const y = top+spacing+height/2;
      cards.forEach((el,i)=>{
        const x = cx+(i-(cards.length-1)/2)*(width+gap);
        el.style.left = x+'px';
        el.style.top = y+'px';
        if(el===main) cy = y;
        else if(el.classList.contains('m-node')) links.push({x,y});
      });
      top += height+spacing;
    }
    for(const {x,y} of links) drawLine(cx,cy,x,y,{active:y>cy});
    if (!VIEW.manual) {
      VIEW.scale = Math.max(.3,Math.min(1,(H-12)/total));
      VIEW.x = cx*(1-VIEW.scale);
      VIEW.y = H/2*(1-VIEW.scale);
    }
    applyView();
  }

  function renderSearch(q){
    const results = $('#mSearchResults');
    results.replaceChildren();
    const fullPeople = getPeople();
    const scoped = getActiveScopedTree(fullPeople);
    const people = scoped ? scoped.people : fullPeople;
    const graph = K.buildGraph(people);
    const pool = searchParent ? graph.childrenOf.get(searchParent) || [] : people;
    const query = q.trim().toLowerCase();
    if(query || searchParent){
      for(const p of pool){
        const name = K.getFullName(p);
        const parents = graph.parentsOf.get(String(p.id)).all.map(id=>K.getFullName(graph.byId.get(id)));
        if(query && ![name,...parents].some(s=>s.toLowerCase().includes(query))) continue;
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'm-res';
        const title = document.createElement('strong');
        title.textContent = name;
        const sub = document.createElement('small');
        sub.textContent = [p.birthYear,parents.join(' · ')].filter(Boolean).join('  /  ');
        item.append(title,sub);
        item.addEventListener('click',()=>{
          openSearch(false);
          setFocus(String(p.id));
        });
        results.appendChild(item);
      }
    }
    if(!results.childElementCount){
      results.textContent = query || searchParent ? 'Ոչինչ չի գտնվել։' : 'Մուտքագրեք անունը կամ ազգանունը։';
    }
  }

  let photoRequest = 0;
  function cancelPhoto(){
    photoRequest++;
    $('#mAddSave').disabled = false;
  }

  function wireUI(){
    $('#mAddSave').addEventListener('click',saveAddModal);
    $('#mAddCancel').addEventListener('click',closeAddModal);
    $('#mDeleteSave').addEventListener('click',confirmDelete);
    $('#mDeleteCancel').addEventListener('click',closeDeleteConfirm);
    $('#mAddModal .m-modal-dim').addEventListener('click',closeAddModal);
    $('#mConfirmModal .m-modal-dim').addEventListener('click',closeDeleteConfirm);
    document.addEventListener('keydown',e=>{
      if(e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      if($('#mLineagePopover') && !$('#mLineagePopover').hidden) closeLineagePopover();
      else if($('#mCollabModal.is-open')) closeMobileCollabModal();
      else if($('#mPersonSheet.is-open')) closePersonSheet();
      else if($('#mShareModal.is-open')) closeMobileShare();
      else if($('#mAddModal.is-open')) closeAddModal();
      else if($('#mConfirmModal.is-open')) closeDeleteConfirm();
      else if($('#mSearchSheet.is-open')) openSearch(false);
      else openDrawer(false);
    });
    document.addEventListener('click', async e=>{
      const link = e.target.closest('.m-drawer a[href],.m-nav[data-action="backup"]');
      if(!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if(await window.FTGenSync.pushNow()) location.href = link.href || '/gen/backup.html?view=mobile';
    });
    $('#mAddBirth').addEventListener('change',e=>{
      _mDateState.birth.touched = true;
      _mDateState.birth.cleared = !e.target.value;
      updateMobileDateHints();
    });
    $('#mAddDeath').addEventListener('change',e=>{
      _mDateState.death.touched = true;
      _mDateState.death.cleared = !e.target.value;
      if(e.target.value) $('#mAddDeceased').value = 'true';
      updateMobileDateHints();
    });
    $$('[data-mclear-date]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        const kind = btn.dataset.mclearDate === 'death' ? 'death' : 'birth';
        const inp = kind === 'death' ? $('#mAddDeath') : $('#mAddBirth');
        if(inp) inp.value = '';
        _mDateState[kind].touched = true;
        _mDateState[kind].cleared = true;
        updateMobileDateHints();
      });
    });
    $('#mAddDeceased').addEventListener('change',e=>{
      if(e.target.value === 'false'){
        $('#mAddDeath').value = '';
        _mDateState.death.touched = true;
        _mDateState.death.cleared = true;
        updateMobileDateHints();
      }
    });
    const photoFile = $('#mAddPhotoFile');
    const photoInput = $('#mAddPhoto');
    photoFile.addEventListener('change',async ()=>{
      const file = photoFile.files[0];
      if(!file) return;
      const request = ++photoRequest;
      $('#mAddSave').disabled = true;
      try{
        const url = await compressMobilePhoto(file);
        if(request !== photoRequest) return;
        photoInput.value = url;
        setMobilePhotoPreview(url);
        toast('Լուսանկարը պատրաստ է։');
      }catch(e){
        if(request === photoRequest){
          photoFile.value = '';
          toast(e?.message || 'Նկարի սխալ');
        }
      }finally{
        if(request === photoRequest) $('#mAddSave').disabled = false;
      }
    });
    photoInput.addEventListener('input',()=>{
      cancelPhoto();
      photoFile.value = '';
      setMobilePhotoPreview(photoInput.value);
    });
    $('#mAddPhotoClear').addEventListener('click',()=>{
      photoInput.value = '';
      photoInput.dispatchEvent(new Event('input'));
    });
    document.addEventListener('click', (e)=>{
      const act = e.target.closest('[data-action]')?.dataset.action;
      if(act==='menu') openDrawer(true);
      if(act==='search') openSearch(true);
      if(act==='home') setFocus(getRootId(getPeople()), { fit: true });
      if(act==='close-search') openSearch(false);
      if(act==='close-menu') openDrawer(false);
      if(act==='close-ps') closePersonSheet();

      const mviewBtn = e.target.closest && e.target.closest('#mModeBar [data-mview]');
      if(mviewBtn){
        setMobileView(mviewBtn.dataset.mview, { resetRadial: true });
        return;
      }

      // segmented background
      const modeBtn = e.target.closest && e.target.closest('[data-bg-mode] button[data-mode]');
      if(modeBtn){
        const mode = (modeBtn.getAttribute('data-mode')||'dark').toLowerCase();
        background.set(mode);
        applyPrefs();
        return;
      }
      const animBtn = e.target.closest && e.target.closest('[data-bg-anim] button[data-anim]');
      if(animBtn){
        const anim = (animBtn.getAttribute('data-anim')||'off').toLowerCase();
        localStorage.setItem(LS.BG_ANIM, (anim==='anim1'||anim==='anim2') ? anim : 'off');
        applyPrefs();
        return;
      }
    });

    const inp = $('#mSearchInput');
    if(inp){
      inp.addEventListener('input', ()=>renderSearch(inp.value));
    }

    $('#mLineageClear')?.addEventListener('click', ()=>{
      activeLineageKey = null;
      resetView();
      RVIEW.manual = false;
      renderMobileLineageDrawer();
      renderActiveTree({ resetRadial: true });
    });
    $('#mLangSelect')?.addEventListener('change', (e)=>applyMobileLang(e.target.value));
    $('#mLnAutoCreate')?.addEventListener('click', ()=>{
      if(!isMobileOwner() || !canMobileEdit(null)) return;
      const res = K.ensureSonLineages(getPeople().slice(), getBranches(), localStorage.getItem('ft_root_id_v1'));
      if(!setPeople(res.people, res.branches)) return;
      notifySave(tr('lineageCreatedMsg', res.createdCount));
      renderMobileLineageDrawer();
      renderActiveTree({ keepTransform: true });
    });
    $('#mLnAutoSurnames')?.addEventListener('click', ()=>{
      if(!isMobileOwner() || !canMobileEdit(null)) return;
      const curPeople = getPeople().slice();
      const curBranches = getBranches().map(x=>({...x}));
      const rootId = localStorage.getItem('ft_root_id_v1');
      const preview = K.applyLineageSurnames(curPeople, curBranches, rootId, { generateFromName: true, dryRun: true });
      if(!preview.changedCount) return toast(tr('lineageNoSurnamesMsg'));
      if(!confirm(tr('lineageApplyConfirm', preview.changedCount))) return;
      const nextBranches = curBranches.map(br=>({
        ...br,
        surname: br.surname || preview.branchSurnames[br.clan] || '',
        autoSurname: br.autoSurname === true || Boolean(preview.branchSurnames[br.clan]),
      }));
      const res = K.applyLineageSurnames(curPeople, nextBranches, rootId, { generateFromName: true });
      if(!setPeople(res.people, nextBranches)) return;
      notifySave(tr('lineageUpdatedSurnamesMsg', res.changedCount));
      renderMobileLineageDrawer();
      renderActiveTree({ keepTransform: true });
    });
    $('#mPsFocus')?.addEventListener('click', ()=>{
      const id = _sheetPersonId;
      closePersonSheet();
      setMobileView('focus', { render: false });
      if(id) setFocus(id, { animate: false });
      else renderFocusTree();
    });
    $('#mPsToggleBranch')?.addEventListener('click', ()=>{
      const id = _sheetPersonId;
      closePersonSheet();
      if(!id || !isTreeMode()) return;
      mobileToggleFamily(id);
    });
    $('#mPsEdit')?.addEventListener('click', ()=>{
      const id = _sheetPersonId;
      closePersonSheet();
      if(id) openEditModal(id);
    });
    $('#mPsAddChild')?.addEventListener('click', ()=>{
      const id = _sheetPersonId;
      closePersonSheet();
      if(id) openAddModal(id, 1);
    });
    $('#mPsAddMulti')?.addEventListener('click', ()=>{
      const id = _sheetPersonId;
      closePersonSheet();
      if(id) openAddModal(id, 2);
    });
    $('#mPsMoveLeft')?.addEventListener('click', ()=> _sheetPersonId && moveMobileBranch(_sheetPersonId, -1));
    $('#mPsMoveRight')?.addEventListener('click', ()=> _sheetPersonId && moveMobileBranch(_sheetPersonId, 1));
    $('#mBulkBar')?.querySelectorAll('[data-mbulk]').forEach(btn=>{
      btn.addEventListener('click', ()=> renderMobileBulkRows(Number(btn.dataset.mbulk) || 1));
    });
    $('#mChildCount')?.addEventListener('input', (e)=>{
      const n = Math.max(1, Math.min(20, Math.round(Number(e.target.value) || 1)));
      renderMobileBulkRows(n);
    });
    $('#mPsDelete')?.addEventListener('click', ()=>{
      const id = _sheetPersonId;
      closePersonSheet();
      if(id) openDeleteConfirm(id);
    });
    $('#mCollabOpen')?.addEventListener('click', openMobileCollabModal);
    $('#mCollabDim')?.addEventListener('click', closeMobileCollabModal);
    $('#mCollabClose')?.addEventListener('click', closeMobileCollabModal);
    $('#mCollabGen')?.addEventListener('click', ()=>{
      const inp = $('#mCollabPass');
      if(inp) inp.value = genMobilePass();
    });
    $('#mCollabCopy')?.addEventListener('click', async ()=>{
      if(!mCollabLastCreds) return;
      try{ await navigator.clipboard.writeText(mCollabLastCreds); toast('Պատճենվեց ✅'); }
      catch{ prompt('Պատճենեք մուտքի տվյալները.', mCollabLastCreds); }
    });
    $('#mCollabForm')?.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const fullName = ($('#mCollabName')?.value || '').trim();
      const username = ($('#mCollabUser')?.value || '').trim();
      const password = String($('#mCollabPass')?.value || '');
      const role = $('#mCollabRole')?.value === 'edit' ? 'edit' : 'view';
      const days = Number($('#mCollabDays')?.value || 30);
      const scopeSel = $('#mCollabScope');
      const scopeClan = scopeSel?.value ? scopeSel.value : null;
      const scopeName = scopeClan ? (scopeSel.selectedOptions?.[0]?.dataset?.name || scopeClan) : null;
      if(!fullName || !username) return toast('Լրացրեք անունը և մուտքանունը։');
      if(password.length < 10) return toast('Գաղտնաբառը պետք է լինի առնվազն 10 նիշ։');
      const res = await runMobileCollabManage({
        action: 'create',
        fullName,
        username,
        password,
        role,
        days: [0, 7, 30, 90].includes(days) ? days : 30,
        scopeClan,
        scopeName,
      });
      if(res?.ok){
        showMobileCollabSecret(res.collaborator?.username || username.toLowerCase(), password);
        if($('#mCollabName')) $('#mCollabName').value = '';
        if($('#mCollabUser')) $('#mCollabUser').value = '';
        if($('#mCollabPass')) $('#mCollabPass').value = genMobilePass();
        toast('Օգտատերը ստեղծվեց ✅');
      }
    });
    $('#mShareDim')?.addEventListener('click', closeMobileShare);
    $('#mShareCancel')?.addEventListener('click', closeMobileShare);
    $('#mShareCreate')?.addEventListener('click', submitMobileShare);
    $('#mShareCopy')?.addEventListener('click', async ()=>{
      const inp = $('#mShareUrl');
      if(!inp?.value) return;
      try { await navigator.clipboard.writeText(inp.value); toast(tr('shareCopied')); }
      catch { inp.select(); toast(tr('shareCopyManual')); }
    });
  }

  let background;
  async function boot(){
    background = window.FTDaylight.watch(LS.BG_MODE, (light, choice) => {
      document.body.classList.toggle('bg-light', light);
      document.body.classList.toggle('bg-dark', !light);
      document.querySelectorAll('[data-bg-mode] [data-mode]').forEach(button => {
        button.classList.toggle('is-active', button.dataset.mode === choice);
      });
    });
    if (!await window.FTGenSync.ready) return;
    LS.FOCUS += ":" + window.FTGenSync.getUserId();
    applyPrefs();
    try { applyMobileLang(localStorage.getItem('ft_lang_v1') || 'hy'); } catch {}

    initSwitches();
    initColorPickers();
    if(!isMobileOwner()){
      const collabBtn = $('#mCollabOpen');
      if(collabBtn) collabBtn.hidden = true;
      const navBk = $('.m-nav[data-action="backup"]');
      if(navBk) navBk.hidden = true;
      const expBtn = $('[data-action="export"]');
      if(expBtn) expBtn.hidden = true;
      const acBtn = $('#mLnAutoCreate');
      if(acBtn) acBtn.hidden = true;
      const asBtn = $('#mLnAutoSurnames');
      if(asBtn) asBtn.hidden = true;
    }
    setMobileView(getMobileView(), { render: false });
    renderMobileLineageDrawer();
    if(window.visualViewport){
      const viewport = window.visualViewport;
      function fitKeyboard(){
        document.body.style.setProperty('--screen-height',viewport.height+'px');
        document.body.style.setProperty('--screen-bottom',Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop)+'px');
      }
      viewport.addEventListener('resize',fitKeyboard);
      viewport.addEventListener('scroll',fitKeyboard);
      fitKeyboard();
    }
    initPanZoom();
    initRadialPanZoom();
    wireUI();
    tickClock();
    setInterval(tickClock, 1000*20);
    // render after first frame so layout has sizes
    requestAnimationFrame(()=>{ renderActiveTree({ resetRadial: true }); });
    if(window.ResizeObserver){
      new ResizeObserver(()=>{
        if(!isTreeMode()) renderFocusTree();
      }).observe($('#mFocusTree'));
      new ResizeObserver(([entry])=>{
        const {width, height} = entry.contentRect;
        if(!isTreeMode() || !width || !height) return;
        if(!$('#mRadialViewport')?.childElementCount || RVIEW.portrait !== (height > width)){
          renderRadialTree({ resetRadial: true });
        }else if(!RVIEW.manual) fitRadialView();
      }).observe($('#mRadialTree'));
    }else window.addEventListener('resize', ()=>renderActiveTree({ keepTransform: true }));
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
