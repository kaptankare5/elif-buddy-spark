import { Capacitor, registerPlugin } from "@capacitor/core";

/**
 * Tam ekran — iki ayrı yol, çünkü tek yol iki yerde de çalışmıyor:
 *  · Tarayıcı (telefon Chrome'u, bilgisayar): Fullscreen API. Adres çubuğunu ve
 *    sekmeleri gizler; KULLANICI DOKUNUŞU ister, kendiliğinden açılamaz.
 *  · Uygulama (Capacitor/Android): Fullscreen API ÇALIŞMAZ — Capacitor'un
 *    `BridgeWebChromeClient.onShowCustomView`'ı tam ekran isteğini ANINDA geri
 *    kapatıyor. Durum çubuğu ve gezinme çubuğu yerel `TamEkran` eklentisiyle
 *    (MainActivity.java içinde kayıtlı) gizlenir; kenardan kaydırınca geçici görünür.
 */
interface TamEkranEklentisi {
  ac(): Promise<void>;
  kapat(): Promise<void>;
}
const yerel = registerPlugin<TamEkranEklentisi>("TamEkran");

export const yerelMi = () => Capacitor.isNativePlatform();

type TamEkranOgesi = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
type TamEkranBelgesi = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

export function tarayiciTamEkranda(): boolean {
  const d = document as TamEkranBelgesi;
  return !!(d.fullscreenElement ?? d.webkitFullscreenElement);
}

/** Tarayıcı bu öğeyi tam ekran yapabilir mi? (iPhone Safari yapamaz.) */
export function tarayiciDestekler(el: HTMLElement | null): boolean {
  const e = el as TamEkranOgesi | null;
  return !!e && (typeof e.requestFullscreen === "function" || typeof e.webkitRequestFullscreen === "function");
}

/** Tam ekranı aç. Döner: açıldı mı. Hata fırlatmaz (desteklenmeyen yerde sessizce false). */
export async function tamEkranAc(el: HTMLElement | null): Promise<boolean> {
  if (yerelMi()) {
    try { await yerel.ac(); return true; } catch { return false; }
  }
  const e = el as TamEkranOgesi | null;
  if (!e) return false;
  try {
    if (e.requestFullscreen) await e.requestFullscreen({ navigationUI: "hide" });
    else if (e.webkitRequestFullscreen) await e.webkitRequestFullscreen();
    else return false;
    return true;
  } catch {
    return false;
  }
}

export async function tamEkranKapat(): Promise<void> {
  if (yerelMi()) {
    try { await yerel.kapat(); } catch { /* eklenti yoksa yapacak bir şey yok */ }
    return;
  }
  if (!tarayiciTamEkranda()) return;
  const d = document as TamEkranBelgesi;
  try {
    if (d.exitFullscreen) await d.exitFullscreen();
    else await d.webkitExitFullscreen?.();
  } catch { /* zaten çıkılmış */ }
}
