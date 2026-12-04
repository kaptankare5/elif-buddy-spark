// 🕹️ Kelime Çiftliği'nin joystick'i artık ORTAK katmanda (`src/lib/yuzenJoystick.ts`);
// bu dosya eski içe aktarmalar ve bekçi bozulmasın diye yalnız yeniden dışa aktarır.
export * from "@/lib/yuzenJoystick";

/**
 * ↔️ YATAY EKRAN İKİYE BÖLÜNÜR (kullanıcı, 24 Kasım 2026: *"yan yatılı oynarken ekranı ikiye böl, sol tarafta hareket
 * çubuğu olsun, sağ tarafta basınca madeni kazsın; dikey mod aynı kalsın"*). Yatay mı dikey mi: oyunun kapladığı alanın
 * eni boyundan büyükse yatay (telefon döndürülünce de, tarayıcı penceresi daraltılınca da doğru). Yalnız PARMAKTA:
 * farede/kalemde bölme yok (bilgisayarda tıklamak her yerde aynı iş). null = eski tek yüzey (dikey).
 */
export function ekranBolgesi(x: number, en: number, boy: number, tur: string): "joy" | "eylem" | null {
  if (tur !== "touch" || en <= boy) return null;
  return x < en / 2 ? "joy" : "eylem";
}
