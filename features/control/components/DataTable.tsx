"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Download, Search } from "lucide-react";
import styles from "../../../app/admin/admin.module.css";

export interface ColumnDef<T> {
  key: string;
  label: string;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  csvValue?: (row: T) => string;
}

export function DataTable<T extends Record<string, any>>({
  rows,
  columns,
  rowKey,
  searchPlaceholder = "Search…",
  emptyText = "No records found.",
  pageSize = 12,
  exportName,
  toolbarExtra,
}: {
  rows: T[];
  columns: ColumnDef<T>[];
  rowKey: (row: T) => string;
  searchPlaceholder?: string;
  emptyText?: string;
  pageSize?: number;
  exportName?: string;
  toolbarExtra?: React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<string>("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = !q
      ? rows
      : rows.filter((r) =>
          columns.some((c) => {
            const val = c.csvValue ? c.csvValue(r) : String(r[c.key] ?? "");
            return val.toLowerCase().includes(q);
          }),
        );

    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      list = [...list].sort((a, b) => {
        const av = col?.sortValue ? col.sortValue(a) : String(a[sortKey] ?? "");
        const bv = col?.sortValue ? col.sortValue(b) : String(b[sortKey] ?? "");
        if (av < bv) return sortDir === "asc" ? -1 : 1;
        if (av > bv) return sortDir === "asc" ? 1 : -1;
        return 0;
      });
    }
    return list;
  }, [rows, query, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const downloadCsv = () => {
    if (!exportName) return;
    const header = columns.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(",");
    const body = filtered
      .map((r) =>
        columns
          .map((c) => {
            const raw = c.csvValue ? c.csvValue(r) : String(r[c.key] ?? "");
            return `"${raw.replace(/"/g, '""')}"`;
          })
          .join(","),
      )
      .join("\n");
    const blob = new Blob([`${header}\n${body}`], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${exportName}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className={styles.tableCard}>
      <div className={styles.tableToolbar}>
        <div className={styles.tableSearchWrap}>
          <Search size={14} className={styles.tableSearchIcon} />
          <input
            type="search"
            className={styles.tableSearchInput}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
          />
        </div>
        <div className={styles.tableToolbarRight}>
          {toolbarExtra}
          {exportName && (
            <button type="button" className={styles.btnGhost} onClick={downloadCsv}>
              <Download size={13} />
              CSV
            </button>
          )}
        </div>
      </div>

      <div className={styles.tableScroll}>
        <table className={styles.dataTable}>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key}>
                  {c.sortable ? (
                    <button type="button" className={styles.sortBtn} onClick={() => toggleSort(c.key)}>
                      <span>{c.label}</span>
                      {sortKey === c.key ? (sortDir === "asc" ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : null}
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className={styles.tableEmptyCell}>
                  {emptyText}
                </td>
              </tr>
            ) : (
              visible.map((row) => (
                <tr key={rowKey(row)}>
                  {columns.map((c) => (
                    <td key={c.key}>{c.render(row)}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.tableFooter}>
        <span className={styles.mutedSmall}>
          {filtered.length === 0 ? "0" : `${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, filtered.length)}`} / {filtered.length}
        </span>
        <div className={styles.paginationBtns}>
          <button type="button" className={styles.btnGhost} disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            ←
          </button>
          <span className={styles.mutedSmall}>
            {safePage} / {totalPages}
          </span>
          <button type="button" className={styles.btnGhost} disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
            →
          </button>
        </div>
      </div>
    </div>
  );
}
