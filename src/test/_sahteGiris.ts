// 🧪 Google girişinin uygulama yolu için sahteler: GERÇEK supabase-js / auth-js, sahte sunucu (GoTrue'nun PKCE ve
// eski "implicit" davranışı) ve sahte Capacitor eklentileri. `sayfaAc()` uygulamanın yeniden yüklenmesidir: modüller
// baştan yüklenir, cihazdaki kayıt (localStorage) kalır.
import { webcrypto } from "node:crypto";
import { vi } from "vitest";

export const SUNUCU = "http://sunucu.test";

type Isleyici = (veri: Record<string, unknown>) => void;
/** Sahte eklentilerin durumu; `vi.mock` fabrikaları buradan okur. */
export const cihaz = {
  uygulamada: true,
  acilisUrl: undefined as string | undefined,
  acilanSekmeler: [] as string[],
  cikildi: 0,
  dinleyiciler: new Map<string, Set<Isleyici>>(),
  dinle(ad: string, f: Isleyici) {
    if (!this.dinleyiciler.has(ad)) this.dinleyiciler.set(ad, new Set());
    this.dinleyiciler.get(ad)!.add(f);
    return Promise.resolve({ remove: async () => { this.dinleyiciler.get(ad)?.delete(f); } });
  },
  olay(ad: string, veri: Record<string, unknown> = {}) { for (const f of [...(this.dinleyiciler.get(ad) ?? [])]) f(veri); },
};
export const sahteApp = {
  addListener: (ad: string, f: Isleyici) => cihaz.dinle(ad, f),
  getLaunchUrl: async () => (cihaz.acilisUrl ? { url: cihaz.acilisUrl } : undefined),
  exitApp: async () => { cihaz.cikildi++; },
};
export const sahteBrowser = {
  addListener: (ad: string, f: Isleyici) => cihaz.dinle(ad, f),
  open: async ({ url }: { url: string }) => { cihaz.acilanSekmeler.push(url); },
  close: async () => {},
};

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
/** İmzasız ama biçimi doğru erişim anahtarı (auth-js süresini içinden okur). */
export const erisim = (kim: string) =>
  `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: kim, exp: Math.floor(Date.now() / 1000) + 3600 })}.aW16YQ`;
const kullanici = (kim: string) => ({ id: kim, aud: "authenticated", email: `${kim}@ornek.com`, app_metadata: {}, user_metadata: {}, created_at: "" });

const kodlar = new Map<string, { kim: string; ozet: string }>();
export const istekler: string[] = [];
let sira = 0;

/** Veli açılan sekmede Google'ı bitirdi: sunucunun tarayıcıyı yönlendirdiği dönüş adresi. */
export function donusAdresi(kim: string, sekme = cihaz.acilanSekmeler[cihaz.acilanSekmeler.length - 1]): string {
  const u = new URL(sekme);
  const hedef = u.searchParams.get("redirect_to")!;
  const ozet = u.searchParams.get("code_challenge");
  if (!ozet) return anahtarliAdres(hedef, kim); // eski akış: anahtarlar düz bağlantıda
  const kod = `kod-${++sira}`;
  kodlar.set(kod, { kim, ozet });
  return `${hedef}?code=${kod}`;
}
export const anahtarliAdres = (hedef: string, kim: string) =>
  `${hedef}#access_token=${erisim(kim)}&refresh_token=yenile-${kim}&expires_in=3600&token_type=bearer`;
/** Saldırganın KENDİ başlattığı girişin kodu (doğrulayıcısı bu cihazda yok). */
export function yabanciKod(hedef: string, kim: string): string {
  const kod = `yabanci-${++sira}`;
  kodlar.set(kod, { kim, ozet: "baska-cihazin-ozeti" });
  return `${hedef}?code=${kod}`;
}

async function sunucu(girdi: RequestInfo | URL, secenek?: RequestInit): Promise<Response> {
  const u = new URL(String(girdi instanceof Request ? girdi.url : girdi));
  istekler.push(`${secenek?.method ?? "GET"} ${u.pathname}${u.search}`);
  const json = (v: unknown, durum = 200) =>
    new Response(JSON.stringify(v), { status: durum, headers: { "content-type": "application/json" } });
  if (u.pathname === "/auth/v1/token" && u.searchParams.get("grant_type") === "pkce") {
    const g = JSON.parse(String(secenek?.body)) as { auth_code: string; code_verifier: string };
    const k = kodlar.get(g.auth_code);
    kodlar.delete(g.auth_code); // tek kullanımlık
    const ozet = Buffer.from(await webcrypto.subtle.digest("SHA-256", Buffer.from(g.code_verifier ?? ""))).toString("base64url");
    if (!k || k.ozet !== ozet) return json({ code: "bad_code_verifier", msg: "code challenge does not match" }, 400);
    return json({ access_token: erisim(k.kim), refresh_token: `yenile-${k.kim}`, expires_in: 3600, token_type: "bearer", user: kullanici(k.kim) });
  }
  if (u.pathname === "/auth/v1/user") {
    const anahtar = new Headers(secenek?.headers).get("Authorization")!.replace("Bearer ", "");
    return json(kullanici(JSON.parse(Buffer.from(anahtar.split(".")[1], "base64url").toString()).sub));
  }
  if (u.pathname === "/auth/v1/logout") return new Response(null, { status: 204 });
  return json([]);
}

export function sifirla() {
  localStorage.clear();
  Object.assign(cihaz, { uygulamada: true, acilisUrl: undefined, acilanSekmeler: [], cikildi: 0 });
  cihaz.dinleyiciler.clear();
  istekler.length = 0;
  vi.stubEnv("VITE_SUPABASE_URL", SUNUCU);
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubGlobal("fetch", sunucu);
  vi.stubGlobal("crypto", webcrypto);
  // Aynı süreçteki "eski sayfa" ile konuşmasın.
  vi.stubGlobal("BroadcastChannel", undefined);
}

/** Uygulamayı (yeniden) aç: taze modüller, dinleyiciler kurulu. */
export async function sayfaAc() {
  vi.resetModules();
  cihaz.dinleyiciler.clear();
  const { supabase } = await import("@/integrations/supabase/client");
  const giris = await import("@/lib/nativeAuth");
  const sonuclar: { ok: boolean; message?: string; vazgecildi?: boolean }[] = [];
  const f = (e: Event) => { sonuclar.push((e as CustomEvent).detail); };
  window.addEventListener(giris.NATIVE_AUTH_EVENT, f);
  await supabase.auth.getSession();
  const sok = await giris.installNativeAuthListener();
  const kim = async () => (await supabase.auth.getSession()).data.session?.user.id ?? null;
  return { supabase, giris, sonuclar, kim, kapat: () => { sok(); window.removeEventListener(giris.NATIVE_AUTH_EVENT, f); } };
}
/** Bekleyen işler (sunucu cevapları, özet hesabı) bitsin. */
export const bekle = (ms = 40) => new Promise((r) => setTimeout(r, ms));
