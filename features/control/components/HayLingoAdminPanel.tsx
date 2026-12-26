"use client";

import { useCallback, useEffect, useState } from "react";
import { BookOpen, Plus, RefreshCw } from "lucide-react";
import styles from "../../../app/admin/admin.module.css";

export function HayLingoAdminPanel({
  onNotify,
}: {
  onNotify: (text: string, isError?: boolean) => void;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [levelFilter, setLevelFilter] = useState("");
  const [wordForm, setWordForm] = useState({
    word: "",
    armenian: "",
    russian: "",
    pronunciation: "",
    ipa: "",
    exampleEn: "",
    exampleHy: "",
    exampleRu: "",
    level: "A1",
    category: "Vocabulary",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = levelFilter ? `?level=${encodeURIComponent(levelFilter)}` : "";
      const r = await fetch(`/api/v1/haylingo${q}`, { cache: "no-store" });
      const d = await r.json();
      if (r.ok && d.ok) setData(d);
    } finally {
      setLoading(false);
    }
  }, [levelFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const addVocab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wordForm.word.trim() || !wordForm.armenian.trim()) return;
    const id = `hl-${wordForm.level.toLowerCase()}-${wordForm.word.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    const r = await fetch("/api/v1/haylingo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "upsert_vocab", item: { id, ...wordForm } }),
    });
    const d = await r.json().catch(() => ({}));
    onNotify(r.ok && d.ok ? `Saved word "${wordForm.word}" to MySQL` : d.error || "Save failed", !(r.ok && d.ok));
    if (r.ok && d.ok) {
      setWordForm({ word: "", armenian: "", russian: "", pronunciation: "", ipa: "", exampleEn: "", exampleHy: "", exampleRu: "", level: wordForm.level, category: wordForm.category });
      void load();
    }
  };

  const cur = data?.curriculum;

  return (
    <div className={styles.stack}>
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>HayLingo Learners</span>
          <strong className={styles.kpiValue}>{data?.usersConnected ? data.usersCount : "Not Connected"}</strong>
          <span className={styles.kpiMeta}>MySQL haylingo_users</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Verified Vocabulary</span>
          <strong className={styles.kpiValue}>{cur?.totals?.vocabulary ?? "—"}</strong>
          <span className={styles.kpiMeta}>Target: 15,000 (MySQL: {cur?.dbVocabCount ?? 0})</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Verified Lessons</span>
          <strong className={styles.kpiValue}>{cur?.totals?.lessons ?? "—"}</strong>
          <span className={styles.kpiMeta}>Target: 1,400 (MySQL: {cur?.dbLessonCount ?? 0})</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Curriculum Sections</span>
          <strong className={styles.kpiValue}>{cur?.sections?.length ?? 15}</strong>
          <span className={styles.kpiMeta}>CEFR A1–C2 + SM-2 SRS</span>
        </div>
      </div>

      <div className={styles.panel}>
        <div className={styles.panelHead}>
          <h3><BookOpen size={14} style={{ display: "inline", marginRight: 6 }} />CEFR A1–C2 Curriculum Progress (Verified vs Project Targets)</h3>
          <button type="button" className={styles.btnGhost} onClick={() => void load()} disabled={loading}>
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
        <div className={styles.grid3}>
          {["A1", "A2", "B1", "B2", "C1", "C2"].map((lvl) => {
            const st = cur?.byLevel?.[lvl];
            return (
              <div key={lvl} className={styles.appCard}>
                <div className={styles.appCardTop}>
                  <strong>CEFR {lvl}</strong>
                  <button
                    type="button"
                    className={levelFilter === lvl ? styles.btnPrimary : styles.btnGhost}
                    onClick={() => setLevelFilter(levelFilter === lvl ? "" : lvl)}
                  >
                    Filter
                  </button>
                </div>
                <div className={styles.mutedSmall}>
                  Words: <strong>{st?.words ?? 0}</strong> / {st?.targetWords ?? 0} · Lessons: <strong>{st?.lessons ?? 0}</strong> / {st?.targetLessons ?? 0}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className={styles.grid2}>
        <div className={styles.panel}>
          <div className={styles.panelHead}><h3>Add / Update Vocabulary Entry (MySQL)</h3></div>
          <form onSubmit={addVocab} className={styles.stack}>
            <div className={styles.grid2}>
              <input placeholder="English word *" required value={wordForm.word} onChange={(e) => setWordForm({ ...wordForm, word: e.target.value })} className={styles.input} />
              <input placeholder="Armenian translation *" required value={wordForm.armenian} onChange={(e) => setWordForm({ ...wordForm, armenian: e.target.value })} className={styles.input} />
              <input placeholder="Russian translation" value={wordForm.russian} onChange={(e) => setWordForm({ ...wordForm, russian: e.target.value })} className={styles.input} />
              <input placeholder="IPA (e.g. /ˈnet.wɜːrk/)" value={wordForm.ipa} onChange={(e) => setWordForm({ ...wordForm, ipa: e.target.value })} className={styles.input} />
              <select value={wordForm.level} onChange={(e) => setWordForm({ ...wordForm, level: e.target.value })} className={styles.input}>
                {["A1", "A2", "B1", "B2", "C1", "C2"].map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
              <select value={wordForm.category} onChange={(e) => setWordForm({ ...wordForm, category: e.target.value })} className={styles.input}>
                {(cur?.sections || ["Vocabulary"]).map((s: string) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <input placeholder="Example sentence (EN)" value={wordForm.exampleEn} onChange={(e) => setWordForm({ ...wordForm, exampleEn: e.target.value })} className={styles.input} />
            <input placeholder="Example translation (HY)" value={wordForm.exampleHy} onChange={(e) => setWordForm({ ...wordForm, exampleHy: e.target.value })} className={styles.input} />
            <button type="submit" className={styles.btnPrimary}><Plus size={13} /> Save Vocabulary Entry</button>
          </form>
        </div>

        <div className={styles.panel}>
          <div className={styles.panelHead}><h3>Registered HayLingo Users ({data?.users?.length ?? 0})</h3></div>
          <div className={styles.logList}>
            {(data?.users || []).length === 0 ? (
              <p className={styles.mutedSmall}>{data?.usersConnected ? "No users registered yet." : "MySQL not connected."}</p>
            ) : (
              data.users.map((u: any) => (
                <div key={u.id} className={styles.logRow}>
                  <div style={{ flex: 1 }}>
                    <strong>{u.email}</strong> <span className={styles.monoMuted}>#{u.id}</span>
                  </div>
                  <button
                    type="button"
                    className={styles.btnGhost}
                    onClick={async () => {
                      const r = await fetch("/api/v1/haylingo", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "toggle_user_suspend", userId: Number(u.id), suspended: true }),
                      });
                      onNotify(r.ok ? `Suspended user #${u.id}` : "Action failed", !r.ok);
                    }}
                  >
                    Suspend
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
