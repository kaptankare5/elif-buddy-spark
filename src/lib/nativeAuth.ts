// Google ve Apple girişi uygulamada (Capacitor): sistem tarayıcısında açılır, dönüş `com.elifmim.app://auth/callback`.
// Endless Mum `src/lib/nativeAuth.ts` ile aynı kalıp. Web'de HİÇBİR ŞEY yapmaz (`isNativeAuth()` false).
// Supabase → Authentication → URL Configuration izin listesine bu dönüş adresi eklenmiş olmalı.
//
// ⚠️ GÜVENLİK: dönüş adresini telefondaki HERHANGİ bir uygulama ya da web sayfası açabilir. Bu yüzden:
//  · PKCE (`client.ts`, yalnız uygulamada): bağlantıda oturum anahtarı değil tek kullanımlık kod gelir; kod ancak
//    bu cihazda saklanan doğrulayıcıyla oturuma çevrilir. Bağlantıdaki `access_token` ASLA kabul edilmez.
//  · Bekleyen giriş işareti (localStorage): yalnız bizim başlattığımız, süresi dolmamış giriş için dönüş işlenir ve
//    işaret işlenirken silinir. Bellekte değil cihazda durur: Android tarayıcı açıkken uygulamayı kapatabilir.
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { supabase } from "@/integrations/supabase/client";
import { appleJetonunuSakla } from "@/lib/appleJeton";
import { girisHatasiTurkce, girisTamamlanamadi, type GirisSaglayici, type GirisSonucu } from "@/lib/girisMesaji";

export const NATIVE_AUTH_REDIRECT = "com.elifmim.app://auth/callback";
export const NATIVE_AUTH_EVENT = "elifba-native-auth-result";

/** Bekleyen giriş işareti. */
export const BEKLEYEN_GIRIS_ANAHTARI = "elifba-bekleyen-giris-v1";
/** Başlatılan giriş bu süre içinde dönmezse geçersizdir. */
export const BEKLEYEN_GIRIS_MS = 15 * 60_000;
/** Tarayıcı kapandıktan sonra dönüş bağlantısı bu kadar beklenir (iki olayın sırası belli değil). */
export const DONUS_PAYI_MS = 1_500;

interface BekleyenGiris {
  /** Başladığı an. */
  t: number;
  /** Giriş başlarken uygulamanın elindeki açılış bağlantısının özeti: o bağlantı bu girişin dönüşü olamaz. */
  eski: string | null;
  /** Hangi sağlayıcı (yoksa Google): uygulama tarayıcı açıkken kapansa da ileti ve Apple jetonu doğru olsun. */
  saglayici?: GirisSaglayici;
}

/** Bizim açtığımız giriş sekmesi açık mı (bu açılışta). Başka sekmelerin kapanması girişi ilgilendirmez. */
let sekmeAcik = false;
let kapanmaZamani: ReturnType<typeof setTimeout> | undefined;

export function isNativeAuth(): boolean {
  return Capacitor.isNativePlatform();
}

/** Bağlantının kısa özeti (FNV-1a): işaretin içine bağlantının kendisi yazılmasın. */
function ozet(metin: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < metin.length; i++) h = Math.imul(h ^ metin.charCodeAt(i), 0x01000193) >>> 0;
  return `${metin.length}-${h.toString(36)}`;
}

function bekleyenGiris(): BekleyenGiris | null {
  try {
    const v = JSON.parse(localStorage.getItem(BEKLEYEN_GIRIS_ANAHTARI) || "null") as Partial<BekleyenGiris> | null;
    if (!v || typeof v.t !== "number") return null;
    return { t: v.t, eski: typeof v.eski === "string" ? v.eski : null, saglayici: v.saglayici === "apple" ? "apple" : "google" };
  } catch { return null; }
}
function bekleyenGirisiSil() {
  try { localStorage.removeItem(BEKLEYEN_GIRIS_ANAHTARI); } catch { /* depo kapalı */ }
}

function sekmeBitti() {
  sekmeAcik = false;
  clearTimeout(kapanmaZamani);
}

function yay(sonuc: GirisSonucu) {
  window.dispatchEvent(new CustomEvent<GirisSonucu>(NATIVE_AUTH_EVENT, { detail: sonuc }));
}

async function finishNativeAuth(url: string) {
  let donus: URL;
  try { donus = new URL(url); } catch { return; }
  if (donus.protocol !== "com.elifmim.app:" || donus.hostname !== "auth" || donus.pathname !== "/callback") return;

  const bekleyen = bekleyenGiris();
  // Giriş başlatılmadı (yabancı bağlantı) ya da işlendi (yenilenen sayfada eski açılış bağlantısı): sessizce geç.
  if (!bekleyen || bekleyen.eski === ozet(url)) return;
  const kod = donus.searchParams.get("code");
  const parca = new URLSearchParams(donus.hash.replace(/^#/, ""));
  const hata = donus.searchParams.get("error") ?? parca.get("error")
    ?? donus.searchParams.get("error_description") ?? parca.get("error_description");
  // Ne kod ne hata: PKCE dönüşü değil (ör. `#access_token=`). İşaret durur, gerçek dönüş hâlâ gelebilir.
  if (!kod && !hata) return;

  // Buradan sonrası bir kez: işaret İŞLENMEDEN silinir (aynı bağlantı iki yoldan gelebilir).
  bekleyenGirisiSil();
  sekmeBitti();
  const saglayici = bekleyen.saglayici ?? "google";
  const kim = saglayici === "google" ? {} : { saglayici }; // olayda sağlayıcı yazmıyorsa Google
  try {
    if (Math.abs(Date.now() - bekleyen.t) > BEKLEYEN_GIRIS_MS) {
      yay({ ok: false, message: "Giriş çok uzun sürdü. Lütfen yeniden deneyin." });
      return;
    }
    if (hata || !kod) {
      yay({ ok: false, message: girisHatasiTurkce(hata, saglayici), ...kim });
      return;
    }
    const { data, error } = await supabase.auth.exchangeCodeForSession(kod);
    if (error) throw error;
    // Apple'ın yenileme jetonu yalnız bu cevapta, bir kez gelir (`appleJeton.ts`).
    if (saglayici === "apple") void appleJetonunuSakla(data.session?.provider_refresh_token);
    yay({ ok: true, ...kim });
  } catch (e) {
    // Yalnız hatanın türü: bağlantı ve kod günlüğe yazılmaz.
    console.warn("[Auth] giriş dönüşü oturuma çevrilemedi:", e instanceof Error ? e.name : "bilinmeyen hata");
    yay({ ok: false, message: girisHatasiTurkce(e, saglayici), ...kim });
  } finally {
    try { await Browser.close(); } catch { /* Android Custom Tab zaten kapanmış olabilir. */ }
  }
}

/**
 * Giriş sekmesi kapandı ya da uygulama öne geldi. Dönüş bağlantısı bundan ÖNCE de SONRA da gelebilir; biraz beklenir,
 * gelmezse ekrana "vazgeçildi" denir (düğme açılır). İşaret SİLİNMEZ: sekme küçültülmüş olabilir (Android 13 ve
 * altında küçültme de "kapandı" sayılır) ve veli girişi oradan bitirirse dönüş yine kabul edilir.
 */
function sekmeKapandi() {
  if (!sekmeAcik) return;
  clearTimeout(kapanmaZamani);
  kapanmaZamani = setTimeout(() => {
    if (!sekmeAcik) return;
    sekmeBitti();
    yay({ ok: false, vazgecildi: true });
  }, DONUS_PAYI_MS);
}

/** Girişi sistem tarayıcısında aç. Açılamazsa Türkçe iletili hata fırlatır. */
export async function startNativeOAuth(saglayici: GirisSaglayici): Promise<void> {
  try {
    const eskiUrl = (await App.getLaunchUrl().catch(() => undefined))?.url;
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: saglayici,
      options: {
        redirectTo: NATIVE_AUTH_REDIRECT,
        skipBrowserRedirect: true,
      },
    });
    if (error) throw error;
    if (!data.url) throw new Error("no url");
    const bekleyen: BekleyenGiris = { t: Date.now(), eski: eskiUrl ? ozet(eskiUrl) : null, saglayici };
    localStorage.setItem(BEKLEYEN_GIRIS_ANAHTARI, JSON.stringify(bekleyen));
    clearTimeout(kapanmaZamani);
    sekmeAcik = true;
    await Browser.open({ url: data.url, presentationStyle: "popover" });
  } catch (e) {
    bekleyenGirisiSil();
    sekmeBitti();
    const ileti = girisHatasiTurkce(e, saglayici);
    throw new Error(ileti === girisTamamlanamadi(saglayici) ? "Giriş sayfası açılamadı. Lütfen yeniden deneyin." : ileti);
  }
}

export const startNativeGoogleSignIn = (): Promise<void> => startNativeOAuth("google");

export async function installNativeAuthListener(): Promise<() => void> {
  if (!isNativeAuth()) return () => {};
  const tutamaclar: PluginListenerHandle[] = [];
  tutamaclar.push(await App.addListener("appUrlOpen", ({ url }) => { void finishNativeAuth(url); }));
  tutamaclar.push(await Browser.addListener("browserFinished", sekmeKapandi));
  // `browserFinished` her Android sürümünde gelmiyor; sekme açıkken uygulamanın öne gelmesi de kapanma demektir.
  tutamaclar.push(await App.addListener("resume", sekmeKapandi));
  // Uygulama tarayıcı açıkken kapandıysa dönüş açılış bağlantısıyla gelir.
  const acilis = await App.getLaunchUrl().catch(() => undefined);
  if (acilis?.url) void finishNativeAuth(acilis.url);
  return () => { for (const t of tutamaclar) void t.remove(); };
}
