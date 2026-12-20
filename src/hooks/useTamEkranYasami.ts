import { useEffect } from "react";
import { tamEkranAc, tamEkranKapat, yerelIosMu, yerelMi } from "@/lib/tamEkran";

/**
 * Sayfa açıkken (Android uygulamasında) çubukları kendiliğinden gizler, sayfadan çıkınca her iki yolda da tam
 * ekranı kapatır — oyun listesine tam ekranda dönülmesin. Tarayıcıda kendiliğinden AÇAMAZ: tarayıcı kuralı
 * kullanıcı dokunuşu ister, o yüzden düğme var. Oyunun KÖKÜNDE çağrılır (her turda yeniden kurulan HUD'da değil).
 */
export function useTamEkranYasami() {
  useEffect(() => {
    if (yerelMi() && !yerelIosMu()) void tamEkranAc(null);
    return () => { if (!yerelIosMu()) void tamEkranKapat(); };
  }, []);
}
