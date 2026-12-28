const fs = require('node:fs')
const dir = process.cwd() + '/backups/gen-local'
fs.mkdirSync(dir, { recursive: true })
const file = dir + '/db.json'
const limits = new Map()
function save(db) {
  fs.writeFileSync(file+'.tmp', JSON.stringify(db))
  fs.renameSync(file+'.tmp',file)
}
function query(action,p) {
  if (action === 'rate_limit.check') {
      let r = limits.get(p.key)
      if (!r || r.until < Date.now()) limits.set(p.key,r={until:Date.now()+1000*p.windowSec,n:0})
      return {attempts:++r.n}
  }
  // Next can load the tree and access routes in different bundles.
  // Read the current snapshot before writing either part of the local store.
  const db = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : {}
  const u = db.user
  switch(action) {
    case 'push.get_setting':
    case 'push.set_setting': {
      const mcpPrefix = 'gen-mcp:v1:' + u?.id + ':'
      const sharePrefix = 'gen-share:v1:' + u?.id + ':'
      const isMcpKey = p.key.startsWith(mcpPrefix) && /^(enabled|[1-5]|trash|audit)$/.test(p.key.slice(mcpPrefix.length))
      const isShareKey = p.key.startsWith(sharePrefix) && /^([1-9]|10)$/.test(p.key.slice(sharePrefix.length))
      if (!u || (!isMcpKey && !isShareKey)) throw Error('Unknown setting')
      if (action === 'push.get_setting') return {value:db.settings?.[p.key] ?? null}
      db.settings ??= {}
      db.settings[p.key] = p.value
      save(db)
      return {ok:true}
    }
    case 'genealogy.find_user': return {user:u && [u.username,u.email].includes(p.identifier)?u:null}
    case 'genealogy.find_user_by_id': return {user:u && u.id===p.id?{disabled:0,...u}:null}
    case 'genealogy.create_user':
      if (u) throw Error()
      db.user={...p,id:'1',full_name:p.fullName,role:'user',disabled:0,policy_version:p.policyVersion,policy_accepted_at:p.now}
      save(db)
      return {id:'1'}
    case 'genealogy.login_touch': return {ok:true}
    case 'genealogy.get_tree':
    case 'genealogy.save_tree':
      if (!u || p.userId!==u.id) throw Error()
      if (action==='genealogy.save_tree') { db.tree=p; save(db) }
      return db.tree || {}
    default: throw Error()
  }
}
module.exports=query
