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

  const LIMIT_CHILDREN = 10; // show up to N children around focus (rest becomes +N bubble)

  
  function isAdminOn(){
    return !!sessionStorage.getItem('ft_session_v1');
  }

  function toast(msg){
    // Visible feedback + also write to the top infobar (requested)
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

    const el = document.createElement('div');
    el.textContent = msg;
    el.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:rgba(2,6,23,.78);color:#fff;padding:10px 12px;border-radius:999px;font-size:13px;z-index:120;backdrop-filter:blur(8px);';
    document.body.appendChild(el);
    setTimeout(()=>{ el.style.opacity='0'; el.style.transition='opacity .25s'; }, 900);
    setTimeout(()=>{ el.remove(); }, 1300);
  }
function jparse(s, fallback){ try{return JSON.parse(s);}catch{ return fallback; } }
  function jstr(v){ try{ return JSON.stringify(v); }catch{ return '[]'; } }
  function readBool(key, def=true){
    const v = localStorage.getItem(key);
    if(v===null) return def;
    return v==='1' || v==='true';
  }
  function writeBool(key, on){ try{ localStorage.setItem(key, on ? '1':'0'); }catch{} }

  // ----- Data (seed) -----
  function ensureSeed(){
    const has = sessionStorage.getItem(LS.PEOPLE);
    if(has && has.length>2) return;
    // Seed from data/people.js if present
    const seed = (window.FT && Array.isArray(window.FT.people)) ? window.FT.people : [];
    if(seed.length){
      sessionStorage.setItem(LS.PEOPLE, jstr(seed));
    } else {
      sessionStorage.setItem(LS.PEOPLE, jstr([]));
    }
  }

  function getPeople(){
    const arr = jparse(sessionStorage.getItem(LS.PEOPLE) || '[]', []);
    const list = Array.isArray(arr) ? arr : [];
    // normalize: desktop uses fatherId, mobile uses parentId
    list.forEach(p=>{
      if(!p) return;
      if((p.parentId==null || p.parentId==='') && p.fatherId!=null && p.fatherId!=='') p.parentId = String(p.fatherId);
      if((p.fatherId==null || p.fatherId==='') && p.parentId!=null && p.parentId!=='') p.fatherId = String(p.parentId);
    });
    return list;
  }

  function getPersonById(people, id){
    return people.find(p=>p && p.id===id) || null;
  }

  function getRootId(people){
    // Prefer explicit root (set from admin action / desktop) if available.
    try{
      const saved = (localStorage.getItem('ft_root_id_v1') || '').trim();
      if(saved && people.some(p=>p && String(p.id)===String(saved))) return String(saved);
    }catch(e){}

    const root = people.find(p=>p && !(p.parentId||p.fatherId)) || people[0];
    return root ? String(root.id) : null;
  }

  function updateColorLabels(){
    const el = document.querySelector('[data-color-label="root"]');
    if(!el) return;
    const people = getPeople();
    const rid = getRootId(people);
    const root = rid ? getPersonById(people, rid) : null;
    const nm = (root && root.name) ? String(root.name).trim() : '';
    el.textContent = 'Տոհմ';
  }

  function getChildren(people, id){
    const sid = String(id);
    return people.filter(p=>p && (String(p.parentId||'')===sid || String(p.fatherId||'')===sid));
  }

  // ----- Admin quick add (mobile) -----
  function nextId(people){
    // numeric string ids are common; fall back to timestamp
    let max = 0;
    for(const p of people){
      const n = Number(p && p.id);
      if(Number.isFinite(n)) max = Math.max(max, n);
    }
    return max ? String(max+1) : String(Date.now());
  }

  function promptAddChild(parentId){
    if(!isAdmin()) return;
    const people = getPeople();
    const parent = getPersonById(people, parentId);
    const name = (prompt('Երեխայի անունը', '') || '').trim();
    if(!name) return;
    const by = (prompt('Ծննդյան տարի (օր. 1999)', '') || '').trim();
    const dy = (prompt('Մահվան տարի (թող դատարկ, եթե կենդանի)', '') || '').trim();
    const g = (prompt('Սեռ՝ m / f (օր. m)', 'm') || '').trim().toLowerCase();

    const child = {
      id: nextId(people),
      name,
      parentId: parentId,
      fatherId: parentId,
      gender: (g==='f' || g==='female' || g==='կ' || g==='woman') ? 'f' : 'm',
    };
    const byN = Number(by);
    const dyN = Number(dy);
    if(Number.isFinite(byN) && by) child.birthYear = byN;
    if(Number.isFinite(dyN) && dy) child.deathYear = dyN;

    child._createdAt = Date.now();
    people.push(child);
    setPeople(people);
    // keep focus on parent; children will appear (ensure new one is visible)
    renderFocusTree({animateIn:true, highlightId: child.id});
    // small feedback
    try{ navigator.vibrate && navigator.vibrate(10); }catch{}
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

  function isAdmin(){
    return isAdminOn();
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

    // labels
    updateColorLabels();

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
    if(dr)  dr.classList.toggle('is-open', !!on);
    if(dim) dim.setAttribute('aria-hidden', on ? 'false' : 'true');
    if(dr)  dr.setAttribute('aria-hidden', on ? 'false' : 'true');
  }

  function openSearch(on){
    const sheet = $('#mSearchSheet');
    if(!sheet) return;
    sheet.classList.toggle('is-open', !!on);
    sheet.setAttribute('aria-hidden', on ? 'false' : 'true');
    if(on){
      const inp = $('#mSearchInput');
      if(inp){ inp.value=''; setTimeout(()=>inp.focus(), 30); }
      renderSearch('');
    }
  }

  // expose for inline fallback
  window.FTMobileUI.openMenu = ()=>openDrawer(true);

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
    toast("Export ✅");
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
  function setFocus(id, opts={}){
    if(!id) return;
    const animate = (opts.animate !== false);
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
      setTimeout(()=>{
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

  function getFocusId(people){
    const saved = localStorage.getItem(LS.FOCUS);
    if(saved && getPersonById(people, saved)) return saved;
    const root = getRootId(people);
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

  // ----- Auto-fit (zoom-out only) -----
  // Ensures all node names are visible without manual zooming.
  // Never zooms in; only zooms out when content doesn't fit.
  function autoFitIfNeeded(){
    const wrap = $('#mFocusTree');
    const nodes = $$('#mFocusNodes .m-node');
    if(!wrap || !nodes.length) return;

    const W = wrap.clientWidth || 0;
    const H = wrap.clientHeight || 0;
    if(W < 10 || H < 10) return;

    const wr = wrap.getBoundingClientRect();
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    for(const n of nodes){
      const r = n.getBoundingClientRect();
      const x1 = r.left - wr.left;
      const y1 = r.top  - wr.top;
      const x2 = x1 + r.width;
      const y2 = y1 + r.height;
      minX = Math.min(minX, x1);
      minY = Math.min(minY, y1);
      maxX = Math.max(maxX, x2);
      maxY = Math.max(maxY, y2);
    }

    const bw = (maxX - minX);
    const bh = (maxY - minY);
    if(!(bw > 0 && bh > 0)) return;

    const pad = 28; // safe padding for rounded cards and bottom nav
    const scaleX = (W - pad*2) / bw;
    const scaleY = (H - pad*2) / bh;

    // Only zoom OUT; cap at current scale and at 1.0
    const target = Math.min(1, VIEW.scale, scaleX, scaleY);

    // If everything already fits, do nothing
    if(!(target < VIEW.scale - 0.001)) return;

    // Respect min scale used elsewhere in this file
    VIEW.scale = Math.max(0.22, target);

    // Center the content inside viewport
    VIEW.x = (W - bw * VIEW.scale) / 2 - (minX * VIEW.scale);
    VIEW.y = (H - bh * VIEW.scale) / 2 - (minY * VIEW.scale);

    applyView();
  }


  function resetView(){
    VIEW.x = 0; VIEW.y = 0; VIEW.scale = 1;
    applyView();
  }

  function initPanZoom(){
    const wrap = $('#mFocusTree');
    if(!wrap) return;
    let dragging = false;
    let lastX = 0, lastY = 0;
    let pinch = false;
    let p0 = null, p1 = null;
    let startScale = 1;
    let startDist = 1;

    function dist(a,b){
      const dx=a.clientX-b.clientX, dy=a.clientY-b.clientY;
      return Math.max(1, Math.hypot(dx,dy));
    }

    wrap.addEventListener('touchstart', (e)=>{
      // Do NOT hijack touches on UI controls (buttons, inputs, menus, modals)
      try{
        const t = e.target;
        if(t && t.closest && t.closest('button,a,input,textarea,select,label,.m-controls,.m-mini,.mMenu,.mPanel,.drawer,.modal,.m-bottom,.m-nav')){
          return;
        }
      }catch{}
      try{ e.preventDefault(); }catch{}
      if(e.touches.length===1){
        dragging = true; pinch=false;
        lastX = e.touches[0].clientX; lastY = e.touches[0].clientY;
      } else if(e.touches.length===2){
        dragging = false; pinch = true;
        p0 = e.touches[0]; p1 = e.touches[1];
        startScale = VIEW.scale;
        startDist = dist(p0,p1);
      }
    }, {passive:false});

    wrap.addEventListener('touchmove', (e)=>{
      // Do NOT hijack touches on UI controls
      try{
        const t = e.target;
        if(t && t.closest && t.closest('button,a,input,textarea,select,label,.m-controls,.m-mini,.mMenu,.mPanel,.drawer,.modal,.m-bottom,.m-nav')){
          return;
        }
      }catch{}
      try{ e.preventDefault(); }catch{}
      if(pinch && e.touches.length===2){
        const d = dist(e.touches[0], e.touches[1]);
        const s = Math.min(2.2, Math.max(.22, startScale * (d/startDist)));
        VIEW.scale = s;
        applyView();
        return;
      }
      if(!dragging || e.touches.length!==1) return;
      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      VIEW.x += (x - lastX);
      VIEW.y += (y - lastY);
      lastX = x; lastY = y;
      applyView();
    }, {passive:false});

    wrap.addEventListener('touchend', (e)=>{
      try{ e.preventDefault(); }catch{}
      if(e.touches.length===0){ dragging=false; pinch=false; }
      if(e.touches.length===1){
        // continue drag with remaining finger
        dragging=true; pinch=false;
        lastX = e.touches[0].clientX; lastY = e.touches[0].clientY;
      }
    }, {passive:false});

    // mouse drag for desktop testing
    wrap.addEventListener('mousedown', (e)=>{
      dragging=true; pinch=false;
      lastX=e.clientX; lastY=e.clientY;
    });
    window.addEventListener('mousemove', (e)=>{
      if(!dragging) return;
      VIEW.x += (e.clientX-lastX);
      VIEW.y += (e.clientY-lastY);
      lastX=e.clientX; lastY=e.clientY;
      applyView();
    });
    window.addEventListener('mouseup', ()=>{ dragging=false; });

    // wheel zoom (desktop)
    wrap.addEventListener('wheel', (e)=>{
      const delta = (e.deltaY || 0);
      const factor = delta > 0 ? 0.92 : 1.08;
      VIEW.scale = Math.min(2.2, Math.max(.22, VIEW.scale * factor));
      applyView();
    }, {passive:false});
  }

  function elNode(person, x, y, opts={}){
    const d = document.createElement('div');
    d.className = 'm-node' + (opts.focus ? ' is-focus' : '') + (opts.child ? ' is-child' : '');
    // color styling
    const cRoot = getComputedStyle(document.documentElement).getPropertyValue('--m-root').trim() || '#7dd3fc';
    const cChild = getComputedStyle(document.documentElement).getPropertyValue('--m-child').trim() || '#c4b5fd';
    if(opts.focus) d.style.boxShadow = `0 18px 40px rgba(2,6,23,.22), 0 0 0 3px color-mix(in srgb, ${cRoot} 35%, transparent)`;
    d.style.borderColor = opts.focus ? `color-mix(in srgb, ${cRoot} 55%, #ffffff)` : `color-mix(in srgb, ${cChild} 25%, #e2e8f0)`;
    d.style.background = opts.focus ? `linear-gradient(180deg, color-mix(in srgb, ${cRoot} 18%, #ffffff), #ffffff)`
                                   : `linear-gradient(180deg, color-mix(in srgb, ${cChild} 14%, #ffffff), #ffffff)`;
    d.style.left = `${x}px`;
    d.style.top  = `${y}px`;
    d.dataset.id = person.id;

    const nameRow = document.createElement('div');
    nameRow.className = 'm-name-row';

    // admin actions: centered overlay controls (+ / ✎ / −)
    if(isAdminOn()){
      d.classList.add('has-controls');
      const ctr = document.createElement('div');
      ctr.className = 'm-controls';

      const btnAdd = document.createElement('button');
      btnAdd.className = 'm-mini';
      btnAdd.type = 'button';
      btnAdd.setAttribute('aria-label','Ավելացնել երեխա');
      btnAdd.title = 'Ավելացնել երեխա';
      btnAdd.textContent = '+';
      btnAdd.addEventListener('click', (ev)=>{ try{ ev.preventDefault(); }catch{} ev.stopPropagation(); openAddModal(person.id); });
      ctr.appendChild(btnAdd);

      const btnEdit = document.createElement('button');
      btnEdit.className = 'm-mini edit';
      btnEdit.type = 'button';
      btnEdit.setAttribute('aria-label','Խմբագրել');
      btnEdit.title = 'Խմբագրել';
      btnEdit.textContent = '✎';
      btnEdit.addEventListener('click', (ev)=>{ try{ ev.preventDefault(); }catch{} ev.stopPropagation(); openEditModal(person.id); });
      ctr.appendChild(btnEdit);

      const btnDel = document.createElement('button');
      btnDel.className = 'm-mini danger';
      btnDel.type = 'button';
      btnDel.setAttribute('aria-label','Ջնջել');
      btnDel.title = 'Ջնջել';
      btnDel.textContent = '−';
      btnDel.addEventListener('click', (ev)=>{ try{ ev.preventDefault(); }catch{} ev.stopPropagation(); openDeleteConfirm(person.id); });
      ctr.appendChild(btnDel);

      d.appendChild(ctr);
    }

    const safePhoto = safeMobilePhotoUrl(person.photoUrl || person.photo);
    if(safePhoto){
      const img = document.createElement('img');
      img.className = 'm-node-avatar';
      img.src = safePhoto;
      img.alt = (person.name ? String(person.name).trim() : '');
      nameRow.appendChild(img);
    }

    const name = document.createElement('div');
    name.className = 'm-name';
    // Avoid "blank" names caused by whitespace-only values in data
    const safeName = ((person && person.name) ? String(person.name).trim() : '');
    name.textContent = safeName || '—';
    nameRow.appendChild(name);

    d.appendChild(nameRow);

    const meta = document.createElement('div');
    meta.className = 'm-meta';
    const by = (person.birthYear ? String(person.birthYear) : '—');
    const dy = (person.deathYear ? String(person.deathYear) : '—');
    const b1 = document.createElement('span');
    b1.className = 'm-badge';
    b1.textContent = `ծն. ${by}`;
    meta.appendChild(b1);
    if(person.deathYear || person.deceased || person.status === 'deceased'){
      const rip = document.createElement('span');
      rip.className = 'm-badge rip';
      rip.textContent = 'RIP';
      meta.appendChild(rip);
      if(person.deathYear){
        const b2 = document.createElement('span');
        b2.className = 'm-badge';
        b2.textContent = `մահ. ${dy}`;
        meta.appendChild(b2);
      }
    }
    if(person.spouse){
      const sp = document.createElement('span');
      sp.className = 'm-badge';
      sp.textContent = `♥ ${String(person.spouse).trim()}`;
      meta.appendChild(sp);
    }
    d.appendChild(meta);
    return d;
  }

  function setPeople(arr){
    sessionStorage.setItem(LS.PEOPLE, JSON.stringify(arr||[]));
    window.FTGenSync?.scheduleSave?.();
  }
  function byId(arr, id){ return arr.find(p=>p && String(p.id)===String(id)); }

  function genMobileId(){
    return 'p_' + Math.random().toString(36).slice(2,8) + Date.now().toString(36).slice(2,6);
  }

  function quickAddChild(parentId){
    openAddModal(parentId);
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
    if(!m) return promptAddChild(_addParentId);
    const title = $('#mAddTitle');
    if(title) title.textContent = 'Ավելացնել երեխա';
    $('#mAddName').value = '';
    $('#mAddBirth').value = '';
    $('#mAddDeath').value = '';
    $('#mAddGender').value = 'm';
    if($('#mAddDeceased')) $('#mAddDeceased').value = 'false';
    if($('#mAddSpouse')) $('#mAddSpouse').value = '';
    if($('#mAddPhoto')) $('#mAddPhoto').value = '';
    if($('#mAddPhotoFile')) $('#mAddPhotoFile').value = '';
    if($('#mAddNote')) $('#mAddNote').value = '';
    setMobilePhotoPreview('');
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    document.body.classList.add('m-modal-open');
    setTimeout(()=>{ try{ $('#mAddName').focus(); }catch{} }, 50);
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
    $('#mAddName').value = p.name || '';
    $('#mAddBirth').value = p.birthYear ?? '';
    $('#mAddDeath').value = p.deathYear ?? '';
    const g = String(p.gender || p.sex || 'm').toLowerCase();
    $('#mAddGender').value = (g === 'f' || g === 'female') ? 'f' : 'm';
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
    setTimeout(()=>{ try{ $('#mAddName').focus(); }catch{} }, 50);
  }

  function closeAddModal(){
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
    const g = ($('#mAddGender').value||'m').trim().toLowerCase();
    const decSel = $('#mAddDeceased') ? $('#mAddDeceased').value === 'true' : false;
    const spouse = ($('#mAddSpouse')?.value || '').trim();
    const photoUrl = safeMobilePhotoUrl($('#mAddPhoto')?.value || '');
    const note = ($('#mAddNote')?.value || '').trim();
    const byN = by !== '' && Number.isFinite(Number(by)) ? Math.round(Number(by)) : null;
    const dyN = dy !== '' && Number.isFinite(Number(dy)) ? Math.round(Number(dy)) : null;
    const deceased = decSel || dyN !== null;

    const people = getPeople();
    if(_modalMode === 'edit' && _editPersonId){
      const target = byId(people, _editPersonId);
      if(!target){ closeAddModal(); return; }
      target.name = name;
      target.birthYear = byN;
      target.deathYear = dyN;
      target.deceased = deceased;
      target.status = deceased ? 'deceased' : 'alive';
      target.gender = (g==='f') ? 'f' : 'm';
      target.sex = (g==='f') ? 'F' : 'M';
      target.spouse = spouse;
      target.photoUrl = photoUrl;
      target.note = note;
      setPeople(people);
      closeAddModal();
      toast('✅ Պահպանվեց');
      renderFocusTree({animateIn:false});
      return;
    }

    if(!_addParentId) return;
    const parentObj = byId(people, _addParentId);
    const child = {
      id: genMobileId(),
      name,
      parentId: _addParentId,
      fatherId: _addParentId,
      clan: parentObj?.clan || null,
      gender: (g==='f') ? 'f' : 'm',
      sex: (g==='f') ? 'F' : 'M',
      birthYear: byN,
      deathYear: dyN,
      deceased,
      status: deceased ? 'deceased' : 'alive',
      spouse,
      photoUrl,
      note,
    };

    people.push(child);
    setPeople(people);
    closeAddModal();
    toast('✅ Ավելացվեց');
    renderFocusTree({animateIn:false, highlightId: child.id});
  }

  function openDeleteConfirm(id){
    if(!isAdminOn()) { toast('Նախ մուտք գործեք։'); return; }
    _confirmDeleteId = String(id||'');
    const p = byId(getPeople(), _confirmDeleteId);
    const label = p ? (p.name||'') : '';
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
    const kids = getChildren(people, id);
    if(!(p.parentId || p.fatherId) && kids.length){
      toast('Նախ ջնջեք կամ տեղափոխեք երեխաներին։');
      return;
    }
    // detach children safely from BOTH fatherId and parentId
    for(const c of people){
      if(String(c.fatherId||'')===String(id)) c.fatherId = p.parentId || p.fatherId || null;
      if(String(c.parentId||'')===String(id)) c.parentId = p.parentId || p.fatherId || null;
    }
    const next = people.filter(x=>String(x.id)!==String(id));
    setPeople(next);

    // if deleted was focus -> fallback to parent or root
    const focus = localStorage.getItem(LS.FOCUS) || '';
    if(String(focus)===String(id)){
      const fallback = byId(next, p.parentId || p.fatherId) || next.find(x=>x.id) || null;
      if(fallback) localStorage.setItem(LS.FOCUS, String(fallback.id));
    }
    toast('🗑️ Ջնջվեց');
    try{ renderFocusTree({animateIn:false}); }catch{}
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
  function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, (c)=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}

function yearOf(v){
  const n = Number(v);
  return (v !== null && v !== undefined && String(v).trim() !== '' && Number.isFinite(n)) ? String(Math.round(n)) : '';
}
function personById(id){
  return getPersonById(getPeople(), String(id));
}
function isFemale(p){
  const g = String(p?.gender || p?.sex || '').trim().toLowerCase();
  return g === 'f' || g === 'female';
}

function updateInfobar(person){
  const el = $("#mInfobar");
  if(!el) return;
  if(!person){ el.textContent = "—"; return; }

  const name = (person.name || "—").trim();
  const birth = yearOf(person.birthYear ?? person.birth ?? person.by);
  const death = yearOf(person.deathYear ?? person.death ?? person.dy);
  const yrs = birth ? (death ? `${birth}–${death}` : `ծն. ${birth}`) : (death ? `մահ. ${death}` : "—");

  const parent = person.fatherId ? personById(person.fatherId) : null;
  const rel = parent ? `— ${parent.name || "—"}ի ${isFemale(person) ? "դուստրը" : "տղան"}` : "";

  const graw = String(person.gender ?? "").toLowerCase();
  const g = graw ? (isFemale(person) ? "կին" : "տղամարդ") : "";

  const addBtn = isAdmin() ? ` <button class="m-mini-add" type="button" data-action="add-child" data-id="${escapeHtml(person.id)}" aria-label="Add child">＋</button>` : '';
  el.innerHTML = `${escapeHtml(name)} <small>${escapeHtml(rel)} · ${escapeHtml(yrs)}${g ? " · "+escapeHtml(g) : ""}</small>${addBtn}`;
}


  function placeArcPoints(n, cx, cy, baseR, anglesDeg, minDist, mode){
    // Start with given angles; increase radius if points overlap too much.
    const pts = [];
    let r = baseR;
    const maxTry = 8;
    for(let t=0;t<maxTry;t++){
      pts.length = 0;
      for(let i=0;i<n;i++){
        const deg = anglesDeg[i];
        const rad = deg * Math.PI/180;
        let ri = r + (i % 2 === 0 ? 10 : -14);
        if(mode==='ring'){
          ri = r + (i % 2 === 0 ? 34 : -22) + Math.sin(i*1.35)*8;
        }
        pts.push({deg, x: cx + Math.cos(rad)*ri, y: cy + Math.sin(rad)*ri});
      }
      // check overlaps
      let ok = true;
      for(let i=0;i<pts.length;i++){
        for(let j=i+1;j<pts.length;j++){
          const dx=pts[i].x-pts[j].x, dy=pts[i].y-pts[j].y;
          if(Math.hypot(dx,dy) < minDist){ ok=false; break; }
        }
        if(!ok) break;
      }
      if(ok) return pts;
      r += 18;
    }
    return pts;
  }
function renderFocusTree(opts={}){
    const wrap = $('#mFocusTree');
    const nodesWrap = $('#mFocusNodes');
    const linesSvg = $('#mFocusLines');
    if(!wrap || !nodesWrap || !linesSvg) return;
    const rect = wrap.getBoundingClientRect();
    const W = rect.width;
    const H = rect.height;

    clearFocusTree();
    linesSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const people = getPeople();
    if(!people.length){
      const msg = document.createElement('div');
      msg.style.cssText='padding:18px;color:#64748b;font-weight:700;text-align:center;';
      msg.textContent='Տվյալներ չկան։ Backup-ից վերականգնի կամ ավելացրու մարդկանց։';
      nodesWrap.appendChild(msg);
      return;
    }

    const focusId = getFocusId(people);
    const focus = getPersonById(people, focusId);
    if(!focus) return;

    // layout anchors (mobile "tree-up" feel)
    // Focus sits lower, children grow cleanly upward without overlapping the focus card.
    const cx = W/2;
    const cy = Math.min(H - 160, Math.max(230, H * 0.64));
    const parentY = Math.min(H - 60, cy + 165); // parent shown below focus (when exists)
    const childRadius = Math.min(W * 0.44, 240);
// parent
    let parent = null;
    if(focus.parentId){
      parent = getPersonById(people, focus.parentId);
    }

    // children (1 generation only)
    const kidsAll = getChildren(people, focus.id);
    // Ensure newly added child is visible even if there are many children
    let kids = kidsAll.slice(0, LIMIT_CHILDREN);
    if(opts && opts.highlightId){
      const hid = String(opts.highlightId);
      const highlighted = kidsAll.find(p=>p && String(p.id)===hid);
      if(highlighted){
        const inSlice = kids.some(p=>p && String(p.id)===hid);
        if(!inSlice){
          // replace last slot with the highlighted node
          kids = kids.slice(0, Math.max(0, LIMIT_CHILDREN-1)).concat([highlighted]);
        }
      }
    }
    const extra = Math.max(0, kidsAll.length - kids.length);

    // nodes
    const focusNode = elNode(focus, cx, cy, {focus:true});
    nodesWrap.appendChild(focusNode);
    if(opts.animateIn){
      focusNode.style.opacity='0';
      focusNode.style.transform='translate(-50%, -50%) scale(.92)';
      requestAnimationFrame(()=>{
        focusNode.style.transition='transform .28s ease, opacity .28s ease';
        focusNode.style.opacity='1';
        focusNode.style.transform='translate(-50%, -50%) scale(1)';
      });
    }


    if(parent){
      const pNode = elNode(parent, cx, parentY, {focus:false});
      nodesWrap.appendChild(pNode);
      drawLine(cx, cy+28, cx,
        parentY-24, {active:true});
    }

    // children positions around the focus (non-overlapping upper arc)
    const n = kids.length;
    if(n){
      // dynamic radius and minimum distance to prevent overlapping focus or sibling cards
      const minDist = 152;
      const baseR = Math.max(185, Math.min(W, H) * 0.30) + Math.max(0, n - 4) * 14;

      // Upper arc (215°..325°) keeps children cleanly ABOVE the focus card even when n=2
      let angles = [];
      const span = n <= 2 ? 76 : Math.min(126, 76 + (n - 2) * 14);
      const startA = 270 - span/2;
      if(n===1){
        angles = [270];
      }else{
        const step = span / (n-1);
        for(let i=0;i<n;i++) angles.push(startA + step*i);
      }

      const pts = placeArcPoints(n, cx, cy, baseR, angles, minDist, 'arc');

      for(let i=0;i<n;i++){
        const x = pts[i].x;
        const y = pts[i].y;
        const k = kids[i];
        const kNode = elNode(k, x, y, {child:true});
        nodesWrap.appendChild(kNode);
        drawLine(cx, cy-28, x, y+28, {active:false});
      }

      if(extra>0){
        const bx = cx;
        const by = Math.min(H-120, cy + baseR + 80);
        const bubble = elBubble(`+${extra}`, bx, by, ()=>{
          openSearch(true);
          const inp = $('#mSearchInput');
          if(inp){ inp.value=''; }
          renderSearch('', focus.id);
        });
        nodesWrap.appendChild(bubble);
      }
    }
// click / tap handling (mobile-safe: distinguish tap vs drag)
    nodesWrap.querySelectorAll('.m-node').forEach(node=>{
      // use pointer events when available to avoid touch/click double-fire and drag-cancelled clicks
      let downX=0, downY=0, downT=0, moved=false;
      const TH=10; // px
      const onDown = (e)=>{
        if(e.target && e.target.closest && e.target.closest('.m-controls, button')) { moved = true; return; }
        moved=false;
        const p = (e.touches && e.touches[0]) ? e.touches[0] : e;
        downX = p.clientX; downY = p.clientY;
        downT = Date.now();
      };
      const onMove = (e)=>{
        if(moved) return;
        const p = (e.touches && e.touches[0]) ? e.touches[0] : e;
        if(Math.abs(p.clientX-downX)>TH || Math.abs(p.clientY-downY)>TH) moved=true;
      };
      const fire = ()=>{
        const id = node.dataset.id;
        if(id) setFocus(id);
      };
      const onUp = (e)=>{
        if(e.target && e.target.closest && e.target.closest('.m-controls, button')) return;
        // treat as tap only if not moved
        if(moved) return;
        // ignore long presses
        if(Date.now()-downT > 650) return;
        try{ e.preventDefault(); }catch{}
        try{ e.stopPropagation(); }catch{}
        fire();
      };

      if('PointerEvent' in window){
        node.addEventListener('pointerdown', onDown, {passive:true});
        node.addEventListener('pointermove', onMove, {passive:true});
        node.addEventListener('pointerup', onUp, {passive:false});
      }else{
        node.addEventListener('touchstart', onDown, {passive:true});
        node.addEventListener('touchmove', onMove, {passive:true});
        node.addEventListener('touchend', onUp, {passive:false});
        node.addEventListener('click', (e)=>{ e.stopPropagation(); fire(); });
      }
    });
// keep current pan/zoom transform
    applyView();
    autoFitIfNeeded();
  }

  // ----- Search -----
  function normalize(s){ return (s||'').toString().trim().toLowerCase(); }
  function parentName(people, p){
    if(!p || !p.parentId) return '';
    const par = getPersonById(people, p.parentId);
    return par ? (par.name||'') : '';
  }

  function renderSearch(q, constrainParentId=null){
    const out = $('#mSearchResults');
    if(!out) return;
    const people = getPeople();
    const qq = normalize(q);

    // Don't show the full people list until the user types.
    if(!qq){
      out.innerHTML='';
      const e = document.createElement('div');
      e.className='m-empty';
      e.textContent='Գրիր անունը որոնման համար';
      out.appendChild(e);
      return;
    }

    // Count duplicates for disambiguation (same name)
    const nameCount = {};
    people.forEach(pp=>{
      const k = normalize(pp && pp.name);
      if(!k) return;
      nameCount[k] = (nameCount[k]||0)+1;
    });

    let list = people;
    if(constrainParentId){
      list = people.filter(p=>p && p.parentId===constrainParentId);
    }
    if(qq){
      list = list.filter(p=>normalize(p.name).includes(qq));
    }
    list = list.slice(0, 120);

    out.innerHTML='';
    if(!list.length){
      const e = document.createElement('div');
      e.className='m-empty';
      e.textContent='Ոչինչ չի գտնվել';
      out.appendChild(e);
      return;
    }
    list.forEach(p=>{
      const row = document.createElement('button');
      row.type='button';
      row.className='m-res';
      const pn = parentName(people, p);
      const years = (p.birthYear||p.deathYear) ? `${p.birthYear||'—'}–${p.deathYear||'—'}` : '';
      row.innerHTML = `
        <div class="m-res-n">${escapeHtml(p.name||'—')}${(nameCount[normalize(p.name)]>1 && pn) ? ` — ${escapeHtml(pn)}ի ${(p.gender==='F')?'դուստրը':'տղան'}` : ''}</div>
        <div class="m-res-s">${escapeHtml(years)}${(nameCount[normalize(p.name)]>1 && pn) ? '' : (pn ? ` • Հայր՝ ${escapeHtml(pn)}` : '')}</div>
      `;
      row.addEventListener('click', ()=>{
        openSearch(false);
        setFocus(p.id);
      });
      out.appendChild(row);
    });
  }

  // ----- Global wiring -----
  function wireUI(){
    // Single clean delegated bottom nav handler (prevents duplicate open/fire)
    document.addEventListener('click', (ev)=>{
      const b = ev.target && ev.target.closest ? ev.target.closest('.m-nav') : null;
      if(!b) return;
      ev.preventDefault();
      const a = b.getAttribute('data-action');
      if(a==='menu') openDrawer(true);
      if(a==='search') openSearch(true);
      if(a==='backup') location.href = "/gen/backup.html";
      if(a==='home'){
        const people = getPeople();
        const root = getRootId(people);
        if(root) setFocus(root);
      }
    });

    // Photo file upload inside mobile Add/Edit modal
    const photoFile = $('#mAddPhotoFile');
    if(photoFile){
      photoFile.addEventListener('change', async ()=>{
        const f = photoFile.files && photoFile.files[0];
        if(!f) return;
        try{
          const dataUrl = await compressMobilePhoto(f);
          if($('#mAddPhoto')) $('#mAddPhoto').value = dataUrl;
          setMobilePhotoPreview(dataUrl);
          toast('Լուսանկարը պատրաստ է');
        }catch(e){
          toast(e?.message || 'Նկարի սխալ');
        }
      });
    }
    const photoInput = $('#mAddPhoto');
    if(photoInput){
      photoInput.addEventListener('input', ()=>setMobilePhotoPreview(photoInput.value));
    }
    const photoClear = $('#mAddPhotoClear');
    if(photoClear){
      photoClear.addEventListener('click', ()=>{
        if($('#mAddPhoto')) $('#mAddPhoto').value = '';
        if($('#mAddPhotoFile')) $('#mAddPhotoFile').value = '';
        setMobilePhotoPreview('');
      });
    }
// dim close
    const dim = $('.m-dim');
    if(dim){
      dim.addEventListener('click', ()=>openDrawer(false));
      dim.addEventListener('touchstart', ()=>openDrawer(false), {passive:true});
    }

    // search close
    document.addEventListener('click', (e)=>{
      const act = e.target && e.target.getAttribute ? e.target.getAttribute('data-action') : null;
      if(act==='close-search') openSearch(false);
      if(act==='close-menu') openDrawer(false);
      if(act==='add-child'){
        const pid = e.target && e.target.getAttribute ? e.target.getAttribute('data-id') : null;
        if(pid) openAddModal(pid);
        return;
      }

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
    ensureSeed();
    applyPrefs();
    updateColorLabels();
    initSwitches();
    initColorPickers();
    initPanZoom();
    wireUI();
    // expose modal hooks for inline HTML handlers
    window.MOB_CLOSE_ADD = closeAddModal;
    window.MOB_SAVE_ADD = saveAddModal;
    window.MOB_CLOSE_CONFIRM = closeDeleteConfirm;
    window.MOB_CONFIRM_DELETE = confirmDelete;
    tickClock();
    setInterval(tickClock, 1000*20);
    // render after first frame so layout has sizes
    requestAnimationFrame(()=>{ renderFocusTree(); updateColorLabels(); });
    window.addEventListener('resize', ()=>renderFocusTree());
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
