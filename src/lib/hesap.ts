// 🔑 HESAP — Elif Ba'da isteğe bağlı, YALNIZ Google ile (21 Aralık 2026); `VITE_APPLE_GIRIS` açıksa Apple da.
//
// Kullanıcı kararları (plan-2026-12-21-kayit-ve-hesap.md): hesap ZORUNLU DEĞİL, uygulama hesapsız açılır;
// yeni e-posta kaydı yok. Hesap Endless Mum ile ORTAK (aynı Supabase projesi `oyunlar-ortak`), veri AYRI.
// Giriş düğmeleri (Google, Apple) her yerde veli kapısının (`ParentGate`) ARKASINDADIR; bu modül kapıyı kurmaz.
import { Capacitor } from "@capacitor/core";
import { bulutDurumu, esitle } from "@/lib/bulutIlerleme";
import { appleGirisiBasladi, appleGirisiBirakildi } from "@/lib/appleJeton";
import type { GirisSaglayici } from "@/lib/girisMesaji";

/** Elif Ba'nın yayın adresi. Supabase → Authentication → URL Configuration izin listesinde olmalı. */
export const SITE = "https://elifmim.com";

/**
 * Google'dan dönüş adresi. Sitede bulunulan kök (elifmim.com ya da www) — cihazdaki ilerleme o alan
 * adının deposunda durduğu için başka alan adına dönmek misafir veriyi "kaybettirirdi". Geliştirmede
 * yerel sunucu. Başka her yerde (önizleme, ileride Capacitor'un https://localhost'u) elifmim.com.
 * ⚠️ İzin listesinde olmayan adres verilirse Supabase "Site URL"e döner — o da Endless Mum'un adresi.
 */
export function girisDonusAdresi(konum: { hostname: string; origin: string } = window.location, gelistirme = import.meta.env.DEV): string {
  if (/^(www\.)?elifmim\.com$/.test(konum.hostname)) return konum.origin;
  if (gelistirme) return konum.origin;
  return SITE;
}

type OAuthIstemci = {
  auth: {
    signInWithOAuth(o: { provider: GirisSaglayici; options: { redirectTo: string } }): PromiseLike<{ error: { message: string } | null }>;
  };
};

// ---- Girişten sonra başlatılan sayfaya dönüş ----------------------------------------------------
// Google dönüşü sitenin KÖKÜNE gelir (izin listesinde yalnız kök olduğundan emin olduğumuz adres; yol
// eklenip listede yoksa Supabase Endless Mum'un adresine düşer). Başlatılan sayfa cihazda not edilir,
// dönüşte `GirisDonusu` oraya götürür (Ayarlar'dan başlayınca Ayarlar).
export const GIRIS_DONUS_ANAHTARI = "elifba-giris-donus-v1";
/** Not bu kadar eskiyse kullanılmaz (giriş yarıda kaldı, sonra başka bir gün açıldı). */
export const GIRIS_DONUS_MS = 15 * 60_000;
const guvenliYol = (y: unknown): y is string => typeof y === "string" && /^\/(?!\/)[^\s\\]*$/.test(y) && y.length < 300;

/** Girişi başlatan sayfayı not et. */
export function girisDonusunuNotEt(yol: string, simdi = Date.now()) {
  if (!guvenliYol(yol)) return;
  try { localStorage.setItem(GIRIS_DONUS_ANAHTARI, JSON.stringify({ yol, t: simdi })); } catch { /* */ }
}
/** Girişten dönünce gidilecek sayfa (bir kez okunur, sonra silinir). Yoksa/eskiyse null. */
export function girisDonusYolu(simdi = Date.now()): string | null {
  try {
    const ham = localStorage.getItem(GIRIS_DONUS_ANAHTARI);
    if (!ham) return null;
    localStorage.removeItem(GIRIS_DONUS_ANAHTARI);
    const v = JSON.parse(ham) as { yol?: unknown; t?: unknown };
    if (!guvenliYol(v.yol) || typeof v.t !== "number" || simdi - v.t > GIRIS_DONUS_MS || simdi < v.t) return null;
    return v.yol;
  } catch { return null; }
}

/**
 * Girişi başlat (sayfa sağlayıcıya yönlenir). Döner: hata iletisi ya da null. Google ve Apple AYNI yoldan gider;
 * Apple düğmesi yalnız `appleGirisAcik()` doğruyken görünür (`platformMagaza.ts`).
 */
async function saglayiciIleGiris(saglayici: GirisSaglayici, istemci?: OAuthIstemci, donusYolu?: string): Promise<string | null> {
  try {
    girisDonusunuNotEt(donusYolu ?? `${window.location.pathname}${window.location.search}`);
    // Uygulama (Android, iOS): sistem tarayıcısında açılır, dönüşü `nativeAuth.ts` kurar (web yolu değişmez).
    if (!istemci && Capacitor.isNativePlatform()) {
      await (await import("@/lib/nativeAuth")).startNativeOAuth(saglayici);
      return null;
    }
    // Web: yalnız Apple dönüşündeki yenileme jetonu saklanır (`appleJeton.ts`). Uygulamada sağlayıcı bekleyen giriş işaretindedir.
    if (saglayici === "apple") appleGirisiBasladi(); else appleGirisiBirakildi();
    const sb = istemci ?? ((await import("@/integrations/supabase/client")).supabase as unknown as OAuthIstemci);
    const { error } = await sb.auth.signInWithOAuth({ provider: saglayici, options: { redirectTo: girisDonusAdresi() } });
    return error ? error.message : null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}
export const googleIleGiris = (istemci?: OAuthIstemci, donusYolu?: string) => saglayiciIleGiris("google", istemci, donusYolu);
export const appleIleGiris = (istemci?: OAuthIstemci, donusYolu?: string) => saglayiciIleGiris("apple", istemci, donusYolu);

/** Çıkıştan önce göndermenin en uzun süresi: ağ asılı kalırsa veli "Çık"ta bekleyip durmasın. */
export const CIKIS_GONDER_MS = 8_000;
/**
 * Çıkıştan ÖNCE son değişiklikleri hesaba gönder (en çok `sureMs`). Döner: her şey hesaba ulaştı mı.
 * `false` ise (internet yok, süre doldu) çıkış yine yapılabilir, ilerleme bu cihazda kalır; aynı hesapla
 * girince gönderilir. Başka bir hesap girerse "Ayrı tut" bu yüzden bekler (`yerelSahip.ts`). Hesaba
 * sığmayan kayıt "gönderilemedi" sayılmaz (`bulutIlerleme.ts` → `sigmayan`).
 */
export async function cikisOncesiGonder(sureMs = CIKIS_GONDER_MS): Promise<boolean> {
  if (!bulutDurumu().uid) return true;
  let zaman: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      esitle().catch(() => false),
      new Promise<boolean>((r) => { zaman = setTimeout(() => r(false), sureMs); }),
    ]);
  } finally { clearTimeout(zaman); }
}
