export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Endpoint API untuk sinkronisasi Key-Value ke Cloudflare D1
    if (url.pathname === "/api/sync") {
      const key = url.searchParams.get("key");
      if (!key) {
        return new Response(JSON.stringify({ error: "Missing key" }), { status: 400 });
      }

      // Ambil data dari D1 berdasarkan key
      if (request.method === "GET") {
        const row = await env.DB.prepare(
          "SELECT payload FROM app_state WHERE id = ?"
        )
          .bind(key)
          .first<{ payload: string }>();

        return new Response(row ? row.payload : "null", {
          headers: { "Content-Type": "application/json" },
        });
      }

      // Simpan data ke D1 berdasarkan key
      if (request.method === "POST") {
        const body = await request.text();
        await env.DB.prepare(
          "INSERT INTO app_state (id, payload, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = CURRENT_TIMESTAMP"
        )
          .bind(key, body)
          .run();

        return new Response(JSON.stringify({ ok: true }), {
          headers: { "Content-Type": "application/json" },
        });
      }

      // Hapus data dari D1 berdasarkan key
      if (request.method === "DELETE") {
        await env.DB.prepare("DELETE FROM app_state WHERE id = ?")
          .bind(key)
          .run();

        return new Response(JSON.stringify({ ok: true }), {
          headers: { "Content-Type": "application/json" },
        });
      }
    }

    // Selain /api/sync, tampilkan file frontend React
    return env.ASSETS.fetch(request);
  },
};
