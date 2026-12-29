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

  function canMobileEdit(person){
    if(getMobileView() === 'radial') return false;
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
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    document.body.classList.add('m-modal-open');
  }

  function closeMobileShare(){
    const m = $('#mShareModal');
    if(!m) return;
    m.classList.remove('is-open');
    m.setAttribute('aria-hidden', 'true');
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
  function openDrawer(on){
    const dim = $('.m-dim');
    const dr  = $('.m-drawer');
    if(dim) dim.classList.toggle('is-open', !!on);
    if(dr){ dr.classList.toggle('is-open', !!on); dr.inert = !on; }
    if(dim) dim.setAttribute('aria-hidden', on ? 'false' : 'true');
    if(dr)  dr.setAttribute('aria-hidden', on ? 'false' : 'true');
  }

  let searchParent = null;
  function openSearch(on, parentId = null){
    searchParent = on ? parentId : null;
    const sheet = $('#mSearchSheet');
    if(!sheet) return;
    sheet.classList.toggle('is-open', !!on);
    sheet.setAttribute('aria-hidden', on ? 'false' : 'true');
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
    if(getMobileView() === 'radial'){
      try{ localStorage.setItem(LS.FOCUS, String(id)); }catch{}
      renderRadialTree({ highlightId: String(id), keepTransform: !opts.fit });
      if(opts.fit) fitRadialView();
      else focusRadialPerson(String(id));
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

  function elNode(person, width, {focus=false,relation='',canDelete=false}={}){
    const id = String(person.id);
    const el = document.createElement(focus ? 'div' : 'button');
    el.className = 'm-node ' + (focus ? 'is-focus' : 'is-child');
    el.dataset.id = id;
    el.style.width = width+'px';
    if(!focus){
      el.type = 'button';
      el.addEventListener('click',()=>setFocus(id));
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
    if(focus && canMobileEdit(person)){
      const controls = label(el,'m-controls','');
      const mvState = K.getSiblingMoveState ? K.getSiblingMoveState(getPeople(), id) : { canLeft:false, canRight:false };
      function action(cls,text,hint,fn,disabled=false){
        const btn = document.createElement('button');
        btn.className = 'm-mini '+cls;
        btn.type = 'button';
        btn.textContent = text;
        btn.disabled = !!disabled;
        btn.setAttribute('aria-label',hint);
        btn.addEventListener('click',()=>fn(id));
        controls.appendChild(btn);
      }
      action('add','+ Երեխա','Ավելացնել երեխա', (pid) => openAddModal(pid, 1));
      if(!person.isSpouseCard) action('multi','+2..','Մի քանի երեխա', (pid) => openAddModal(pid, 2));
      if(mvState.canLeft || mvState.canRight){
        action('move','◀',tr('moveBranchLeft'), (pid) => moveMobileBranch(pid, -1), !mvState.canLeft);
        action('move','▶',tr('moveBranchRight'), (pid) => moveMobileBranch(pid, 1), !mvState.canRight);
      }
      action('edit','✎','Խմբագրել',openEditModal);
      if(canDelete) action('danger','−','Ջնջել',openDeleteConfirm);
    }
    return el;
  }

  function setPeople(arr, branches = window.FT.branches || []){
    if(getMobileView() === 'radial') return false;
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
        if(prev[0].birthYear) $('#mAddBirth').value = prev[0].birthYear;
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
      const i4 = document.createElement('input'); i4.type='text'; i4.inputMode='numeric'; i4.maxLength=4; i4.className='mb-birth'; i4.value = s.birthYear || ''; i4.placeholder = '1995';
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
    $('#mAddBirth').value = '';
    $('#mAddDeath').value = '';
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
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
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
    $('#mAddBirth').value = p.birthYear ?? '';
    $('#mAddDeath').value = p.deathYear ?? '';
    const gender = K.normSex(p);
    $('#mAddGender').value = gender === 'U' ? '' : gender.toLowerCase();
    if($('#mAddDeceased')) $('#mAddDeceased').value = (p.deceased || p.deathYear || p.status === 'deceased') ? 'true' : 'false';
    if($('#mAddSpouse')) $('#mAddSpouse').value = p.spouse || '';
    const photoVal = p.photoUrl || p.photo || '';
    if($('#mAddPhoto')) $('#mAddPhoto').value = photoVal;
    if($('#mAddPhotoFile')) $('#mAddPhotoFile').value = '';
    if($('#mAddNote')) $('#mAddNote').value = p.note || '';
    setMobilePhotoPreview(photoVal);
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    document.body.classList.add('m-modal-open');
    m.querySelector('.m-form').scrollTop = 0;
    $('#mAddName').focus({preventScroll:true});
  }

  function closeAddModal(){
    cancelPhoto();
    const m = $('#mAddModal');
    if(!m) return;
    m.classList.remove('is-open');
    m.setAttribute('aria-hidden', 'true');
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
    if(getMobileView() === 'radial') return;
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
        if(by && (!/^\d{1,4}$/.test(by) || Number(by) > curYear)){
          card.querySelector('.mb-birth')?.focus({preventScroll:true});
          return toast('Մուտքագրեք ճիշտ տարեթիվ։');
        }
        const byN = by !== '' ? Math.round(Number(by)) : null;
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
          deathYear: null,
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
    const by = ($('#mAddBirth').value||'').trim();
    const dy = ($('#mAddDeath').value||'').trim();
    const g = $('#mAddGender').value;
    const decSel = $('#mAddDeceased') ? $('#mAddDeceased').value === 'true' : false;
    const spouse = ($('#mAddSpouse')?.value || '').trim();
    const photoUrl = safeMobilePhotoUrl($('#mAddPhoto')?.value || '');
    if(!photoUrl && $('#mAddPhoto').value.trim()) return toast('Ստուգեք լուսանկարի հղումը։');
    const note = ($('#mAddNote')?.value || '').trim();
    const byN = by !== '' && Number.isFinite(Number(by)) ? Math.round(Number(by)) : null;
    const dyN = dy !== '' && Number.isFinite(Number(dy)) ? Math.round(Number(dy)) : null;
    if ([by,dy].some(y => y && (!/^\d{1,4}$/.test(y) || Number(y) > new Date().getFullYear()))) {
      return toast('Մուտքագրեք ճիշտ տարեթիվ։');
    }
    if(byN != null && dyN != null && byN > dyN) return toast('Մահվան տարին չի կարող նախորդել ծննդյան տարուն։');
    const deceased = decSel || dyN !== null;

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
      for(const [field,year] of [['birthDate',byN],['deathDate',dyN]]){
        if(target[field] && Number(target[field].slice(0,4)) !== year){
          target[field] = year == null ? '' : String(year).padStart(4,'0') + target[field].slice(4);
        }
      }
      target.name = name;
      target.birthYear = byN;
      target.deathYear = dyN;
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
      deathYear: dyN,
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
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    document.body.classList.add('m-modal-open');
  }
  function closeDeleteConfirm(){
    const m = $('#mConfirmModal');
    if(!m) return;
    m.classList.remove('is-open');
    m.setAttribute('aria-hidden', 'true');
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
  // Keep the saved "radial" view preference for the new tree.
  const mobileBranches = window.FTBotanical.createState();
  const RVIEW = { x: 0, y: 0, scale: 0.2, manual: false, box: null };

  function getMobileView(){
    const saved = localStorage.getItem(LS.VIEW);
    if(saved === 'focus' || saved === 'radial') return saved;
    return getPeople().length >= 6 ? 'radial' : 'focus';
  }

  function setMobileView(mode, opts = {}){
    const next = mode === 'radial' ? 'radial' : 'focus';
    try{ localStorage.setItem(LS.VIEW, next); }catch{}
    $('#mFocusTree')?.classList.toggle('hidden', next !== 'focus');
    $('#mRadialTree')?.classList.toggle('hidden', next !== 'radial');
    $$('#mModeBar .m-mode-btn').forEach(btn => {
      const on = btn.dataset.mview === next;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    if(opts.render !== false) renderMobileLineageDrawer();
    if(opts.render !== false) renderActiveTree({
      resetRadial: opts.resetRadial !== false,
      highlightId: localStorage.getItem(LS.FOCUS)
    });
  }

  function renderActiveTree(opts = {}){
    if(getMobileView() === 'radial'){
      renderRadialTree(opts);
    }else{
      renderFocusTree(opts);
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
    const scale = Math.max(0.001, Math.min(1.15, Math.min((W - 18) / bb.width, (H - 34) / bb.height)));
    RVIEW.fit = scale;
    RVIEW.scale = scale;
    RVIEW.x = W / 2 - (bb.x + bb.width / 2) * scale;
    RVIEW.y = H / 2 - (bb.y + bb.height / 2) * scale;
    RVIEW.manual = false;
    applyRadialView();
  }

  function zoomRadialBy(factor, cx, cy){
    const wrap = $('#mRadialTree');
    if(!wrap) return;
    const W = wrap.clientWidth, H = wrap.clientHeight;
    const fx = Number.isFinite(cx) ? cx : W / 2;
    const fy = Number.isFinite(cy) ? cy : H / 2;
    const nextScale = Math.max(Math.min(.04, RVIEW.fit || .04), Math.min(3.8, RVIEW.scale * factor));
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
    const nextScale = Math.max(RVIEW.scale, 0.72);
    RVIEW.scale = Math.min(3.8, nextScale);
    RVIEW.x = W / 2 - pt.x * RVIEW.scale;
    RVIEW.y = H / 2 - pt.y * RVIEW.scale;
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
      if(e.button !== 0 || e.target.closest('#mRadialZoomBar')) return;
      if(!pointers.size){ start = ptOf(e); drag = false; }
      else drag = true;
      pointers.set(e.pointerId, ptOf(e));
      if(!e.target.closest('.wood-person')){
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
      const nextScale = Math.max(Math.min(.04, RVIEW.fit || .04), Math.min(3.8, RVIEW.scale * factor));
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
      if(drag && e.detail && !e.target.closest('#mRadialZoomBar')) e.stopPropagation();
    }, true);
    wrap.addEventListener('wheel', e => {
      if(getMobileView() !== 'radial') return;
      e.preventDefault();
      const p = ptOf(e);
      zoomRadialBy(Math.exp(-0.0012 * e.deltaY), p.x, p.y);
    }, { passive: false });

    $('#mZoomIn')?.addEventListener('click', () => zoomRadialBy(1.35));
    $('#mZoomOut')?.addEventListener('click', () => zoomRadialBy(1 / 1.35));
    $('#mZoomFit')?.addEventListener('click', () => fitRadialView());
  }

  function renderRadialTree(opts = {}){
    const svg = $('#mRadialSvg');
    const vp = $('#mRadialViewport');
    const wrap = $('#mRadialTree');
    if(!svg || !vp || !wrap || !window.FTRadial) return;
    if(!wrap.clientWidth || !wrap.clientHeight) return;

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

    mobileBranches.sync(model);
    if(opts.highlightId) mobileBranches.reveal(opts.highlightId);
    const options = {
      K, narrow:wrap.clientWidth < 720,
      selected:opts.highlightId || localStorage.getItem(LS.FOCUS),
      select: person => {
        options.selected = String(person.id);
        try { localStorage.setItem(LS.FOCUS, options.selected); } catch {}
        if(!document.documentElement.classList.contains('gen-controls-hidden')) openMobilePersonSheet(person);
      },
      toggle(id, keyboard) {
        const prev = window.FT_NODE_POS?.get?.(String(id));
        const anchor = prev ? { x: RVIEW.x + prev.x * RVIEW.scale, y: RVIEW.y + prev.y * RVIEW.scale } : null;
        mobileBranches.toggle(id);
        paint();
        const next = window.FT_NODE_POS?.get?.(String(id));
        if (anchor && next) {
          RVIEW.x = anchor.x - next.x * RVIEW.scale;
          RVIEW.y = anchor.y - next.y * RVIEW.scale;
          RVIEW.manual = true;
          applyRadialView();
        }
        if(keyboard) vp.querySelector('[data-person-id="' + CSS.escape(id) + '"] .wood-fold')?.focus({preventScroll:true});
      }
    };
    function paint(){
      const fragment = document.createDocumentFragment();
      window.FT_NODE_POS = window.FTBotanical.render(fragment, model, mobileBranches, options);
      vp.replaceChildren(fragment);
    }
    paint();

    if(opts.resetRadial || !opts.keepTransform || !RVIEW.manual){
      fitRadialView();
    }else{
      applyRadialView();
    }
  }

  let _sheetPersonId = null;
  function closePersonSheet(){
    const sh = $('#mPersonSheet');
    if(!sh) return;
    sh.classList.remove('is-open');
    sh.setAttribute('aria-hidden', 'true');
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
    $('#mPsDelete').hidden = !canDel;

    const sh = $('#mPersonSheet');
    sh.classList.add('is-open');
    sh.setAttribute('aria-hidden', 'false');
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
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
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
    m.classList.remove('is-open');
    m.setAttribute('aria-hidden', 'true');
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
      if($('#mCollabModal.is-open')) closeMobileCollabModal();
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
    $('#mAddDeath').addEventListener('input',e=>{
      $('#mAddDeceased').value = String(!!e.target.value.trim());
    });
    $('#mAddDeceased').addEventListener('change',e=>{
      if(e.target.value === 'false') $('#mAddDeath').value = '';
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
      new ResizeObserver(()=>renderFocusTree()).observe($('#mFocusTree'));
      new ResizeObserver(()=>{
        if(getMobileView() === 'radial'){
          if(!$('#mRadialViewport')?.childElementCount) renderRadialTree({ resetRadial: true });
          else if(!RVIEW.manual) fitRadialView();
        }
      }).observe($('#mRadialTree'));
    }else window.addEventListener('resize', ()=>renderActiveTree({ keepTransform: true }));
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
