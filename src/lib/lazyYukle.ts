import { lazy, type ComponentType } from "react";

/**
 * ⚠️ ESKİ PAKET ADI TARAYICI ÖNBELLEĞİNDE KALIYOR: yeni sürüm yayınlanınca
 * hash'li dosya adları değişir; açık duran sekmenin elindeki index eski adı
 * ister ve "Failed to fetch dynamically imported module" hatasıyla EKRAN
 * BEYAZ kalır. Çözüm: bir kez sessizce yeniden yükle.
 *
 * ⚠️ İŞARET ZAMANLA ESKİR, AÇILIŞTA SİLİNMEZ: eskiden işaret uygulama açılır
 * açılmaz siliniyordu; paket ise ondan SONRA istenip hata veriyordu. Paket
 * kalıcı olarak inemiyorsa (bağlantı koptu, dosya yok) sayfa durmadan kendini
 * yeniliyor, hata ekranı ("Yeniden dene") hiç çıkmıyordu. Şimdi son yenilemenin
 * zamanı tutulur: bir dakika içinde ikinci kez yenilenmez, hata `HataSiniri`'na
 * düşer.
 */
const ANAHTAR = "elifba-chunk-reload";
const ARALIK_MS = 60_000;

/** Bu sekmede yakın zamanda yenileme yapılmadıysa doğru. Depoya erişilemiyorsa yenilemez (döngü olmasın). */
export function yenilemeSirasi(simdi = Date.now()): boolean {
  try {
    const son = Number(sessionStorage.getItem(ANAHTAR));
    if (son > 0 && simdi - son < ARALIK_MS) return false;
    sessionStorage.setItem(ANAHTAR, String(simdi));
    return true;
  } catch {
    return false;
  }
}

export function lazyYukle<T extends ComponentType<unknown>>(
  yukle: () => Promise<{ default: T }>,
) {
  return lazy(() =>
    yukle().catch((err) => {
      if (yenilemeSirasi()) {
        window.location.reload();
        // Yeniden yükleme başlarken bileşen çözülmesin diye bekletiyoruz.
        return new Promise<{ default: T }>(() => {});
      }
      throw err;
    }),
  );
}
