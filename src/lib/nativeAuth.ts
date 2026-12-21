// Google girişi Android uygulamasında (Capacitor): sistem tarayıcısında açılır, dönüş `com.elifmim.app://auth/callback`.
// Endless Mum `src/lib/nativeAuth.ts` ile aynı kalıp. Web'de HİÇBİR ŞEY yapmaz (`isNativeAuth()` false).
// Supabase → Authentication → URL Configuration izin listesine bu dönüş adresi eklenmiş olmalı.
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { supabase } from "@/integrations/supabase/client";

export const NATIVE_AUTH_REDIRECT = "com.elifmim.app://auth/callback";
export const NATIVE_AUTH_EVENT = "elifba-native-auth-result";
let lastCallbackUrl: string | null = null;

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
  try {
    if (params.error) throw new Error(params.error);
    if (params.code) {
      const { error } = await supabase.auth.exchangeCodeForSession(params.code);
      if (error) throw error;
    } else if (params.accessToken && params.refreshToken) {
      const { error } = await supabase.auth.setSession({
        access_token: params.accessToken,
        refresh_token: params.refreshToken,
      });
      if (error) throw error;
    } else {
      throw new Error("Google giriş dönüşünde oturum bilgisi bulunamadı.");
    }
    window.dispatchEvent(new CustomEvent(NATIVE_AUTH_EVENT, { detail: { ok: true } }));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Google girişi tamamlanamadı.";
    window.dispatchEvent(new CustomEvent(NATIVE_AUTH_EVENT, { detail: { ok: false, message } }));
  } finally {
    try { await Browser.close(); } catch { /* Android Custom Tab zaten kapanmış olabilir. */ }
  }
}

export async function startNativeGoogleSignIn(): Promise<void> {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: NATIVE_AUTH_REDIRECT,
      skipBrowserRedirect: true,
    },
  });
  if (error) throw error;
  if (!data.url) throw new Error("Google giriş adresi oluşturulamadı.");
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
