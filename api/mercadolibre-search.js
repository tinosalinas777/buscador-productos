// GET /api/mercadolibre-search?q=jbl+tune+760nc
//
// Proxy server-side a la API pública de Mercado Libre. Corre acá (no en el
// navegador) por dos motivos:
//  1) evita cualquier problema de CORS al llamar directo desde el cliente.
//  2) puede pedir la reputación de cada vendedor (/users/{id}), algo que la
//     búsqueda normal no trae y que en el navegador implicaría N llamados
//     extra sin necesidad.
export default async function handler(req, res) {
  const q = (req.query.q || "").toString().trim();
  if (!q) {
    res.status(400).json({ error: "Falta el parámetro q" });
    return;
  }

  try {
    const searchUrl =
      "https://api.mercadolibre.com/sites/MLA/search?q=" +
      encodeURIComponent(q) +
      "&limit=25";
    const searchRes = await fetch(searchUrl);
    if (!searchRes.ok) {
      throw new Error("Mercado Libre respondió " + searchRes.status);
    }
    const searchData = await searchRes.json();
    const results = (searchData.results || []).filter((r) => r.price > 0);

    // Reputación de vendedor: solo para los primeros 15 vendedores únicos,
    // para no disparar decenas de llamados por una sola búsqueda.
    const sellerIds = [
      ...new Set(results.map((r) => r.seller?.id).filter(Boolean)),
    ].slice(0, 15);

    const sellerEntries = await Promise.allSettled(
      sellerIds.map(async (id) => {
        const r = await fetch(`https://api.mercadolibre.com/users/${id}`);
        if (!r.ok) throw new Error("user " + id + " -> " + r.status);
        const u = await r.json();
        return [
          id,
          {
            nickname: u.nickname,
            levelId: u.seller_reputation?.level_id || null,
            transactionsCompleted:
              u.seller_reputation?.transactions?.completed ?? null,
          },
        ];
      }),
    );

    const sellerMap = Object.fromEntries(
      sellerEntries
        .filter((e) => e.status === "fulfilled")
        .map((e) => e.value),
    );

    const enriched = results.map((r) => ({
      id: r.id,
      title: r.title,
      price: r.price,
      soldQuantity: r.sold_quantity || 0,
      condition: r.condition,
      permalink: r.permalink,
      officialStore: Boolean(r.official_store_id),
      seller: sellerMap[r.seller?.id] || null,
    }));

    res.status(200).json({ query: q, results: enriched });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
}
