import { getStore } from "@netlify/blobs";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

export default async (req) => {
  const store = getStore({ name: "comments", consistency: "strong" });

  if (req.method === "GET") {
    const { blobs } = await store.list();
    const items = await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })));
    return json(items.filter(Boolean).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 200));
  }

  if (req.method === "POST") {
    let body;
    try { body = await req.json(); } catch { return json({ error: "בקשה לא תקינה." }, 400); }
    if (body.website) return json({ ok: true }); // honeypot: silently drop bots
    const name = String(body.name || "").trim().slice(0, 40);
    const text = String(body.text || "").trim().slice(0, 1500);
    if (!name || !text) return json({ error: "צריך למלא שם ותגובה." }, 400);
    const date = new Date().toISOString();
    const key = `${date}-${crypto.randomUUID().slice(0, 8)}`;
    await store.setJSON(key, { name, text, date });
    return json({ ok: true }, 201);
  }

  return json({ error: "Method not allowed" }, 405);
};

export const config = { path: "/api/comments" };
