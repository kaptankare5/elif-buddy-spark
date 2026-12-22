// 🍎 Apple girişinin yenileme jetonu (Apple 5.1.1(v): Apple ile açılan hesap silinince Apple yetkisi de geri alınır).
// Endless Mum `src/lib/appleJeton.ts` ile aynı; hesap, tablo ve `hesap-sil` işlevi ORTAK, sunucu tarafı orada durur.
//
// Geri alma (`https://appleid.apple.com/auth/revoke`) kullanıcının Apple yenileme ya da erişim jetonunu ister.
// Supabase bu jetonu SAKLAMAZ: `provider_refresh_token` yalnız girişten hemen sonra, BİR KEZ oturumda gelir
// (supabase-js `onAuthStateChange` belgesi: "emit these values only once… send them to your backend"). Bu yüzden
// Apple girişinden sonra jeton sunucuya, yalnız hesap sahibinin yazabildiği tabloya yazılır
// (Endless Mum deposu, `supabase/apple-jetonlari.sql` → `apple_jetonu_kaydet`); `hesap-sil` silmeden önce okur ve Apple'a geri aldırır.
//
// Yalnız Apple girişinde; Google girişinin jetonu SAKLANMAZ. Web'de giriş başlarken cihaza işaret konur
// (`appleGirisiBasladi`), jeton SIGNED_IN oturumundan okunur. Uygulamada (PKCE) jeton `exchangeCodeForSession`
// cevabından okunur ve sağlayıcı bekleyen giriş işaretinde durur (`nativeAuth.ts`); dönüş adresinden jeton okunmaz.
// Kayıt düşerse giriş YİNE olur; yalnız silmede Apple yetkisi geri alınamaz (işlev günlüğe yazar).
import type { Session } from "@supabase/supabase-js";

export const APPLE_GIRIS_ISARETI = "elifba-apple-giris-v1";
/** Web'de Apple'a gidip dönmek bu süreyi aşmaz; eski işaret başka bir girişin jetonunu yazdırmasın. */
const ISARET_OMRU_MS = 30 * 60 * 1000;

export function appleGirisiBasladi(): void {
  try { localStorage.setItem(APPLE_GIRIS_ISARETI, String(Date.now())); } catch { /* yer yok: jeton saklanmaz */ }
}
/** Başka sağlayıcıyla giriş başladı: yarım kalmış Apple girişinin işareti onun jetonunu yazdırmasın. */
export function appleGirisiBirakildi(): void {
  try { localStorage.removeItem(APPLE_GIRIS_ISARETI); } catch { /* */ }
}

/** Son başlatılan giriş Apple mı? Cihazdan okunur: giriş sırasında uygulama kapanıp yeniden açılsa da bilinir. */
export function appleGirisiSuruyor(): boolean {
  try {
    const t = Number(localStorage.getItem(APPLE_GIRIS_ISARETI));
    return t > 0 && Date.now() - t < ISARET_OMRU_MS;
  } catch { return false; }
}

interface RpcIstemci {
  rpc(ad: string, p: Record<string, unknown>): PromiseLike<{ error: { code?: string; message: string } | null }>;
}

/** Hata sessiz kalmaz; jetonun kendisi günlüğe ASLA yazılmaz. */
function kayitHatasi(jeton: string, hata: string): void {
  console.warn("[apple] jeton saklanamadı:", hata.split(jeton).join("[gizli]").trim());
}

/** Jetonu hesaba yaz (yalnız girişliyken; işlev çağıranın kendi satırına yazar). Döner: yazıldı mı; hata FIRLATMAZ. */
export async function appleJetonunuSakla(jeton: string | null | undefined): Promise<boolean> {
  appleGirisiBirakildi();
  if (!jeton) { console.warn("[apple] girişte yenileme jetonu gelmedi; hesap silinince Apple yetkisi geri alınamaz"); return false; }
  try {
    // İstemci burada yüklenir: `hesap.ts` bu modülü baştan yükler, istemciyi yüklemez.
    const { supabase } = await import("@/integrations/supabase/client");
    // Tür dosyası işlevi henüz tanımıyor (SQL elle kurulur). ⚠️ `rpc` NESNE ÜSTÜNDEN çağrılır: değişkene alınınca
    // `this` kopuyor, istek hiç gitmiyordu.
    const { error } = await (supabase as unknown as RpcIstemci).rpc("apple_jetonu_kaydet", { _jeton: jeton });
    if (!error) return true;
    kayitHatasi(jeton, `${error.code ?? ""} ${error.message}`);
  } catch (e) {
    kayitHatasi(jeton, e instanceof Error ? `${e.name}: ${e.message}` : String(e));
  }
  return false;
}

/** Web: Apple girişinden dönen oturum jetonu taşır (yalnız SIGNED_IN olayında, bir kez). */
export function oturumdanAppleJetonu(olay: string, oturum: Session | null): void {
  if (olay !== "SIGNED_IN" || !oturum?.provider_refresh_token || !appleGirisiSuruyor()) return;
  void appleJetonunuSakla(oturum.provider_refresh_token);
}
