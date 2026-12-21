// Google (ve ayar açıksa Apple) girişi uygulamada (Capacitor): sistem tarayıcısında açılır, dönüş
// `com.elifmim.app://auth/callback`. Endless Mum `src/lib/nativeAuth.ts` ile aynı kalıp. Web'de HİÇBİR ŞEY yapmaz
// (`isNativeAuth()` false). Supabase → Authentication → URL Configuration izin listesine bu dönüş adresi eklenmiş olmalı.
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { supabase } from "@/integrations/supabase/client";
import { appleGirisiBasladi, appleGirisiBirakildi, appleGirisiSuruyor, appleJetonunuSakla } from "@/lib/appleJeton";

export const NATIVE_AUTH_REDIRECT = "com.elifmim.app://auth/callback";
export const NATIVE_AUTH_EVENT = "elifba-native-auth-result";
let lastCallbackUrl: string | null = null;

/** Uygulamada tarayıcı sekmesiyle yapılan giriş. Apple yalnız ayar açıkken (`platformMagaza.ts` → `appleGirisAcik`). */
export type GirisSaglayici = "google" | "apple";
export const SAGLAYICI_ADI: Record<GirisSaglayici, string> = { google: "Google", apple: "Apple" };
/** Son başlatılan giriş: dönüşteki hata metni doğru sağlayıcıyı ansın. */
let sonSaglayici: GirisSaglayici | null = null;
/** Bu açılışta giriş başlatılmadıysa (tarayıcıdayken uygulama kapandı) cihazdaki Apple işaretine bakılır. */
const girisSaglayicisi = (): GirisSaglayici => sonSaglayici ?? (appleGirisiSuruyor() ? "apple" : "google");

/** Giriş sonucu olayının içeriği; `saglayici` hata metninin doğru adı anması için. */
export interface GirisSonucu { ok: boolean; message?: string; saglayici?: GirisSaglayici }

/** Ekrana yazılacak giriş hatası: sunucunun metni, yoksa girişi başlatan sağlayıcının adıyla. */
export function girisHataMetni(d: GirisSonucu | null | undefined): string {
  return d?.message || `${SAGLAYICI_ADI[d?.saglayici ?? girisSaglayicisi()]} girişi tamamlanamadı.`;
}

export function isNativeAuth(): boolean {
  return Capacitor.isNativePlatform();
}

function callbackParams(url: string) {
  const parsed = new URL(url);
  const query = parsed.searchParams;
  const hash = new URLSearchParams(parsed.hash.replace(/^#/, ""));
  return {
    code: query.get("code"),
    accessToken: hash.get("access_token") ?? query.get("access_token"),
    refreshToken: hash.get("refresh_token") ?? query.get("refresh_token"),
    /** Sağlayıcının (Apple) yenileme jetonu: `setSession` onu oturuma koymaz, buradan okunur (`appleJeton.ts`). */
    providerRefreshToken: hash.get("provider_refresh_token") ?? query.get("provider_refresh_token"),
    error: query.get("error_description") ?? hash.get("error_description")
      ?? query.get("error") ?? hash.get("error"),
  };
}

async function finishNativeAuth(url: string) {
  let callback: URL;
  try { callback = new URL(url); } catch { return; }
  if (callback.protocol !== "com.elifmim.app:"
    || callback.hostname !== "auth"
    || callback.pathname !== "/callback") return;
  if (lastCallbackUrl === url) return;
  lastCallbackUrl = url;
  const params = callbackParams(url);
  const saglayici = girisSaglayicisi();
  try {
    if (params.error) throw new Error(params.error);
    if (params.code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(params.code);
      if (error) throw error;
      if (saglayici === "apple") void appleJetonunuSakla(data.session?.provider_refresh_token);
    } else if (params.accessToken && params.refreshToken) {
      const { error } = await supabase.auth.setSession({
        access_token: params.accessToken,
        refresh_token: params.refreshToken,
      });
      if (error) throw error;
      if (saglayici === "apple") void appleJetonunuSakla(params.providerRefreshToken);
    } else {
      throw new Error(`${SAGLAYICI_ADI[saglayici]} giriş dönüşünde oturum bilgisi bulunamadı.`);
    }
    window.dispatchEvent(new CustomEvent(NATIVE_AUTH_EVENT, { detail: { ok: true, saglayici } }));
  } catch (error) {
    const message = error instanceof Error ? error.message : `${SAGLAYICI_ADI[saglayici]} girişi tamamlanamadı.`;
    window.dispatchEvent(new CustomEvent(NATIVE_AUTH_EVENT, { detail: { ok: false, message, saglayici } }));
  } finally {
    try { await Browser.close(); } catch { /* Android Custom Tab zaten kapanmış olabilir. */ }
  }
}

export async function startNativeOAuth(saglayici: GirisSaglayici): Promise<void> {
  sonSaglayici = saglayici;
  if (saglayici === "apple") appleGirisiBasladi(); else appleGirisiBirakildi();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: saglayici,
    options: {
      redirectTo: NATIVE_AUTH_REDIRECT,
      skipBrowserRedirect: true,
    },
  });
  if (error) throw error;
  if (!data.url) throw new Error(`${SAGLAYICI_ADI[saglayici]} giriş adresi oluşturulamadı.`);
  await Browser.open({ url: data.url, presentationStyle: "popover" });
}

export async function installNativeAuthListener(): Promise<() => void> {
  if (!isNativeAuth()) return () => {};
  let handle: PluginListenerHandle | null = null;
  handle = await App.addListener("appUrlOpen", ({ url }) => { void finishNativeAuth(url); });
  const launchUrl = await App.getLaunchUrl();
  if (launchUrl?.url) void finishNativeAuth(launchUrl.url);
  return () => { void handle?.remove(); };
}
