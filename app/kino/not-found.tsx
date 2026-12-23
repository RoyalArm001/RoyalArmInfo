import { Clapperboard } from "lucide-react";
import { getKinoContext } from "../../lib/kino/server-context";

export default async function KinoNotFound() {
  const ctx = await getKinoContext();
  return (
    <main className="kn-main" id="main-content">
      <div className="kn-empty" style={{ marginTop: 48 }}>
        <Clapperboard size={44} />
        <h1 style={{ margin: 0, fontSize: 26, color: "#fff" }}>Էջը չի գտնվել (404)</h1>
        <p style={{ margin: 0 }}>Այս ֆիլմը կամ սերիալը հեռացված է կամ հասցեն սխալ է։</p>
        <a href={ctx.basePath || "/"} className="kn-btn kn-btn-primary">
          Վերադառնալ գլխավոր էջ
        </a>
      </div>
    </main>
  );
}
