// KAPALI (kararlar/elifba.md E3, 25 Aralık 2026): bu işlev deney kelimelerini kadın sesiyle üretiyordu. Onaylı erkek
// kaydı olmadığı için ses üretmez ve eski kayıtların adresini vermez; hiçbir ekran da çağırmaz (`src/lib/deney.ts`).
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve((req) =>
  req.method === "OPTIONS"
    ? new Response(null, { headers: corsHeaders })
    : new Response(JSON.stringify({ error: "gone" }), { status: 410, headers: { ...corsHeaders, "Content-Type": "application/json" } }));
