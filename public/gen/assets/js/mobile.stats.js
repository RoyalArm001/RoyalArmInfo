/* assets/js/mobile.stats.js */
(function(){
  'use strict';

  const LS_PEOPLE = 'ft_people_v1';

  function jparse(s, fallback){ try{return JSON.parse(s);}catch{ return fallback; } }

  function normGender(p){
    const raw = (p && (p.gender ?? p.sex ?? p.g ?? p.gen ?? '')) ;
    const g = (raw==null? '' : String(raw)).trim().toLowerCase();
    if(!g) return 'u';

    // female
    if(g==='f' || g==='female' || g==='2' || g==='k' || g==='կ' || g.includes('կին') || g.includes('իգ') || g.includes('woman') || g.includes('female')){
      return 'f';
    }
    // male
    if(g==='m' || g==='male' || g==='1' || g==='t' || g==='տ' || g.includes('տղ') || g.includes('արա') || g.includes('man') || g.includes('male')){
      return 'm';
    }
    return 'u';
  }

  function isDead(p){
    if(!p) return false;
    if(p.deceased===true || p.isDead===true || p.dead===true || p.status==='deceased') return true;
    if(p.deathYear!=null && String(p.deathYear).trim()!=='') return true;
    if(p.deathDate!=null && String(p.deathDate).trim()!=='') return true;
    return false;
  }

  function getId(p){
    return (p && (p.id ?? p._id ?? p.uid ?? p.key)) ?? null;
  }

  function getParentId(p){
    return (p && (p.parentId ?? p.fatherId ?? p.motherId ?? p.parent ?? p.father ?? p.mother ?? p.pid ?? p.parent_id ?? p.father_id ?? p.mother_id)) ?? null;
  }

  function getName(p){
    const n = (p && (p.name ?? p.fullName ?? p.title ?? '')) ?? '';
    if(String(n).trim()) return String(n).trim();
    const fn = (p && (p.firstName ?? p.firstname ?? '')) ?? '';
    const ln = (p && (p.lastName ?? p.lastname ?? '')) ?? '';
    const combo = (String(fn).trim() + ' ' + String(ln).trim()).trim();
    return combo || String(getId(p) ?? 'Անուն չկա');
  }

  function getClanField(p){
    const v = (p && (p.clan ?? p.surname ?? p.family ?? p.lineage ?? '')) ?? '';
    return String(v).trim();
  }

  function getPeople(){
    const raw = sessionStorage.getItem(LS_PEOPLE);
    const arr = jparse(raw || '[]', []);
    if(Array.isArray(arr) && arr.length) return arr.filter(Boolean);

    // Fallback to in-memory data (demo / freshly loaded data/people.js) used by desktop
    const fromState = (window.FTAppState && typeof window.FTAppState.getPeople === 'function') ? window.FTAppState.getPeople() : null;
    if(Array.isArray(fromState) && fromState.length) return fromState.filter(Boolean);

    const fromFT = (window.FT && Array.isArray(window.FT.people)) ? window.FT.people : [];
    return Array.isArray(fromFT) ? fromFT.filter(Boolean) : [];
  }

  function setText(id, v){
    const el = document.getElementById(id);
    if(el) el.textContent = String(v);
  }

  function buildMaps(people){
    const byId = new Map();
    for(const p of people){
      const id = getId(p);
      if(id!=null) byId.set(String(id), p);
    }
    const children = new Map(); // parentId -> [childId]
    for(const p of people){
      const id = getId(p);
      const pid = getParentId(p);
      if(id==null) continue;
      const sid = String(id);
      const spid = pid==null? null : String(pid);
      if(!spid) continue;
      if(!children.has(spid)) children.set(spid, []);
      children.get(spid).push(sid);
    }
    return {byId, children};
  }

  function pickRoot(people, byId, children){
    // Prefer explicit saved root id
    try{
      const saved = localStorage.getItem("ft_root_id_v1");
      if(saved){
        const s = String(saved).trim();
        if(byId.has(s)) return s;
      }
    }catch(e){}

    // candidates: no parentId or parent not in map
    const candidates = [];
    for(const p of people){
      const id = getId(p);
      if(id==null) continue;
      const pid = getParentId(p);
      const hasParent = pid!=null && String(pid).trim()!=='' && byId.has(String(pid));
      if(!hasParent) candidates.push(String(id));
    }
    if(candidates.length===0) return null;
    if(candidates.length===1) return candidates[0];

    // choose with max descendants
    const memo = new Map();
    const visiting = new Set();
    function descCount(id){
      if(memo.has(id)) return memo.get(id);
      if(visiting.has(id)) return 0;
      visiting.add(id);
      const kids = children.get(id) || [];
      let sum = kids.length;
      for(const k of kids) sum += descCount(k);
      visiting.delete(id);
      memo.set(id, sum);
      return sum;
    }
    let best = candidates[0], bestN = -1;
    for(const id of candidates){
      const n = descCount(id);
      if(n>bestN){ bestN=n; best=id; }
    }
    return best;
  }

  function computeClanIdForPerson(personId, rootId, byId){
    // climb until parent is root; return that childId
    let cur = personId;
    let guard = 0;
    while(cur && guard<5000){
      guard++;
      if(cur===rootId) return null;
      const p = byId.get(cur);
      if(!p) return null;
      const pid = getParentId(p);
      if(pid==null) return null;
      const spid = String(pid);
      if(spid===rootId) return cur; // direct child of root
      cur = spid;
    }
    return null;
  }

  function renderClans(people){
    const mount = document.getElementById('stClans');
    if(!mount) return;

    mount.innerHTML = '';
    const {byId, children} = buildMaps(people);
    const rootId = pickRoot(people, byId, children);

    // group stats
    const groups = new Map(); // key -> {label,total,male,female,dead}
    function ensure(key, label){
      if(!groups.has(key)) groups.set(key, {key, label, total:0, male:0, female:0, dead:0});
      return groups.get(key);
    }

    for(const p of people){
      const id = getId(p);
      if(id==null) continue;
      const sid = String(id);
      if(rootId && sid===rootId) continue; // don't put root inside clans list

      let label = '';
      let key = '';

      const clanField = getClanField(p);
      // Prefer computed clans from the tree root (root children) to avoid garbage/manual clan fields.
      if(rootId){
        const clanChildId = computeClanIdForPerson(sid, rootId, byId);
        if(clanChildId){
          const child = byId.get(clanChildId);
          const childName = child ? getName(child) : clanChildId;
          label = `${childName}ի որդիները`;
          key = 'child:' + clanChildId;
        }else{
          // orphan / unlinked → fallback to explicit clan field if present
          if(clanField){
            key = 'clan:' + clanField.toLowerCase();
            label = clanField;
          }else{
            continue;
          }
          }
      }else{
        if(clanField){
          key = 'clan:' + clanField.toLowerCase();
          label = clanField;
        }else{
          continue;
        }
      }

      const g = ensure(key, label);
      g.total++;
      const ng = normGender(p);
      if(ng==='m') g.male++;
      else if(ng==='f') g.female++;
      if(isDead(p)) g.dead++;
    }

    const arr = Array.from(groups.values()).sort((a,b)=> (b.total-a.total) || a.label.localeCompare(b.label,'hy'));
    if(arr.length===0){
      const empty = document.createElement('div');
      empty.className = 'st-empty';
      empty.textContent = 'Ազգերի տվյալներ չկան';
      mount.appendChild(empty);
      return;
    }

    for(const g of arr){
      const row = document.createElement('div');
      row.className = 'st-clan';

      const name = document.createElement('div');
      name.className = 'st-clan-name';
      name.textContent = g.label;

      const meta = document.createElement('div');
      meta.className = 'st-clan-meta';
      const deadPart = g.dead ? ` · ⚰️${g.dead}` : '';
      meta.textContent = `${g.total} մարդ · ${g.male} Տ / ${g.female} Կ${deadPart}`;

      row.appendChild(name);
      row.appendChild(meta);
      mount.appendChild(row);
    }
  }

  function run(){
    const people = getPeople();
    const total = people.length;

    let dead=0, male=0, female=0;
    for(const p of people){
      if(isDead(p)) dead++;
      const g = normGender(p);
      if(g==='m') male++;
      else if(g==='f') female++;
    }
    const alive = Math.max(0, total - dead);

    setText('stTotal', total);
    setText('stAlive', alive);
    setText('stMale', male);
    setText('stFemale', female);

    const note = document.getElementById('stDeadNote');
    if(note) note.textContent = dead ? `(${dead} մահ)` : '(մահ չկա)';

    const sub = document.getElementById('stSub');
    if(sub){
      const now = new Date();
      const d = now.toLocaleDateString('hy-AM');
      const t = now.toLocaleTimeString('hy-AM', {hour:'2-digit', minute:'2-digit'});
      sub.textContent = `Թարմացված է՝ ${d} ${t}`;
    }

    renderClans(people);
  }

  window.FTGenSync.ready.then(ready => {
    if (!ready) return;
    document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) run(); });
    run();
  });
})();
