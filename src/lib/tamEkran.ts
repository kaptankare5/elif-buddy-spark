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
  yon(secenek: { yatay: boolean }): Promise<void>;
}
const yerel = registerPlugin<TamEkranEklentisi>("TamEkran");

export const yerelMi = () => Capacitor.isNativePlatform();

/**
 * iOS uygulaması (Capacitor, ileride App Store). WebView zaten tam ekran: tarayıcı çubuğu yok.
 * `TamEkran` eklentisi YALNIZ Android'de kayıtlı; iOS'ta çağrı boşa düşer → düğme gösterilmez.
 */
export const yerelIosMu = () => yerelMi() && Capacitor.getPlatform() === "ios";

/** iPhone / iPod (iPad DEĞİL: iPadOS Safari öğe tam ekranını destekliyor). */
export function iphoneMu(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPod/.test(navigator.userAgent);
}

/**
 * Site ana ekrana eklenip oradan açıldı mı (iOS "Ana Ekrana Ekle", Android "Uygulamayı yükle")?
 * O zaman adres çubuğu zaten yok; tam ekran düğmesine gerek kalmaz.
 */
export function anaEkrandanMi(): boolean {
  if (typeof window === "undefined") return false;
  if ((navigator as Navigator & { standalone?: boolean }).standalone === true) return true;
  try {
    return ["standalone", "fullscreen"].some((m) => window.matchMedia?.(`(display-mode: ${m})`)?.matches === true);
  } catch {
    return false;
  }
}

/** Uygulamada (Capacitor/Android) çubuklar gizli mi — tarayıcıdaki gibi olay yok, durumu burada tutuyoruz. */
let _yerelAcik = false;
/** Durum değişince (her iki yolda) yayılan olay; düğmeler simgesini buna göre çevirir. */
export const TAM_EKRAN_OLAYI = "tamekran-degisti";
const haberVer = () => { try { window.dispatchEvent(new Event(TAM_EKRAN_OLAYI)); } catch { /* SSR */ } };

/** Şu an tam ekranda mıyız (uygulamada: çubuklar gizli mi; tarayıcıda: Fullscreen API açık mı). */
export function tamEkranda(): boolean {
  return yerelMi() ? _yerelAcik : tarayiciTamEkranda();
}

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
    try { await yerel.ac(); _yerelAcik = true; haberVer(); return true; } catch { return false; }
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
    if (_yerelAcik) { _yerelAcik = false; haberVer(); }
    return;
  }
  if (!tarayiciTamEkranda()) return;
  const d = document as TamEkranBelgesi;
  try {
    if (d.exitFullscreen) await d.exitFullscreen();
    else await d.webkitExitFullscreen?.();
  } catch { /* zaten çıkılmış */ }
}

/** Bu cihazda düğmenin bir işe yarayıp yaramadığı. */
export function tamEkranGosterilir(): boolean {
  if (yerelIosMu()) return false;           // iOS uygulaması: zaten tam ekran, Android eklentisi yok
  if (yerelMi()) return true;               // Android uygulaması: çubukları gizler
  if (anaEkrandanMi()) return false;        // ana ekrandan açılmış: adres çubuğu zaten yok
  if (iphoneMu()) return true;              // iPhone Safari: "Ana Ekrana Ekle" ipucunu açar
  return tarayiciDestekler(typeof document === "undefined" ? null : document.documentElement);
}

/** Uygulamada ekranı yataya sabitler ya da serbest bırakır. Eklentide yöntem yoksa (eski uygulama, iOS) sessiz geçer. */
async function yerelYon(yatay: boolean): Promise<void> {
  if (!yerelMi() || yerelIosMu()) return;
  try { await yerel.yon({ yatay }); } catch { /* yöntem yok: ekran döndürmesi telefonun ayarında kalır */ }
}

let _yatayIsteyen = 0;
const sayfaGidiyor = () => { void yerelYon(false); };

/**
 * Uygulamada (Android) ekranı YATAYA sabitler (telefonda döndürme kilitliyken de); dönen işlev bırakır. Tarayıcıda boştur.
 * ⚠️ SAYAÇLI: sayfa hızla sökülüp takılınca hangi sırayla gelirse gelsin son isteyen bırakana dek yatay kalır, sonra
 * serbest olur. Belge React temizliği koşmadan giderse (yeniden yükleme, hata ekranından çıkış) `pagehide` serbest bırakır.
 */
export function yatayTut(): () => void {
  if (_yatayIsteyen++ === 0) {
    void yerelYon(true);
    window.addEventListener("pagehide", sayfaGidiyor);
  }
  let birakildi = false;
  return () => {
    if (birakildi) return;
    birakildi = true;
    if (--_yatayIsteyen > 0) return;
    window.removeEventListener("pagehide", sayfaGidiyor);
    void yerelYon(false);
  };
}

type YonKilidi = ScreenOrientation & { lock?: (yon: string) => Promise<void> };
/** Tarayıcıda yön kilidi: yalnız tam ekrandayken ve destekleyen yerde (Android Chrome) tutar; olmazsa sessiz. */
export async function tarayiciYatay(yatay: boolean): Promise<void> {
  if (yerelMi() || typeof screen === "undefined") return;
  const yon = screen.orientation as YonKilidi | undefined;
  try {
    if (yatay) await yon?.lock?.("landscape");
    else yon?.unlock?.();
  } catch { /* desteklenmiyor ya da izin yok */ }
}
