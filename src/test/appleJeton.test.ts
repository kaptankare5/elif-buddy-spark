// 🍎 Apple girişinin yenileme jetonu (Apple 5.1.1(v)) — istemci tarafı (`src/lib/appleJeton.ts`, `nativeAuth.ts`).
// Jeton YALNIZ Apple girişinde saklanır; uygulamada kod değişiminin cevabından, web'de oturumdan okunur. Google'ınki saklanmaz.
// Sunucu tarafı (tablo, `hesap-sil`) Endless Mum deposunda; onun testi de orada (`appleIptal.test.ts`).
import { describe, it, expect, vi, beforeEach } from "vitest";

// ⚠️ İstemci GERÇEK (`createClient`), yalnız ağ sahte: sahte `rpc` işlevi, gerçek istemcide `this` kopunca isteğin
// hiç gitmediğini gizliyordu.
const ag = vi.hoisted(() => ({
  istekler: [] as { yol: string; govde: unknown; yetki: string | null }[],
  /** Kod değişiminde sunucunun verdiği sağlayıcı jetonu. */
  saglayiciJetonu: null as string | null,
  jwt: "",
  rpcCevap: () => new Response("null", { status: 200, headers: { "content-type": "application/json" } }),
}));
vi.mock("@/integrations/supabase/client", async () => {
  const { createClient } = await import("@supabase/supabase-js");
  const getir = async (u: RequestInfo | URL, o?: RequestInit) => {
    const yol = new URL(String(u)).pathname;
    const b = new Headers(o?.headers);
    ag.istekler.push({ yol, govde: o?.body ? JSON.parse(String(o.body)) : null, yetki: b.get("authorization") });
    if (yol === "/auth/v1/token") {
      const user = { id: "veli-1", aud: "authenticated", app_metadata: {}, user_metadata: {}, created_at: "" };
      return new Response(JSON.stringify({ access_token: ag.jwt, refresh_token: "r", token_type: "bearer", expires_in: 3600, user,
        provider_refresh_token: ag.saglayiciJetonu }), { status: 200, headers: { "content-type": "application/json" } });
    }
    return ag.rpcCevap();
  };
  return { supabase: createClient("https://ornek.invalid", "anahtar", { global: { fetch: getir as typeof fetch }, auth: { autoRefreshToken: false, flowType: "pkce", detectSessionInUrl: false } }) };
});
const uyg = vi.hoisted(() => ({ dinleyici: null as null | ((o: { url: string }) => void), acilis: null as null | { url: string } }));
vi.mock("@capacitor/app", () => ({
  App: {
    addListener: vi.fn(async (ad: string, f: (o: { url: string }) => void) => { if (ad === "appUrlOpen") uyg.dinleyici = f; return { remove: async () => {} }; }),
    getLaunchUrl: vi.fn(async () => uyg.acilis),
  },
}));
vi.mock("@capacitor/browser", () => ({ Browser: { open: vi.fn(async () => {}), close: vi.fn(async () => {}), addListener: vi.fn(async () => ({ remove: async () => {} })) } }));
vi.mock("@capacitor/core", async (asil) => {
  const a = await asil<typeof import("@capacitor/core")>();
  return { ...a, Capacitor: { ...a.Capacitor, isNativePlatform: () => true, getPlatform: () => "ios" } };
});

describe("istemci: Apple yenileme jetonunun saklanması (gerçek Supabase istemcisi)", () => {
  const cevap = ag.rpcCevap;
  beforeEach(() => {
    localStorage.clear(); vi.resetModules(); vi.restoreAllMocks();
    Object.assign(ag, { istekler: [], rpcCevap: cevap, saglayiciJetonu: null, jwt: JWT }); uyg.acilis = null;
  });

  const parca = (o: unknown) => btoa(JSON.stringify(o)).replace(/=+$/, "");
  const JWT = `${parca({ alg: "HS256", typ: "JWT" })}.${parca({ sub: "veli-1", exp: Math.floor(Date.now() / 1000) + 3600 })}.aW16YQ`;
  /** Sunucu bu girişte sağlayıcı jetonu olarak `jeton` verir; dönüş adresinde yalnız kod vardır (PKCE). */
  const donus = (jeton: string) => { ag.saglayiciJetonu = jeton; return "com.elifmim.app://auth/callback?code=kod-1"; };
  const kayitlar = () => ag.istekler.filter((i) => i.yol === "/rest/v1/rpc/apple_jetonu_kaydet");
  const birAn = () => new Promise((ok) => setTimeout(ok, 30));
  const sonuc = (n: typeof import("@/lib/nativeAuth")) =>
    new Promise<import("@/lib/girisMesaji").GirisSonucu>((ok) =>
      window.addEventListener(n.NATIVE_AUTH_EVENT, (e) => ok((e as CustomEvent).detail), { once: true }));

  async function girisDonusu(saglayici: "google" | "apple", jeton: string) {
    const n = await import("@/lib/nativeAuth");
    await n.installNativeAuthListener();
    await n.startNativeOAuth(saglayici);
    const bitti = sonuc(n);
    uyg.dinleyici!({ url: donus(jeton) });
    return bitti;
  }

  it("Apple girişinde istek GERÇEKTEN gider, kullanıcının oturumuyla", async () => {
    expect(await girisDonusu("apple", "apple-yenileme-1")).toEqual({ ok: true, saglayici: "apple" });
    await vi.waitFor(() => expect(kayitlar()).toEqual([
      { yol: "/rest/v1/rpc/apple_jetonu_kaydet", govde: { _jeton: "apple-yenileme-1" }, yetki: `Bearer ${JWT}` },
    ]));
  });

  it("dönüş adresindeki anahtarlar ve sağlayıcı jetonu kabul edilmez (yalnız kod)", async () => {
    const n = await import("@/lib/nativeAuth");
    await n.installNativeAuthListener();
    await n.startNativeOAuth("apple");
    uyg.dinleyici!({ url: `com.elifmim.app://auth/callback#access_token=${JWT}&refresh_token=r&provider_refresh_token=yabanci` });
    await birAn();
    expect(ag.istekler).toEqual([]);
  });

  it("Google girişinin jetonu saklanmaz; yarım bırakılmış Apple girişinden sonra da", async () => {
    const n = await import("@/lib/nativeAuth");
    await n.startNativeOAuth("apple"); // veli vazgeçti, dönüş gelmedi
    await girisDonusu("google", "google-yenileme");
    await birAn();
    expect(kayitlar()).toEqual([]);
  });

  it("giriş sürerken uygulama kapanırsa yeniden açılışta giriş yine Apple sayılır", async () => {
    await (await import("@/lib/nativeAuth")).startNativeOAuth("apple");
    vi.resetModules(); // uygulama kapandı; dönüş adresi uygulamayı baştan açar
    uyg.acilis = { url: donus("apple-yenileme-2") };
    const n = await import("@/lib/nativeAuth");
    const bitti = sonuc(n);
    await n.installNativeAuthListener();
    expect(await bitti).toMatchObject({ ok: true, saglayici: "apple" });
    await vi.waitFor(() => expect(kayitlar().map((k) => k.govde)).toEqual([{ _jeton: "apple-yenileme-2" }]));
  });

  it("Apple dönüşü hata verirse ileti Türkçedir ve Apple'ı anar", async () => {
    const n = await import("@/lib/nativeAuth");
    await n.installNativeAuthListener();
    await n.startNativeOAuth("apple");
    const bitti = sonuc(n);
    uyg.dinleyici!({ url: "com.elifmim.app://auth/callback?error=access_denied" });
    expect(await bitti).toEqual({ ok: false, saglayici: "apple", message: "Apple girişine izin verilmedi." });
  });

  it("kayıt düşerse giriş yine olur, hata günlüğe jeton OLMADAN yazılır", async () => {
    const uyari = vi.spyOn(console, "warn").mockImplementation(() => {});
    ag.rpcCevap = () => new Response(JSON.stringify({ code: "22023", message: "gecersiz jeton: gizli-jeton-77" }),
      { status: 400, headers: { "content-type": "application/json" } });
    expect((await girisDonusu("apple", "gizli-jeton-77")).ok).toBe(true);
    await vi.waitFor(() => expect(uyari).toHaveBeenCalled());
    const yazi = uyari.mock.calls.flat().map(String).join(" ");
    expect(yazi).toMatch(/jeton saklanamadı.*22023/);
    expect(yazi).not.toContain("gizli-jeton-77");
  });

  it("web: yalnız Apple girişi başlatılmışsa SIGNED_IN oturumundaki jeton yazılır, bir kez", async () => {
    const j = await import("@/lib/appleJeton");
    const oturum = { provider_refresh_token: "web-apple" } as never;
    j.oturumdanAppleJetonu("SIGNED_IN", oturum); // işaret yok (ör. Google girişi)
    j.appleGirisiBasladi();
    j.oturumdanAppleJetonu("TOKEN_REFRESHED", oturum);
    await birAn();
    expect(kayitlar()).toEqual([]);
    j.oturumdanAppleJetonu("SIGNED_IN", oturum);
    j.oturumdanAppleJetonu("SIGNED_IN", oturum); // işaret tüketildi
    await birAn();
    expect(kayitlar().map((k) => k.govde)).toEqual([{ _jeton: "web-apple" }]);
  });

  it("web: AuthProvider dönen oturumu bu modüle gerçekten verir", async () => {
    const { supabase } = await import("@/integrations/supabase/client");
    let olay!: (e: string, s: unknown) => void;
    vi.spyOn(supabase.auth, "onAuthStateChange").mockImplementation(((f: typeof olay) => {
      olay = f; return { data: { subscription: { unsubscribe() {} } } };
    }) as never);
    const { AuthProvider } = await import("@/hooks/useAuth");
    const { render, act } = await import("@testing-library/react");
    const { createElement } = await import("react");
    const { appleGirisiBasladi } = await import("@/lib/appleJeton");
    const r = render(createElement(AuthProvider, null, "x"));
    appleGirisiBasladi();
    // Oturumda kullanıcı yok: yalnız jeton yolu sınanır, bulut eşitlemesi başlamaz.
    act(() => { olay("SIGNED_IN", { provider_refresh_token: "web-apple-2" }); });
    await vi.waitFor(() => expect(kayitlar().map((k) => k.govde)).toEqual([{ _jeton: "web-apple-2" }]));
    r.unmount();
  }, 60_000);
});
