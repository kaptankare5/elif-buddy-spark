// Girişin (Google ya da Apple) sonucu ve veliye gösterilen hata: hep Türkçe, hep BİR KEZ.
// Olayı birden çok ekran dinler (Ayarlar'daki hesap kartı + her sayfada duran yedek kartı); bildirim sabit
// kimlikle açıldığı için ikincisi yeni bir bildirim çıkarmaz, aynısının üstüne yazar.
import { toast } from "sonner";

/** Apple yalnız ayar açıkken (`platformMagaza.ts` → `appleGirisAcik`). */
export type GirisSaglayici = "google" | "apple";
export const SAGLAYICI_ADI: Record<GirisSaglayici, string> = { google: "Google", apple: "Apple" };

/** `NATIVE_AUTH_EVENT` olayının içeriği. `vazgecildi`: veli tarayıcıyı kapattı; hata değildir, ileti çıkmaz. */
export interface GirisSonucu { ok: boolean; message?: string; vazgecildi?: boolean; saglayici?: GirisSaglayici }

export const girisTamamlanamadi = (s: GirisSaglayici = "google"): string =>
  `${SAGLAYICI_ADI[s]} girişi tamamlanamadı. Lütfen yeniden deneyin.`;
export const GIRIS_TAMAMLANAMADI = girisTamamlanamadi();
export const GIRIS_HATA_BILDIRIMI = "google-giris-hatasi";

/** Sunucunun ya da kütüphanenin (İngilizce) hatasını velinin anlayacağı Türkçe cümleye çevirir. */
export function girisHatasiTurkce(hata: unknown, saglayici: GirisSaglayici = "google"): string {
  const h = (hata && typeof hata === "object" ? hata : {}) as { name?: unknown; message?: unknown };
  const metin = `${String(h.name ?? "")} ${typeof hata === "string" ? hata : String(h.message ?? "")}`;
  if (/quota|storage.*full/i.test(metin)) return "Cihazın depolama alanı dolu olduğu için giriş açılamadı.";
  if (/failed to fetch|network|load failed|timed? ?out|retryable/i.test(metin)) {
    return "İnternete ulaşılamadı. Bağlantıyı denetleyip yeniden deneyin.";
  }
  if (/access_denied|access denied|denied/i.test(metin)) return `${SAGLAYICI_ADI[saglayici]} girişine izin verilmedi.`;
  return girisTamamlanamadi(saglayici);
}

/** Giriş sonucu hataysa veliye söyle (vazgeçme ve başarı sessizdir). */
export function girisHatasiniBildir(sonuc: GirisSonucu | null | undefined): void {
  if (!sonuc || sonuc.ok || sonuc.vazgecildi) return;
  toast.error(sonuc.message || girisTamamlanamadi(sonuc.saglayici), { id: GIRIS_HATA_BILDIRIMI });
}
