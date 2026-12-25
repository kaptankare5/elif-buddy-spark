/**
 * 📐 SORU BANDININ YERİ (tarla, kümes, maden sorusu; 22 Aralık 2026). Bandın iki yeri vardır: `asil` (dikeyde üstte, yatayda
 * altta) ve `karsi` (öteki taraf). Tek yer yetmiyordu: kamera güneyden baktığı için çocuk kartların kuzeyindeyken kartlar ekranın
 * ALTINA düşüyor, yataydaki alt bant onları örtüyordu; dar dikey telefonda aynısı üst bantla oluyordu. Oyun kartların ekrandaki
 * yerini ölçer, bant kartları örtünce karşı tarafa geçer. Saf hesap (React ve three yok); bekçi `ciftlikBantYeri.test.ts`.
 */
import type { EkranKutusu } from "./_ciftlikGorunurluk";

export type BantYeri = "asil" | "karsi";
export const BANT_YERI = {
  /** Bulunduğu yerin bedeli bunu geçmeden bant kıpırdamaz (kartın kenarına değmek yer değiştirtmez). */
  esik: 0.06,
  /** Öteki yer TEMİZ değilse en az bu kadar daha az örtmeli (iki yer de örtüyorsa bant gidip gelmesin). */
  fark: 0.15,
  /** Yer değiştirdikten sonra en az bu kadar durur (ms). */
  bekleMs: 1000,
  /** Çocuğu örtmenin bedeli, karta göre. */
  cocuk: 0.5,
  /** HUD kutusuyla ve ekran kenarıyla arada kalan boşluk (px). */
  pay: 6,
} as const;

const kesisim = (a: EkranKutusu, b: EkranKutusu) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/** Kutunun, bandın altında kalan GÖRÜNÜR payı (0-1; ekranın dışında kalan parça sayılmaz). */
export function ortulenPay(kutu: EkranKutusu, bant: EkranKutusu, en: number, boy: number): number {
  const alan = (kutu.x1 - kutu.x0) * (kutu.y1 - kutu.y0);
  if (!(alan > 0)) return 0;
  const gorunen = { x0: Math.max(0, kutu.x0), y0: Math.max(0, kutu.y0), x1: Math.min(en, kutu.x1), y1: Math.min(boy, kutu.y1) };
  return gorunen.x1 > gorunen.x0 && gorunen.y1 > gorunen.y0 ? kesisim(gorunen, bant) / alan : 0;
}
/** Bandın bu yerdeki bedeli: örttüğü kart payları + (daha hafif) örttüğü çocuk. */
export function bantBedeli(bant: EkranKutusu, kartlar: readonly EkranKutusu[], cocuk: EkranKutusu | null, en: number, boy: number): number {
  return kartlar.reduce((t, k) => t + ortulenPay(k, bant, en, boy), 0) + (cocuk ? BANT_YERI.cocuk * ortulenPay(cocuk, bant, en, boy) : 0);
}
/** Bandın yeri. `simdiki` null = soru yeni açıldı (bekleme ve fark aranmaz; eşitlikte asıl yer). */
export function bantYeriSec(simdiki: BantYeri | null, bedel: Readonly<Record<BantYeri, number>>, gecenMs: number): BantYeri {
  if (simdiki === null) return bedel.karsi < bedel.asil ? "karsi" : "asil";
  const oteki: BantYeri = simdiki === "asil" ? "karsi" : "asil";
  if (gecenMs < BANT_YERI.bekleMs || bedel[simdiki] <= BANT_YERI.esik) return simdiki;
  return bedel[oteki] < 0.01 || bedel[simdiki] - bedel[oteki] >= BANT_YERI.fark ? oteki : simdiki;
}
/** Bant sağdaki HUD sütununa değiyorsa ne kadar SOLA kayar (px, ≤ 0; ekranın sol kenarından taşmaz). */
export function bantKaymasi(bant: EkranKutusu, sagHud: EkranKutusu | null): number {
  if (!sagHud || bant.y0 >= sagHud.y1 || bant.y1 <= sagHud.y0) return 0;
  const tasan = bant.x1 - (sagHud.x0 - BANT_YERI.pay);
  return tasan > 0 ? -Math.max(0, Math.min(tasan, bant.x0 - BANT_YERI.pay)) : 0;
}
