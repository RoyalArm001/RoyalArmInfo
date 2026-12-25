(function(){
  "use strict";

  const DB_VERSION = 1;
  const KEY = "ft_db_v1";

  const jparse = (s, fb=null) => { try { return JSON.parse(s); } catch { return fb; } };
  const jstore = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const nowISO = () => new Date().toISOString();

  const emptyDb = () => ({
    version: DB_VERSION,
    meta: { initialized:false, createdAt: nowISO(), updatedAt: nowISO() },
    users: [],
    people: [],
    branches: []
  });

  async function fetchJSON(url){
    const r = await fetch(url, { cache: "no-cache" });
    if(!r.ok) throw new Error("SEED_FETCH_FAILED: " + url);
    return await r.json();
  }

  function load(){
    const db = jparse(localStorage.getItem(KEY), null);
    if(!db || db.version !== DB_VERSION) return emptyDb();
    db.meta = db.meta || {};
    return db;
  }

  function save(db){
    db.meta = db.meta || {};
    db.meta.updatedAt = nowISO();
    jstore(KEY, db);
    return db;
  }

  async function init(){
    const db = load();
    save(db);
    return db;
  }

  async function seedIfEmpty(){
    const db = load();
    const isEmpty = (!Array.isArray(db.users) || db.users.length === 0)
                 && (!Array.isArray(db.people) || db.people.length === 0)
                 && (!Array.isArray(db.branches) || db.branches.length === 0);

    if(!isEmpty) return db;

    const [users, branches, people] = await Promise.all([
      fetchJSON("/gen/assets/data/users.json"),
      fetchJSON("/gen/assets/data/branches.json"),
      fetchJSON("/gen/assets/data/people.json")
    ]);

    db.users = Array.isArray(users) ? users : [];
    db.branches = Array.isArray(branches) ? branches : [];
    db.people = Array.isArray(people) ? people : [];
    db.meta.initialized = db.people.some(p => p && p.is_root) ? true : false;

    return save(db);
  }

  function nextId(list){
    let max = 0;
    for(const x of list){ if(x && typeof x.id==="number" && x.id>max) max=x.id; }
    return max + 1;
  }

  function list(name){
    const db = load();
    return Array.isArray(db[name]) ? db[name] : [];
  }

  function set(name, arr){
    const db = load();
    db[name] = arr;
    save(db);
    return db[name];
  }

  function add(name, item){
    const arr = list(name);
    const it = Object.assign({}, item);
    if(typeof it.id !== "number") it.id = nextId(arr);
    arr.push(it);
    set(name, arr);
    return it;
  }

  function update(name, id, patch){
    const arr = list(name);
    const i = arr.findIndex(x => x && x.id === id);
    if(i < 0) return null;
    arr[i] = Object.assign({}, arr[i], patch, { id });
    set(name, arr);
    return arr[i];
  }

  function remove(name, id){
    const arr = list(name);
    set(name, arr.filter(x => !(x && x.id === id)));
    return true;
  }

  function reset(){
    localStorage.removeItem(KEY);
    const fresh = emptyDb();
    save(fresh);
    return fresh;
  }

  window.FTDB = {
    KEY,
    init,
    seedIfEmpty,
    load,
    save,
    reset,
    users:   { list:()=>list("users"),   add:(x)=>add("users",x),   update:(id,p)=>update("users",id,p),   remove:(id)=>remove("users",id) },
    people:  { list:()=>list("people"),  add:(x)=>add("people",x),  update:(id,p)=>update("people",id,p),  remove:(id)=>remove("people",id) },
    branches:{ list:()=>list("branches"),add:(x)=>add("branches",x),update:(id,p)=>update("branches",id,p),remove:(id)=>remove("branches",id) },
  };
})();
