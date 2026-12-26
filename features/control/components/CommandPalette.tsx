"use client";

import { useEffect, useMemo, useState } from "react";
import { Command, CornerDownLeft, Search } from "lucide-react";
import styles from "../../../app/admin/admin.module.css";

export interface PaletteAction {
  id: string;
  label: string;
  group: string;
  hint?: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  actions,
  placeholder = "Type a command or search…",
}: {
  open: boolean;
  onClose: () => void;
  actions: PaletteAction[];
  placeholder?: string;
}) {
  const [query, setQuery] = useState("");
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery("");
      setIdx(0);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 14);
    return actions
      .filter((a) => `${a.label} ${a.group} ${a.hint || ""}`.toLowerCase().includes(q))
      .slice(0, 16);
  }, [actions, query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setIdx((i) => Math.min(Math.max(0, filtered.length - 1), i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && filtered[idx]) {
        e.preventDefault();
        filtered[idx].run();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, idx, onClose]);

  if (!open) return null;

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div className={styles.paletteCard} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Command Palette">
        <div className={styles.paletteInputRow}>
          <Search size={15} />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIdx(0);
            }}
            placeholder={placeholder}
            className={styles.paletteInput}
          />
          <kbd className={styles.kbd}>ESC</kbd>
        </div>
        <div className={styles.paletteList}>
          {filtered.length === 0 ? (
            <div className={styles.paletteEmpty}>No matching commands or sections.</div>
          ) : (
            filtered.map((a, i) => (
              <button
                key={a.id}
                type="button"
                className={`${styles.paletteItem} ${i === idx ? styles.paletteItemActive : ""}`}
                onMouseEnter={() => setIdx(i)}
                onClick={() => {
                  a.run();
                  onClose();
                }}
              >
                <span className={styles.paletteItemMain}>
                  <Command size={13} />
                  <span>{a.label}</span>
                  <span className={styles.paletteGroup}>{a.group}</span>
                </span>
                <span className={styles.paletteHint}>
                  {a.hint || ""}
                  <CornerDownLeft size={12} />
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
