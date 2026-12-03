import { lazy, type ComponentType } from "react";

/**
 * ⚠️ ESKİ PAKET ADI TARAYICI ÖNBELLEĞİNDE KALIYOR: yeni sürüm yayınlanınca
 * hash'li dosya adları değişir; açık duran sekmenin elindeki index eski adı
 * ister ve "Failed to fetch dynamically imported module" hatasıyla EKRAN
 * BEYAZ kalır. Çözüm: bir kez sessizce yeniden yükle (sonsuz döngü olmasın
 * diye sessionStorage'a işaret bırakılır).
 */
const ANAHTAR = "elifba-chunk-reload";

export function lazyYukle<T extends ComponentType<unknown>>(
  yukle: () => Promise<{ default: T }>,
) {
  return lazy(() =>
    yukle().catch((err) => {
      const birKez = sessionStorage.getItem(ANAHTAR);
      if (!birKez) {
        sessionStorage.setItem(ANAHTAR, "1");
        window.location.reload();
        // Yeniden yükleme başlarken bileşen çözülmesin diye bekletiyoruz.
        return new Promise<{ default: T }>(() => {});
      }
      throw err;
    }),
  );
}

/** Uygulama sağlıklı açıldıysa işareti temizle. */
export function chunkIsaretiniTemizle() {
  sessionStorage.removeItem(ANAHTAR);
}
