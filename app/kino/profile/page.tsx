"use client";

import { useState } from "react";
import { LogOut, Shield, User } from "lucide-react";
import { useKino } from "../components/KinoProvider";

export default function ProfilePage() {
  const { catalogOnly, basePath, lang, user, setUser, isAdmin, favorites, history, notify } = useKino();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(mode === "login" ? "/api/kino/auth/login" : "/api/kino/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login"
            ? { email, password }
            : { username, email, display_name: displayName || username, password },
        ),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setUser(data.user);
        setPassword("");
        notify(mode === "login" ? "Մուտքը հաջողվեց" : "Հաշիվը ստեղծվեց");
      } else {
        notify(data.error || "Error");
      }
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/kino/auth/logout", { method: "POST" });
    setUser(null);
    notify("Դուրս եկաք հաշվից");
  }

  return (
    <main className="kn-main" id="main-content" style={{ paddingInline: "var(--kn-pad)" }}>
      <div className="kn-page-head" style={{ paddingInline: 0 }}>
        <h1>{lang === "en" ? "Profile" : lang === "ru" ? "Профиль" : "Պրոֆիլ"}</h1>
      </div>

      {catalogOnly ? <div className="kn-panel-card">
        <p>{lang === "hy" ? "Ընտրյալներն ու դիտումների պատմությունը պահվում են այս սարքում։" : "Favorites and watch history are stored on this device."}</p>
        <a className="kn-pill" href={basePath+"/favorites"}>♥ {favorites.length}</a>
        <a className="kn-pill" href={basePath+"/history"}>{lang==="hy" ? "Դիտումներ" : "History"} · {history.length}</a>
      </div> : user ? (
        <div className="kn-panel-card" style={{ maxWidth: 560 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div className="kn-icon-btn" style={{ width: 52, height: 52, background: "var(--kn-red)", borderColor: "var(--kn-red)" }}>
              <User size={24} />
            </div>
            <div>
              <strong style={{ fontSize: 18 }}>{user.display_name}</strong>
              <div style={{ color: "var(--kn-muted)", fontSize: 13 }}>@{user.username} · {user.email}</div>
            </div>
          </div>

          <div className="kn-kpi-grid">
            <div className="kn-kpi">
              <span>Ընտրյալներ</span>
              <strong>{favorites.length}</strong>
            </div>
            <div className="kn-kpi">
              <span>Դիտումների պատմություն</span>
              <strong>{history.length}</strong>
            </div>
          </div>

          <div className="kn-actions">
            <a href={`${basePath}/favorites`} className="kn-btn kn-btn-secondary">Ընտրյալներ</a>
            <a href={`${basePath}/history`} className="kn-btn kn-btn-secondary">Պատմություն</a>
            {isAdmin && (
              <a href={`${basePath}/admin`} className="kn-btn kn-btn-primary">
                <Shield size={16} /> Ադմին
              </a>
            )}
            <button type="button" className="kn-btn kn-btn-secondary" onClick={logout}>
              <LogOut size={16} /> Դուրս գալ
            </button>
          </div>
        </div>
      ) : (
        <div className="kn-panel-card" style={{ maxWidth: 460 }}>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className={`kn-pill ${mode === "login" ? "is-active" : ""}`}
              onClick={() => setMode("login")}
            >
              Մուտք
            </button>
            <button
              type="button"
              className={`kn-pill ${mode === "register" ? "is-active" : ""}`}
              onClick={() => setMode("register")}
            >
              Գրանցում
            </button>
          </div>

          <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
            {mode === "register" && (
              <>
                <input
                  className="kn-input"
                  placeholder="Օգտանուն (username)"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
                <input
                  className="kn-input"
                  placeholder="Անուն"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </>
            )}
            <input
              className="kn-input"
              type={mode === "login" ? "text" : "email"}
              placeholder={mode === "login" ? "Էլ. փոստ կամ օգտանուն" : "Էլ. փոստ"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              className="kn-input"
              type="password"
              placeholder="Գաղտնաբառ"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit" disabled={busy} className="kn-btn kn-btn-primary">
              {mode === "login" ? "Մուտք գործել" : "Ստեղծել հաշիվ"}
            </button>
          </form>

          <a href={`${basePath}/admin`} className="kn-pill" style={{ width: "fit-content" }}>
            <Shield size={14} /> Կառավարման վահանակ (Admin)
          </a>
        </div>
      )}
    </main>
  );
}
