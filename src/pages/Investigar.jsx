import { useState } from "react";
import { useAuth } from "../context/AuthContext";

function fmtMoney(n) {
  return "$ " + Math.round(n).toLocaleString("es-AR");
}

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 !== 0 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const LEVEL_LABEL = {
  "5_green": "MercadoLíder Platinum",
  "4_light_green": "MercadoLíder Gold",
  "3_yellow": "MercadoLíder",
  "2_orange": "Vendedor en crecimiento",
  "1_red": "Vendedor nuevo",
};

export default function Investigar() {
  const { signOut } = useAuth();
  const [q, setQ] = useState("");
  const [myCost, setMyCost] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    setLoading(true);
    setError("");
    setData(null);
    try {
      const res = await fetch(
        "/api/mercadolibre-search?q=" + encodeURIComponent(q.trim()),
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error desconocido");
      if (json.results.length === 0) {
        setError(
          `No encontré publicaciones para "${q}". Probá con menos palabras o el nombre del modelo solo.`,
        );
        return;
      }
      setData(json.results);
    } catch (err) {
      setError(
        "No pude consultar Mercado Libre (" +
          err.message +
          "). Probá de nuevo en unos segundos.",
      );
    } finally {
      setLoading(false);
    }
  };

  const myCostNum = myCost.trim()
    ? Number(myCost.replace(/[.\s]/g, "").replace(",", "."))
    : null;

  let verdict = null;
  if (data) {
    const prices = data.map((r) => r.price);
    const med = median(prices);
    const totalVendidos = data.reduce((s, r) => s + r.soldQuantity, 0);
    const sellersConVentas = data.filter((r) => r.soldQuantity >= 50).length;
    const spread = (Math.max(...prices) - Math.min(...prices)) / med;

    let cls = "ok";
    let title = "Rotación y precio consistentes";
    let text =
      "Varias publicaciones coinciden en precio y hay ventas reales acumuladas. Es un producto que rota.";

    if (data.length < 3) {
      cls = "warn";
      title = "Pocas publicaciones para sacar una conclusión firme";
      text =
        "Encontré menos de 3 publicaciones — puede ser un producto de nicho o que el nombre de búsqueda sea muy específico. Probá una búsqueda más general.";
    } else if (totalVendidos < 20) {
      cls = "warn";
      title = "Rotación baja o difícil de confirmar";
      text =
        "Ninguna publicación muestra ventas acumuladas grandes. Puede ser un producto nuevo en el mercado o de rotación lenta.";
    } else if (spread > 1.5) {
      cls = "warn";
      title = "Los precios varían demasiado entre publicaciones";
      text =
        "La diferencia entre el más barato y el más caro es muy grande — puede que estés mezclando modelos distintos (versiones, generaciones) bajo el mismo nombre.";
    }

    if (myCostNum !== null && !isNaN(myCostNum)) {
      const ratio = myCostNum / med;
      if (ratio < 0.35) {
        cls = "bad";
        title = "El precio que te ofrecen es sospechosamente bajo";
        text = `Tu costo (${fmtMoney(myCostNum)}) es menos del 35% de la mediana de mercado (${fmtMoney(med)}). Verificá que sea el mismo producto exacto (modelo, generación) antes de asumir que es genuino.`;
      }
    }

    verdict = { cls, title, text, med, totalVendidos, sellersConVentas };
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Investigar rotación</p>
          <h1>¿Este producto se vende de verdad?</h1>
          <p className="sub">
            Buscá un producto y comparo precio, vendidos y reputación del
            vendedor entre publicaciones de Mercado Libre.
          </p>
        </div>
        <button className="ghost" onClick={signOut}>
          Cerrar sesión
        </button>
      </header>

      <form className="search-form" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="q">Producto a buscar</label>
          <input
            id="q"
            type="text"
            placeholder="ej: JBL Tune 760NC"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="row">
          <div>
            <label htmlFor="cost">Precio que te ofrecen a vos (opcional)</label>
            <input
              id="cost"
              type="text"
              placeholder="ej: 20350"
              value={myCost}
              onChange={(e) => setMyCost(e.target.value)}
              autoComplete="off"
            />
          </div>
          <button type="submit" disabled={loading}>
            {loading ? "Buscando…" : "Investigar"}
          </button>
        </div>
      </form>

      {error && <p className="status err">{error}</p>}

      {verdict && (
        <div className={`verdict ${verdict.cls}`}>
          <h2>{verdict.title}</h2>
          <p>{verdict.text}</p>
          <div className="stats">
            <div>
              <b>{data.length}</b>publicaciones
            </div>
            <div>
              <b>{fmtMoney(verdict.med)}</b>precio mediana
            </div>
            <div>
              <b>{verdict.totalVendidos.toLocaleString("es-AR")}+</b>vendidos
              sumados
            </div>
            <div>
              <b>{verdict.sellersConVentas}</b>vendedores con +50 ventas
            </div>
            {myCostNum && (
              <div>
                <b>{((myCostNum / verdict.med) * 100).toFixed(0)}%</b>tu costo
                vs. mediana
              </div>
            )}
          </div>
        </div>
      )}

      {data && (
        <table>
          <thead>
            <tr>
              <th>Publicación</th>
              <th>Precio</th>
              <th>Vendidos</th>
              <th>Vendedor</th>
            </tr>
          </thead>
          <tbody>
            {[...data]
              .sort((a, b) => a.price - b.price)
              .map((r) => {
                const med = verdict.med;
                const isOutlier = !myCostNum
                  ? r.price < med * 0.5 || r.price > med * 1.8
                  : false;
                return (
                  <tr key={r.id} className={isOutlier ? "outlier" : ""}>
                    <td className="title-cell">
                      <a href={r.permalink} target="_blank" rel="noopener noreferrer">
                        {r.title}
                      </a>
                      {r.officialStore && (
                        <span className="badge-official">Tienda oficial</span>
                      )}
                      {isOutlier && (
                        <div className="flag">Precio fuera de rango — verificar</div>
                      )}
                    </td>
                    <td className="price">{fmtMoney(r.price)}</td>
                    <td>{r.soldQuantity.toLocaleString("es-AR")}</td>
                    <td>
                      {r.seller?.levelId
                        ? LEVEL_LABEL[r.seller.levelId] || r.seller.levelId
                        : "—"}
                      {r.seller?.transactionsCompleted != null && (
                        <div className="muted">
                          {r.seller.transactionsCompleted.toLocaleString("es-AR")}{" "}
                          ventas totales
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      )}
    </div>
  );
}
