// 🚪 Çevrimdışı çıkış GERÇEK auth-js ile (denetim 2, 21 Aralık 2026). auth-js internete ulaşamayınca
// `signOut` hata döndürür ve yerel oturumu SİLMEZ; `yerelOturumuKapat` o zaman oturumu yalnız bu cihazda
// kapatır. auth-js iç işlevini (`_removeSession`) değiştirirse bu test kırılır.
import { describe, it, expect } from "vitest";
import { GoTrueClient } from "@supabase/auth-js";
import { yerelOturumuKapat, type CikisAuth } from "@/lib/cikis";

function istemci() {
  const depo = new Map<string, string>();
  const storage = { getItem: (k: string) => depo.get(k) ?? null, setItem: (k: string, v: string) => { depo.set(k, v); }, removeItem: (k: string) => { depo.delete(k); } };
  depo.set("sb-test-auth-token", JSON.stringify({
    access_token: "x.y.z", refresh_token: "r", token_type: "bearer", expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: "u1", aud: "authenticated", app_metadata: {}, user_metadata: {}, created_at: "" },
  }));
  const c = new GoTrueClient({
    url: "http://127.0.0.1:9/auth/v1", storageKey: "sb-test-auth-token", storage, autoRefreshToken: false, persistSession: true,
    detectSessionInUrl: false, fetch: async () => { throw new TypeError("Failed to fetch"); },
  });
  const olaylar: string[] = [];
  c.onAuthStateChange((e) => { olaylar.push(e); });
  return { c, depo, olaylar };
}

describe("🚪 çevrimdışı çıkış (gerçek auth-js)", () => {
  it("düz signOut internet yokken oturumu SİLMEZ (eski Elif Ba yolu bu yüzden hiçbir şey yapmıyordu)", async () => {
    const { c, depo } = istemci();
    const r = await c.signOut({ scope: "local" });
    expect(r.error).toBeTruthy();
    expect(depo.has("sb-test-auth-token")).toBe(true);
  });

  it("yerelOturumuKapat: oturum bu cihazda kapanır, SIGNED_OUT yayılır", async () => {
    const { c, depo, olaylar } = istemci();
    const r = await yerelOturumuKapat(c as unknown as CikisAuth);
    expect(r.ok).toBe(true);
    expect(r.hata).toBeTruthy();
    expect(depo.has("sb-test-auth-token")).toBe(false);
    expect(olaylar).toContain("SIGNED_OUT");
  });
});
