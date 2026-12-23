"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Check, Plus, RefreshCw, Shield, Trash2 } from "lucide-react";
import { useKino } from "../components/KinoProvider";

type Stats = {
  totalMovies: number;
  totalSeries: number;
  playableMovies: number;
  activePlayers: number;
  brokenPlayers: number;
  openReports: number;
  newMoviesToday: number;
  totalViews: number;
  activeUsers: number;
  lastSync: string | null;
};

export default function KinoAdminPage() {
  const { catalogOnly, notify, basePath } = useKino();
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState<"dashboard" | "movies" | "providers" | "import" | "broken" | "logs" | "users">("dashboard");
  const [stats, setStats] = useState<Stats | null>(null);
  const [providers, setProviders] = useState<any[]>([]);
  const [series, setSeries] = useState<{id:number;title_hy:string}[]>([]);
  const [movies, setMovies] = useState<any[]>([]);
  const [broken, setBroken] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  const [newMovie, setNewMovie] = useState({
    title_hy: "",
    title_en: "",
    release_year: "",
    category: "movie",
    language: "hy",
    poster_url: "",
    player_url: "",
    source_type: "embed",
    description_hy: "",
  });
  const [bulkIds, setBulkIds] = useState("");
  const [sourceType, setSourceType] = useState("embed");
  const [editing, setEditing] = useState<{id:number; title_hy:string; description_hy:string; poster_url:string} | null>(null);
  const [tmdbId, setTmdbId] = useState("");
  const [imdbId, setImdbId] = useState("");
  const [addSrc, setAddSrc] = useState<{ id: number; url: string; lang: string }>({ id: 0, url: "", lang: "hy" });

  const loadAll = useCallback(async () => {
    const sr = await fetch("/api/kino/admin/stats");
    if (sr.status === 401) {
      setAuthed(false);
      return;
    }
    const sd = await sr.json();
    setAuthed(true);
    setStats(sd.stats);
    setProviders(sd.providers || []);

    const [mr, br, lr, ur] = await Promise.all([
      fetch("/api/kino/admin/movies").then((r) => r.json()).catch(() => ({ items: [] })),
      fetch("/api/kino/admin/broken-links").then((r) => r.json()).catch(() => ({ items: [] })),
      fetch("/api/kino/admin/logs").then((r) => r.json()).catch(() => ({ jobs: [], logs: [] })),
      fetch("/api/kino/admin/users").then((r) => r.json()).catch(() => ({ users: [] })),
    ]);
    setMovies(mr.items || []);
    setSeries(mr.series || []);
    setBroken(br.items || []);
    setJobs(lr.jobs || []);
    setLogs(lr.logs || []);
    setUsers(ur.users || []);
  }, []);

  useEffect(() => {
    if (!catalogOnly) void loadAll();
  }, [loadAll]);

  async function adminLogin(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setPassword("");
      await loadAll();
    } else {
      notify("Սխալ գաղտնաբառ");
    }
  }

  async function triggerSync(action: string, extra: Record<string, unknown> = {}) {
    setBusy(true);
    try {
      const res = await fetch("/api/kino/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await res.json();
      if (res.ok && data.ok) notify("Հաջողությամբ կատարվեց");
      else notify(data.error || "Ձախողվեց");
      await loadAll();
    } finally {
      setBusy(false);
    }
  }

  async function createMovie(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/kino/admin/movies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newMovie),
    });
    if (res.ok) {
      notify("Ֆիլմը ավելացվեց");
      setNewMovie({ ...newMovie, title_hy: "", title_en: "", poster_url: "", player_url: "", description_hy: "" });
      await loadAll();
    } else {
      const d = await res.json().catch(() => ({}));
      notify(d.error || "Սխալ");
    }
  }

  if (catalogOnly) return <main className="kn-main"><h1>KinoArm</h1><p>Կառավարումը հասանելի է գրելի տվյալների բազայով սերվերում։</p></main>;
  if (authed === false) {
    return (
      <main className="kn-main" style={{ paddingInline: "var(--kn-pad)" }}>
        <div className="kn-panel-card" style={{ maxWidth: 420 }}>
          <h1 style={{ margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
            <Shield size={22} /> KinoArm Admin
          </h1>
          <form onSubmit={adminLogin} style={{ display: "grid", gap: 10 }}>
            <input
              type="password"
              className="kn-input"
              placeholder="Ադմինի գաղտնաբառը"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit" className="kn-btn kn-btn-primary">Մուտք</button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="kn-main" id="main-content" style={{ paddingInline: "var(--kn-pad)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 28 }}>KinoArm Admin Panel</h1>
        <div className="kn-actions">
          <button type="button" disabled={busy} className="kn-btn kn-btn-primary" onClick={() => triggerSync("sync")}>
            <RefreshCw size={15} /> Ավտո-սինխրոնիզացիա
          </button>
          <button type="button" disabled={busy} className="kn-btn kn-btn-secondary" onClick={() => triggerSync("health")}>
            Ստուգել հղումները
          </button>
        </div>
      </div>

      <div className="kn-genre-pills" style={{ paddingInline: 0 }}>
        {[
          ["dashboard", "Ամփոփում"],
          ["movies", "Ֆիլմեր"],
          ["providers", "Աղբյուրներ"],
          ["import", "Ներմուծում"],
          ["broken", `Կոտրված (${broken.filter((b) => b.status === "open").length})`],
          ["logs", "Լոգեր"],
          ["users", "Օգտատերեր"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`kn-pill ${tab === id ? "is-active" : ""}`}
            onClick={() => setTab(id as typeof tab)}
          >
            {label}
          </button>
        ))}
      </div>

      {stats && tab === "dashboard" && (
        <div className="kn-kpi-grid">
          <div className="kn-kpi"><span>Total Movies</span><strong>{stats.totalMovies}</strong></div>
          <div className="kn-kpi"><span>Playable Movies</span><strong>{stats.playableMovies}</strong></div>
          <div className="kn-kpi"><span>Total Series</span><strong>{stats.totalSeries}</strong></div>
          <div className="kn-kpi"><span>Active Players</span><strong>{stats.activePlayers}</strong></div>
          <div className="kn-kpi"><span>Broken Players</span><strong>{stats.brokenPlayers}</strong></div>
          <div className="kn-kpi"><span>New Today</span><strong>{stats.newMoviesToday}</strong></div>
          <div className="kn-kpi"><span>Total Views</span><strong>{stats.totalViews}</strong></div>
          <div className="kn-kpi"><span>Active Users</span><strong>{stats.activeUsers}</strong></div>
          <div className="kn-kpi" style={{ gridColumn: "1 / -1" }}>
            <span>Last Synchronization</span>
            <strong style={{ fontSize: 16 }}>{stats.lastSync || "Դեռ չի կատարվել"}</strong>
          </div>
        </div>
      )}

      {tab === "movies" && (
        <div style={{ display: "grid", gap: 20 }}>
          {series.length>0 && <form className="kn-panel-card" onSubmit={async e=>{
            e.preventDefault();
            const form = e.currentTarget;
            const fields = Object.fromEntries(new FormData(form));
            const res = await fetch("/api/kino/admin/movies",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
              ...fields, season_number:Number(fields.season_number), episode_number:Number(fields.episode_number),
              [fields.type==="embed"?"embed_url":"video_url"]:fields.player,
            })});
            const data = await res.json();
            if (!res.ok) return notify(data.error);
            form.reset();
            notify("Սերիան ավելացվեց");
            await loadAll();
          }}>
            <h2>Ավելացնել կամ թարմացնել սերիա</h2>
            <select className="kn-select" name="series_id">{series.map(x=><option key={x.id} value={x.id}>{x.title_hy}</option>)}</select>
            <input className="kn-input" name="season_number" type="number" min="1" placeholder="Եթերաշրջան" required />
            <input className="kn-input" name="episode_number" type="number" min="1" placeholder="Սերիայի համարը" required />
            <input className="kn-input" name="title" placeholder="Սերիայի անունը" required />
            <select className="kn-select" name="language"><option value="hy">Հայերեն</option><option value="en">English</option><option value="ru">Русский</option></select>
            <select className="kn-select" name="type"><option value="embed">Embed</option><option value="direct">HLS / MP4</option></select>
            <input className="kn-input" name="player" type="url" placeholder="Նվագարկիչի հասցեն" required />
            <button className="kn-btn kn-btn-primary">Պահպանել սերիան</button>
          </form>}
          <form onSubmit={createMovie} className="kn-panel-card">
            <h2 style={{ margin: 0, fontSize: 18 }}>Ավելացնել նոր ֆիլմ</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
              <input className="kn-input" placeholder="Հայերեն անվանում" value={newMovie.title_hy} onChange={(e) => setNewMovie({ ...newMovie, title_hy: e.target.value })} required />
              <input className="kn-input" placeholder="English title" value={newMovie.title_en} onChange={(e) => setNewMovie({ ...newMovie, title_en: e.target.value })} required />
              <input className="kn-input" placeholder="Տարեթիվ" value={newMovie.release_year} onChange={(e) => setNewMovie({ ...newMovie, release_year: e.target.value })} />
              <select className="kn-select" value={newMovie.category} onChange={(e) => setNewMovie({ ...newMovie, category: e.target.value })}>
                <option value="movie">Ֆիլմ</option>
                <option value="cartoon">Մուլտֆիլմ</option>
                <option value="anime">Անիմե</option>
                <option value="armenian">Հայկական</option>
              </select>
              <select className="kn-select" value={newMovie.source_type} onChange={(e) => setNewMovie({ ...newMovie, source_type: e.target.value })}>
                <option value="embed">Embed (iframe)</option>
                <option value="hls">HLS (.m3u8)</option>
                <option value="mp4">MP4</option>
              </select>
              <select className="kn-select" value={newMovie.language} onChange={(e) => setNewMovie({ ...newMovie, language: e.target.value })}>
                <option value="hy">Հայերեն</option>
                <option value="ru">Русский</option>
                <option value="en">English</option>
              </select>
              <input className="kn-input" placeholder="Poster URL (https://…)" value={newMovie.poster_url} onChange={(e) => setNewMovie({ ...newMovie, poster_url: e.target.value })} />
              <input className="kn-input" placeholder="Player / Embed URL (https://…)" value={newMovie.player_url} onChange={(e) => setNewMovie({ ...newMovie, player_url: e.target.value })} />
            </div>
            <textarea className="kn-textarea" rows={2} placeholder="Նկարագրություն" value={newMovie.description_hy} onChange={(e) => setNewMovie({ ...newMovie, description_hy: e.target.value })} />
            <button type="submit" className="kn-btn kn-btn-primary" style={{ width: "fit-content" }}>
              <Plus size={16} /> Ավելացնել
            </button>
          </form>

          <div className="kn-table-wrap">
            <table className="kn-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Cat</th>
                  <th>Year</th>
                  <th>Sources</th>
                  <th>Views</th>
                  <th>Hero</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {movies.map((m) => (
                  <tr key={m.id}>
                    <td>{m.is_published ? <a href={`${basePath}/movie/${m.slug}`} style={{color:"#ff7e85"}}>{m.title_hy}</a> : m.title_hy + " · Սևագիր"}</td>
                    <td>{m.category}</td>
                    <td>{m.release_year || "—"}</td>
                    <td>{m.source_count}</td>
                    <td>{m.views}</td>
                    <td>
                      <button
                        type="button"
                        className="kn-pill"
                        onClick={async () => {
                          await fetch("/api/kino/admin/movies", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: m.id, is_featured: !m.is_featured }),
                          });
                          await loadAll();
                        }}
                      >
                        {m.is_featured ? "ON" : "OFF"}
                      </button>
                    </td>
                    <td style={{ display: "flex", gap: 6 }}>
                      <button className="kn-pill" onClick={() => setEditing({id:m.id,title_hy:m.title_hy,description_hy:m.description_hy,poster_url:m.poster_url || ""})}>Խմբագրել</button>
                      <button className="kn-pill" onClick={async () => {
                        const res = await fetch("/api/kino/admin/movies",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:m.id,is_published:!m.is_published})});
                        if (!res.ok) notify((await res.json()).error);
                        await loadAll();
                      }}>{m.is_published ? "Թաքցնել" : "Հրապարակել"}</button>
                      <button type="button" className="kn-pill" onClick={() => setAddSrc({ id: m.id, url: "", lang: "hy" })}>
                        + Player
                      </button>
                      <button
                        type="button"
                        className="kn-pill"
                        onClick={async () => {
                          if (!confirm("Ջնջե՞լ ֆիլմը։")) return;
                          await fetch(`/api/kino/admin/movies?id=${m.id}`, { method: "DELETE" });
                          await loadAll();
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {addSrc.id > 0 && (
            <div className="kn-panel-card">
              <strong>Կցել player ֆիլմ #{addSrc.id}-ին</strong>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <input className="kn-input" style={{ flex: 1, minWidth: 260 }} placeholder="https://archive.org/embed/... կամ YouTube embed" value={addSrc.url} onChange={(e) => setAddSrc({ ...addSrc, url: e.target.value })} />
                <select className="kn-select" aria-label="Source type" value={sourceType} onChange={e => setSourceType(e.target.value)}>
                  <option value="embed">Embed</option><option value="hls">HLS</option><option value="mp4">MP4</option>
                </select>
                <select className="kn-select" style={{ width: 120 }} value={addSrc.lang} onChange={(e) => setAddSrc({ ...addSrc, lang: e.target.value })}>
                  <option value="hy">Հայերեն</option>
                  <option value="ru">Русский</option>
                  <option value="en">English</option>
                </select>
                <button
                  type="button"
                  className="kn-btn kn-btn-primary"
                  onClick={async () => {
                    const res = await fetch("/api/kino/admin/movies", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: addSrc.id, add_source_url: addSrc.url, language: addSrc.lang, source_type: sourceType }),
                    });
                    if (res.ok) {
                      setAddSrc({ id: 0, url: "", lang: "hy" });
                      notify("Player-ը կցվեց");
                      await loadAll();
                    } else {
                      const d = await res.json().catch(() => ({}));
                      notify(d.error || "Չհաջողվեց");
                    }
                  }}
                >
                  Պահպանել
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "providers" && (
        <div className="kn-table-wrap">
          <table className="kn-table">
            <thead>
              <tr><th>Provider</th><th>Kind</th><th>Status</th><th>Last Sync</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {providers.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.kind}</td>
                  <td>{p.configured ? p.health_status : `Requires ${p.env_key}`}</td>
                  <td>{p.last_sync_at || "—"}</td>
                  <td style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className="kn-pill"
                      onClick={async () => {
                        await fetch("/api/kino/admin/providers", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: p.id, enabled: !p.enabled }),
                        });
                        await loadAll();
                      }}
                    >
                      {p.enabled ? "Disable" : "Enable"}
                    </button>
                    {p.configured && p.slug !== "omdb" && (
                      <button type="button" className="kn-pill" onClick={() => triggerSync("sync", { provider_slug: p.slug })}>
                        Sync
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && <form className="kn-panel-card" onSubmit={async e => {
        e.preventDefault();
        const res = await fetch("/api/kino/admin/movies",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(editing)});
        if (!res.ok) return notify("Չհաջողվեց պահպանել");
        setEditing(null);
        await loadAll();
      }}>
        <input required aria-label="Անվանում" className="kn-input" value={editing.title_hy} onChange={e=>setEditing({...editing,title_hy:e.target.value})} />
        <input aria-label="Պաստառ" className="kn-input" value={editing.poster_url} onChange={e=>setEditing({...editing,poster_url:e.target.value})} />
        <textarea aria-label="Նկարագրություն" className="kn-textarea" value={editing.description_hy} onChange={e=>setEditing({...editing,description_hy:e.target.value})}/>
        <button className="kn-btn kn-btn-primary">Պահպանել</button>
        <button type="button" onClick={()=>setEditing(null)}>Փակել</button>
      </form>}
      {tab === "import" && (
        <div style={{ display: "grid", gap: 16, maxWidth: 640 }}>
          <div className="kn-panel-card">
            <h2>Խմբային ներմուծում</h2>
            <textarea className="kn-textarea" placeholder="Մինչև 25 համար՝ 550, tt0816692" value={bulkIds} onChange={e=>setBulkIds(e.target.value)} />
            <button disabled={busy || !bulkIds.trim()} className="kn-btn kn-btn-primary" onClick={()=>triggerSync("bulk",{ids:bulkIds})}>Ներմուծել</button>
          </div>
          <div className="kn-panel-card">
            <h2 style={{ margin: 0, fontSize: 18 }}>Ներմուծում TMDB ID-ով</h2>
            <p style={{ margin: 0, fontSize: 13, color: "var(--kn-muted)" }}>Պահանջվում է <code>TMDB_API_KEY</code> կամ <code>TMDB_READ_TOKEN</code> env փոփոխականը։</p>
            <div style={{ display: "flex", gap: 8 }}>
              <input className="kn-input" placeholder="օր․ 157336 (Interstellar)" value={tmdbId} onChange={(e) => setTmdbId(e.target.value)} />
              <button type="button" disabled={busy} className="kn-btn kn-btn-primary" onClick={() => triggerSync("tmdb", { tmdb_id: Number(tmdbId) })}>
                Import
              </button>
            </div>
          </div>

          <div className="kn-panel-card">
            <h2 style={{ margin: 0, fontSize: 18 }}>Ներմուծում IMDb ID-ով (OMDb)</h2>
            <p style={{ margin: 0, fontSize: 13, color: "var(--kn-muted)" }}>Պահանջվում է <code>OMDB_API_KEY</code> env փոփոխականը։</p>
            <div style={{ display: "flex", gap: 8 }}>
              <input className="kn-input" placeholder="օր․ tt0816692" value={imdbId} onChange={(e) => setImdbId(e.target.value)} />
              <button type="button" disabled={busy} className="kn-btn kn-btn-primary" onClick={() => triggerSync("imdb", { imdb_id: imdbId })}>
                Import
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === "broken" && (
        <div className="kn-table-wrap">
          <table className="kn-table">
            <thead><tr><th>Status</th><th>URL</th><th>Reason</th><th>By</th><th>Action</th></tr></thead>
            <tbody>
              {broken.map((b) => (
                <tr key={b.id}>
                  <td><AlertTriangle size={13} /> {b.status}</td>
                  <td>{b.url}</td>
                  <td>{b.reason}</td>
                  <td>{b.reported_by}</td>
                  <td>
                    {b.status === "open" && (
                      <button
                        type="button"
                        className="kn-pill"
                        onClick={async () => {
                          await fetch("/api/kino/admin/broken-links", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: b.id, status: "resolved" }),
                          });
                          await loadAll();
                        }}
                      >
                        <Check size={13} /> Resolve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "logs" && (
        <div style={{ display: "grid", gap: 16 }}>
          <div className="kn-table-wrap">
            <table className="kn-table">
              <thead><tr><th>Provider</th><th>Type</th><th>Status</th><th>Found</th><th>New</th><th>Updated</th><th>Time</th></tr></thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j.id}>
                    <td>{j.provider_slug}</td>
                    <td>{j.job_type}</td>
                    <td>{j.status}</td>
                    <td>{j.items_found}</td>
                    <td>{j.items_imported}</td>
                    <td>{j.items_updated}</td>
                    <td>{j.finished_at || j.started_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="kn-panel-card">
            <strong>Վերջին լոգերը</strong>
            {logs.slice(0, 20).map((l) => (
              <div key={l.id} style={{ fontSize: 12.5, color: l.level === "error" ? "#ff7e85" : "var(--kn-muted)" }}>
                [{l.created_at}] {l.level.toUpperCase()}: {l.message}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "users" && (
        <div className="kn-table-wrap">
          <table className="kn-table">
            <thead><tr><th>Username</th><th>Email</th><th>Role</th><th>Created</th><th>Action</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.username}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>{u.created_at}</td>
                  <td>
                    {u.role !== "admin" && (
                      <button
                        type="button"
                        className="kn-pill"
                        onClick={async () => {
                          await fetch(`/api/kino/admin/users?id=${u.id}`, { method: "DELETE" });
                          await loadAll();
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
