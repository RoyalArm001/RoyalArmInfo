"use client";

import { useEffect, useState } from "react";
import styles from "./admin.module.css";

const tabs = [
  { id: "overview", label: "Ընդհանուր", icon: "fas fa-tachometer-alt" },
  { id: "search", label: "Որոնում & AI", icon: "fas fa-search" },
  { id: "kino", label: "KinoArm Սինք", icon: "fas fa-film" },
  { id: "employers", label: "Գործատուներ", icon: "fas fa-briefcase" },
  { id: "specialists", label: "Մասնագետներ", icon: "fas fa-user-tie" },
];

function formatDate(value) {
  try {
    return new Intl.DateTimeFormat("hy-AM", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function Field({ label, children, wide = false }) {
  if (!children) return null;
  return (
    <div className={wide ? styles.wideField : ""}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function EmployerCard({ item }) {
  return (
    <article className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <p className={styles.cardType}>Գործատու / պատվիրատու</p>
          <h2>{item.name}</h2>
        </div>
        <span className={styles.newBadge}>Նոր հայտ</span>
      </div>
      <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
      <dl className={styles.details}>
        <Field label="Հեռախոս"><a href={`tel:${item.phone}`}>{item.phone}</a></Field>
        <Field label="Էլ․ փոստ">{item.email ? <a href={`mailto:${item.email}`}>{item.email}</a> : null}</Field>
        <Field label="Քաղաք / մարզ">{item.location}</Field>
        <Field label="Պահանջվող մասնագետ">{item.service}</Field>
        <Field label="Աշխատանքի ձևաչափ">{item.workFormat}</Field>
        <Field label="Հայտի տեսակ">{item.requestType}</Field>
        <Field label="Կապի եղանակ">{item.contactMethod}</Field>
        <Field label="Հրատապություն">{item.urgency}</Field>
        <Field label="Ցանկալի ամսաթիվ">{item.preferredDate}</Field>
        <Field label="Մոտավոր բյուջե">{item.budget}</Field>
        <Field label="Աշխատանքի նկարագրություն" wide><span className={styles.multiline}>{item.details}</span></Field>
      </dl>
    </article>
  );
}

function SpecialistCard({ item, onStatusChange, updating }) {
  const status = item.status === "approved" || item.status === "rejected" ? item.status : "pending";
  const statusLabel = status === "approved" ? "Հաստատված" : status === "rejected" ? "Մերժված" : "Սպասում է հաստատման";
  return (
    <article className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <p className={styles.cardType}>ՏՏ մասնագետ</p>
          <h2>{item.name}</h2>
        </div>
        <span className={`${styles.specialistBadge} ${status === "approved" ? styles.approvedBadge : status === "rejected" ? styles.rejectedBadge : ""}`}>
          {statusLabel}
        </span>
      </div>
      <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
      <dl className={styles.details}>
        <Field label="Հեռախոս"><a href={`tel:${item.phone}`}>{item.phone}</a></Field>
        <Field label="Էլ․ փոստ">{item.email ? <a href={`mailto:${item.email}`}>{item.email}</a> : null}</Field>
        <Field label="Քաղաք / մարզ">{item.location}</Field>
        <Field label="Մասնագիտացում">{item.specialty}</Field>
        <Field label="Փորձ">{item.experience}</Field>
        <Field label="Աշխատանքի ձևաչափ">{item.workFormat}</Field>
        <Field label="Հմտություններ" wide><span className={styles.multiline}>{item.skills}</span></Field>
        <Field label="Պորտֆոլիո / LinkedIn" wide>
          {item.portfolio ? <a href={item.portfolio} target="_blank" rel="noreferrer">Բացել հղումը ↗</a> : null}
        </Field>
        <Field label="Լրացուցիչ տեղեկություն" wide><span className={styles.multiline}>{item.details}</span></Field>
      </dl>
      <div className={styles.reviewActions}>
        <button type="button" className={styles.approveButton} disabled={updating || status === "approved"} onClick={() => onStatusChange(item.id, "approved")}>
          {status === "approved" ? "Հաստատված է" : "Հաստատել և հրապարակել"}
        </button>
        <button type="button" className={styles.rejectButton} disabled={updating || status === "rejected"} onClick={() => onStatusChange(item.id, "rejected")}>
          {status === "rejected" ? "Մերժված է" : "Մերժել"}
        </button>
      </div>
    </article>
  );
}

function StatusBadge({ ok, labelOk = "Ակտիվ", labelOff = "Կարգավորված չէ" }) {
  return (
    <span className={`${styles.specialistBadge} ${ok ? styles.approvedBadge : styles.rejectedBadge}`}>
      {ok ? labelOk : labelOff}
    </span>
  );
}

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [needs2fa, setNeeds2fa] = useState(false);
  const [overview, setOverview] = useState(null);
  const [employerRequests, setEmployerRequests] = useState([]);
  const [specialistApplications, setSpecialistApplications] = useState([]);
  const [dbError, setDbError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState("");

  const authenticated = overview !== null;

  async function load() {
    setLoading(true);
    try {
      const ovRes = await fetch("/api/admin/overview", { cache: "no-store" });
      if (ovRes.status === 401) {
        setOverview(null);
        return;
      }
      if (!ovRes.ok) throw new Error("Հնարավոր չեղավ բեռնել համակարգի տվյալները։");
      const ov = await ovRes.json();
      setOverview(ov);

      const [empRes, specRes] = await Promise.all([
        fetch("/api/requests", { cache: "no-store" }),
        fetch("/api/specialist-applications", { cache: "no-store" }),
      ]);
      if (empRes.ok && specRes.ok) {
        const [eData, sData] = await Promise.all([empRes.json(), specRes.json()]);
        setEmployerRequests(eData.requests || []);
        setSpecialistApplications(sData.applications || []);
        setDbError("");
      } else {
        setEmployerRequests([]);
        setSpecialistApplications([]);
        setDbError("Հայտերի բազան (MySQL bridge / Redis) դեռ կապակցված չէ այս միջավայրում։");
      }
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Տվյալները հնարավոր չեղավ բեռնել։");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function updateSpecialistStatus(id, status) {
    setUpdatingId(id);
    setMessage("");
    try {
      const response = await fetch("/api/specialist-applications", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Կարգավիճակը չհաջողվեց փոխել։");
      setSpecialistApplications((cur) => cur.map((item) => (item.id === id ? result.application : item)));
      setMessage(status === "approved" ? "Մասնագետը հաստատվեց։" : "Մասնագետի դիմումը մերժվեց։");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Սխալ։");
    } finally {
      setUpdatingId("");
    }
  }

  async function clearCache() {
    const res = await fetch("/api/admin/cache", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? `Որոնման cache-ը մաքրվեց (${data.cleared ?? 0} գրառում)։` : "Չհաջողվեց մաքրել cache-ը։");
    await load();
  }

  async function triggerKino(action) {
    setMessage(`Կատարվում է KinoArm «${action}»…`);
    const res = await fetch("/api/kino/admin/import", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? `KinoArm ${action} ավարտվեց ✅` : data.error || "Գործողությունը պահանջում է գրելի SQLite բազա։");
    await load();
  }

  async function login(event) {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password, totp: totp || undefined }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.requires2fa) setNeeds2fa(true);
        setMessage(result.error || "Սխալ գաղտնաբառ։");
        return;
      }
      setPassword("");
      setTotp("");
      setMessage("");
      await load();
    } catch {
      setMessage("Մուտքը ժամանակավորապես անհասանելի է։");
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setOverview(null);
    setEmployerRequests([]);
    setSpecialistApplications([]);
    setMessage("");
  }

  if (!authenticated) {
    return (
      <main id="main-content" data-admin-page className={styles.loginPage}>
        <form onSubmit={login} className={styles.loginCard}>
          <span className={styles.adminLabel}>RoyalArm Admin</span>
          <h1>Մուտք ադմին պանել</h1>
          <p>Կառավարեք էկոհամակարգը, որոնման վիճակագրությունը, KinoArm սինքն ու հայտերը։</p>
          <label>
            <span>Գաղտնաբառ</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </label>
          <label>
            <span>2FA կոդ {needs2fa ? "(պարտադիր)" : "(եթե միացված է)"}</span>
            <input type="text" inputMode="numeric" maxLength={6} value={totp} onChange={(e) => setTotp(e.target.value)} placeholder="123456" />
          </label>
          <button type="submit" disabled={loading}>{loading ? "Ստուգվում է…" : "Մուտք գործել"}</button>
          <p className={styles.message} aria-live="polite">{message}</p>
        </form>
      </main>
    );
  }

  return (
    <main id="main-content" data-admin-page className={styles.dashboard}>
      <div className={styles.dashboardInner}>
        <header className={styles.dashboardHeader}>
          <div>
            <span className={styles.adminLabel}>RoyalArm Admin</span>
            <h1>Էկոհամակարգի կենտրոնական կառավարում</h1>
            <p>Node {overview.server.nodeVersion} · Uptime {Math.floor(overview.server.uptimeSec / 60)} ր · RAM {overview.server.rssMB} MB</p>
          </div>
          <div className={styles.headerActions}>
            <button type="button" className={styles.refreshButton} onClick={load} disabled={loading}>
              {loading ? "Թարմացվում է…" : "Թարմացնել"}
            </button>
            <button type="button" className={styles.logoutButton} onClick={logout}>Դուրս գալ</button>
          </div>
        </header>

        <div className={styles.tabs} role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={activeTab === tab.id ? styles.activeTab : ""}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
              {tab.id === "employers" && <span>{employerRequests.length}</span>}
              {tab.id === "specialists" && <span>{specialistApplications.length}</span>}
            </button>
          ))}
        </div>

        {message ? <p className={styles.dashboardMessage} aria-live="polite">{message}</p> : null}

        {activeTab === "overview" && (
          <section className={styles.panel}>
            <div className={styles.cardGrid}>
              <article className={styles.card}>
                <h2>Բազաներ և պահեստ</h2>
                <dl className={styles.details}>
                  <Field label="MySQL Bridge"><StatusBadge ok={overview.database.mainDbConfigured} labelOk="Միացված" labelOff="Env բացակայում է" /></Field>
                  <Field label="Upstash Redis"><StatusBadge ok={overview.database.redisConfigured} labelOk="Միացված" labelOff="Չկա (L1 cache)" /></Field>
                  <Field label="MongoDB (Legacy)"><StatusBadge ok={overview.database.mongoConfigured} labelOk="Միացված" labelOff="Չկա" /></Field>
                  <Field label="KinoArm ռեժիմ">{overview.kino.mode}</Field>
                </dl>
              </article>

              <article className={styles.card}>
                <h2>Անվտանգություն</h2>
                <dl className={styles.details}>
                  <Field label="Admin գաղտնաբառ"><StatusBadge ok={overview.security.adminPasswordSet} /></Field>
                  <Field label="Session գաղտնիք"><StatusBadge ok={overview.security.adminSessionSecretSet} /></Field>
                  <Field label="Admin 2FA (TOTP)"><StatusBadge ok={overview.security.admin2faEnabled} labelOk="Միացված" labelOff="Անջատված" /></Field>
                  <Field label="CSP & Headers"><StatusBadge ok={overview.security.cspActive} labelOk="Ակտիվ" /></Field>
                  <Field label="GEN noindex"><StatusBadge ok={overview.security.genNoIndex} labelOk="Պաշտպանված" /></Field>
                  <Field label="PIN gate հեռացված"><StatusBadge ok={overview.security.pinGateRemoved} labelOk="Այո" /></Field>
                </dl>
              </article>

              <article className={styles.card}>
                <h2>Հավելվածներ ({overview.apps.length})</h2>
                <dl className={styles.details}>
                  {overview.apps.map((app) => (
                    <Field key={app.key} label={app.name}>
                      <a href={app.url} target="_blank" rel="noreferrer">{app.url.replace("https://", "")}</a>
                      {!app.publicIndex ? " · private/noindex" : ""}
                    </Field>
                  ))}
                </dl>
              </article>
            </div>
          </section>
        )}

        {activeTab === "search" && (
          <section className={styles.panel}>
            <div className={styles.panelHeading}>
              <div>
                <h2>Որոնման վիճակագրություն և AI</h2>
                <p>Անձնական որոնման պատմությունը չի պահվում։</p>
              </div>
              <button type="button" className={styles.refreshButton} onClick={clearCache}>Մաքրել Cache ({overview.search.stats.cacheEntries})</button>
            </div>
            <div className={styles.cardGrid}>
              <article className={styles.card}>
                <h2>Արագություն և Cache</h2>
                <dl className={styles.details}>
                  <Field label="Հարցումներ">{overview.search.stats.totalQueries}</Field>
                  <Field label="Cache hit rate">{overview.search.stats.cacheHitRate}%</Field>
                  <Field label="Search p50">{overview.search.stats.p50Ms ?? "—"} ms</Field>
                  <Field label="Search p95">{overview.search.stats.p95Ms ?? "—"} ms</Field>
                  <Field label="Suggest p50">{overview.search.stats.suggestP50Ms ?? "—"} ms</Field>
                  <Field label="Suggest p95">{overview.search.stats.suggestP95Ms ?? "—"} ms</Field>
                </dl>
              </article>
              <article className={styles.card}>
                <h2>AI Մատակարարներ</h2>
                <dl className={styles.details}>
                  {overview.search.aiProviders.map((p) => (
                    <Field key={p.id} label={`${p.id} (${p.model})`}>
                      <StatusBadge ok={p.configured} labelOk="Միացված" labelOff={p.envKey} />
                    </Field>
                  ))}
                </dl>
              </article>
              <article className={styles.card}>
                <h2>Որոնման աղբյուրներ</h2>
                <dl className={styles.details}>
                  {overview.search.providers.map((p) => (
                    <Field key={p.name} label={p.name}>
                      <StatusBadge ok={p.configured} labelOk={p.tier === "free" ? "Անվճար" : "Միացված"} labelOff={p.envKey} />
                    </Field>
                  ))}
                </dl>
              </article>
            </div>
          </section>
        )}

        {activeTab === "kino" && (
          <section className={styles.panel}>
            <div className={styles.panelHeading}>
              <div>
                <h2>KinoArm Սինք և Բազա ({overview.kino.mode})</h2>
                <p>6ժ discovery · 24ժ health/refresh · 7օր hygiene</p>
              </div>
              <div className={styles.headerActions}>
                <button type="button" className={styles.refreshButton} onClick={() => triggerKino("sync")}>Սինք հիմա</button>
                <button type="button" className={styles.refreshButton} onClick={() => triggerKino("health")}>Ստուգել հղումները</button>
                <button type="button" className={styles.refreshButton} onClick={() => triggerKino("hygiene")}>Hygiene</button>
              </div>
            </div>
            <div className={styles.cardGrid}>
              <article className={styles.card}>
                <h2>Կատալոգի կարգավիճակ</h2>
                <dl className={styles.details}>
                  <Field label="Ֆիլմեր">{overview.kino.movies}</Field>
                  <Field label="Սերիալներ">{overview.kino.series}</Field>
                  <Field label="Ակտիվ աղբյուրներ">{overview.kino.activeSources}</Field>
                  <Field label="Կոտրված հղումներ">{overview.kino.brokenLinks}</Field>
                  <Field label="TMDB API"><StatusBadge ok={overview.kino.tmdbConfigured} labelOff="TMDB_API_KEY" /></Field>
                  <Field label="OMDb API"><StatusBadge ok={overview.kino.omdbConfigured} labelOff="OMDB_API_KEY" /></Field>
                </dl>
              </article>
              <article className={styles.card}>
                <h2>Վերջին սինքերը</h2>
                {overview.kino.lastJobs.length ? overview.kino.lastJobs.map((j) => (
                  <p key={j.id} style={{ fontSize: 13, margin: "6px 0" }}>
                    #{j.id} {j.provider_slug} · {j.job_type} · <b>{j.status}</b> (+{j.items_imported} / ~{j.items_updated})
                  </p>
                )) : <p>Ստատիկ կատալոգային ռեժիմ կամ դեռ սինք չի գրանցվել։</p>}
              </article>
            </div>
          </section>
        )}

        {(activeTab === "employers" || activeTab === "specialists") && (
          <section className={styles.panel}>
            {dbError ? <p className={styles.dashboardMessage}>{dbError}</p> : null}
            <div className={styles.cardGrid}>
              {(activeTab === "employers" ? employerRequests : specialistApplications).map((item) =>
                activeTab === "employers" ? (
                  <EmployerCard key={item.id} item={item} />
                ) : (
                  <SpecialistCard key={item.id} item={item} updating={updatingId === item.id} onStatusChange={updateSpecialistStatus} />
                ),
              )}
            </div>
            {!(activeTab === "employers" ? employerRequests : specialistApplications).length && (
              <div className={styles.emptyState}>
                <h3>{activeTab === "employers" ? "Գործատուների հայտեր չկան" : "Մասնագետների դիմումներ չկան"}</h3>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
