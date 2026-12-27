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
  const LS = {
    PEOPLE: 'ft_people_v1',
    FOCUS:  'ft_mobile_focus_id_v1',
    ANIM: 'ft_ui_animations_v1',
    // clock is always shown on mobile now (no toggle)
    BG_MODE: 'ft_mobile_bg_mode_v1',
    BG_ANIM: 'ft_mobile_bg_anim_v1',
    COLOR_ROOT: 'ft_mobile_color_root_v1',
    COLOR_CHILD: 'ft_mobile_color_child_v1',
  };



  function isAdminOn(){
    return !!sessionStorage.getItem('ft_session_v1');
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
    const mode = (localStorage.getItem(LS.BG_MODE) || 'dark').toLowerCase();
    const anim = (localStorage.getItem(LS.BG_ANIM) || 'off').toLowerCase();
    document.body.classList.remove('bg-dark','bg-light','bg-anim1','bg-anim2');
    document.body.classList.add(mode==='light' ? 'bg-light' : 'bg-dark');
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
        btn.classList.toggle('is-active', (btn.getAttribute('data-mode')||'dark').toLowerCase() === (mode==='light'?'light':'dark'));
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
        try{ renderFocusTree(); }catch{}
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
        renderFocusTree();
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
    if(focus && isAdminOn()){
      const controls = label(el,'m-controls','');
      function action(cls,text,hint,fn){
        const btn = document.createElement('button');
        btn.className = 'm-mini '+cls;
        btn.type = 'button';
        btn.textContent = text;
        btn.setAttribute('aria-label',hint);
        btn.addEventListener('click',()=>fn(id));
        controls.appendChild(btn);
      }
      action('add','+ Երեխա','Ավելացնել երեխա',openAddModal);
      action('edit','✎','Խմբագրել',openEditModal);
      if(canDelete) action('danger','−','Ջնջել',openDeleteConfirm);
    }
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

  function openAddModal(parentId){
    if(!isAdminOn()) { toast('Նախ մուտք գործեք։'); return; }
    _modalMode = 'add';
    _addParentId = String(parentId||'');
    _editPersonId = null;
    const m = $('#mAddModal');
    if(!m) return;
    const parent = byId(getPeople(), _addParentId);
    if(!parent) return;
    const relation = { M:'Հայր', F:'Մայր', U:'Ծնող' }[K.normSex(parent)];
    $('#mAddContext').textContent = relation + '՝ ' + K.getFullName(parent);
    $('#mAddSpouse').readOnly = false;
    $('#mAddGender').disabled = false;
    const title = $('#mAddTitle');
    if(title) title.textContent = 'Ավելացնել երեխա';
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
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    document.body.classList.add('m-modal-open');
    m.querySelector('.m-form').scrollTop = 0;
    $('#mAddName').focus({preventScroll:true});
  }

  function openEditModal(personId){
    if(!isAdminOn()) { toast('Նախ մուտք գործեք։'); return; }
    const p = byId(getPeople(), personId);
    if(!p) return;
    _modalMode = 'edit';
    _editPersonId = String(p.id);
    _addParentId = p.parentId || p.fatherId || null;
    const m = $('#mAddModal');
    if(!m) return;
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
  }

  function saveAddModal(){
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
      renderFocusTree({animateIn:false});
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
    if (_addParentId === getRootId(people, graph)) {
      clan = 'branch-' + id;
      branches.push({clan, name, color:K.BRANCH_PALETTE[branches.length % K.BRANCH_PALETTE.length]});
    }
    const child = {
      id,
      name,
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
    };

    people.push(child);
    if(!setPeople(people,branches)) return;
    closeAddModal();
    notifySave('Ավելացվեց');
    renderFocusTree({animateIn:false, highlightId: child.id});
  }

  function openDeleteConfirm(id){
    if(!isAdminOn()) { toast('Նախ մուտք գործեք։'); return; }
    _confirmDeleteId = String(id||'');
    const p = byId(getPeople(), _confirmDeleteId);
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
    renderFocusTree();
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
  function renderFocusTree({highlightId}={}){
    const wrap = $('#mFocusTree');
    const nodes = $('#mFocusNodes');
    const people = getPeople();
    const graph = K.buildGraph(people);
    const id = getFocusId(people,graph);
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
    const people = getPeople();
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
      if($('#mAddModal.is-open')) closeAddModal();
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
      if(act==='home') setFocus(getRootId(getPeople()));
      if(act==='close-search') openSearch(false);
      if(act==='close-menu') openDrawer(false);

      // segmented background
      const modeBtn = e.target.closest && e.target.closest('[data-bg-mode] button[data-mode]');
      if(modeBtn){
        const mode = (modeBtn.getAttribute('data-mode')||'dark').toLowerCase();
        localStorage.setItem(LS.BG_MODE, mode==='light' ? 'light':'dark');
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
  }

  async function boot(){
    if (!await window.FTGenSync.ready) return;
    LS.FOCUS += ":" + window.FTGenSync.getUserId();
    applyPrefs();

    initSwitches();
    initColorPickers();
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
    wireUI();
    tickClock();
    setInterval(tickClock, 1000*20);
    // render after first frame so layout has sizes
    requestAnimationFrame(()=>{ renderFocusTree();  });
    if(window.ResizeObserver){
      new ResizeObserver(()=>renderFocusTree()).observe($('#mFocusTree'));
    }else window.addEventListener('resize', ()=>renderFocusTree());
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
