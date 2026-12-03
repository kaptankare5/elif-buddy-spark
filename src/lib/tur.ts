/**
 * DERS TURU — testi kısa, bitişi olan turlara böler.
 *
 * Eskiden konu testi SONSUZDU: çocuk istediği kadar soru cevaplıyordu ama
 * hiçbir an "bitirdim" demiyordu. Duolingo'nun ana döngüsü tam tersi: kısa
 * ders + "Ders tamam" ekranı. Bitiş anı hem ödülün yeri hem de çıkmak için
 * doğal bir durak (5-8 yaşta dikkat süresi kısa; bitmeyen bir test ya yorar
 * ya da yarıda bırakılır ve çocuk hiç "başardım" demeden ayrılır).
 *
 * ⚠️ TUR YALNIZ GÖRÜNÜMDÜR: SRS'e yazılan hiçbir şeyi değiştirmez. Cevaplar
 * yine soru soru kaydedilir; tur bitişinde ek kayıt/puan YOK.
 * ⚠️ SAYAÇ YALNIZ İLERİ GİDER (CLAUDE.md "sayaçlar hatayla sıfırlanmaz"):
 * kombo yok, "üst üste" yok; yanlış cevap yalnız doğru sayısını artırmaz.
 */
export const TUR_SORU = 10;

export interface TurDurum {
  /** Bu turda cevaplanan soru sayısı (doğru + yanlış). */
  soru: number;
  /** Bu turda doğru cevap sayısı. */
  dogru: number;
  /** Turun başladığı an (ms). */
  basla: number;
}

export function yeniTur(simdi = Date.now()): TurDurum {
  return { soru: 0, dogru: 0, basla: simdi };
}

export function turIsle(t: TurDurum, dogru: boolean): TurDurum {
  return { ...t, soru: t.soru + 1, dogru: t.dogru + (dogru ? 1 : 0) };
}

export function turBitti(t: TurDurum): boolean {
  return t.soru >= TUR_SORU;
}

/** "1:42" — dakika:saniye. Bir saatten uzun tur olmaz, saat basamağı yok. */
export function sureYazisi(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
