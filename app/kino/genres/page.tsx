import { listGenres } from "../../../lib/kino/queries";
import { getKinoContext } from "../../../lib/kino/server-context";

export const dynamic = "force-dynamic";

export default async function GenresPage() {
  const ctx = await getKinoContext();
  const genres = listGenres();
  return (
    <main className="kn-main" id="main-content">
      <div className="kn-page-head">
        <h1>Ժանրեր</h1>
        <p>Ընտրեք ժանրը՝ ֆիլմերը և սերիալները դիտելու համար</p>
      </div>
      <div className="kn-grid">
        {genres.map((g) => (
          <a
            key={g.slug}
            href={`${ctx.basePath}/genre/${g.slug}`}
            className="kn-panel-card"
            style={{ textAlign: "center", gap: 6 }}
          >
            <strong style={{ fontSize: 16 }}>{g.name_hy}</strong>
            <span style={{ color: "var(--kn-muted)", fontSize: 12.5 }}>
              {g.name_en} · {g.count || 0}
            </span>
          </a>
        ))}
      </div>
    </main>
  );
}
