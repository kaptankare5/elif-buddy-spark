/**
 * 📬 BEKLEYEN BİLDİRİMLER (25 Aralık 2026). Ara sahnede ve kartlı soru açıkken bildirim gösterilmez, sıraya girer: yatay
 * telefonda gün başı haberleri harf kartlarının üstüne biniyordu. Sıradan hiçbir haber atılmaz (aynısı iki kez yazılmaz);
 * engel kalkınca en çok `EKRANDA` tanesi birlikte çıkar, kalanlar onlar gidince gelir. Saf hesap; bekçi `ciftlikBildirim.test.tsx`.
 */
export interface BekleyenBildirim { ikon: string; metin: string }
/** Aynı anda ekranda duran en çok bildirim (`bildir`in kendi sınırıyla aynı). */
export const EKRANDA = 3;

export function sirayaKoy(sira: readonly BekleyenBildirim[], b: BekleyenBildirim): BekleyenBildirim[] {
  return sira.some((x) => x.metin === b.metin) ? [...sira] : [...sira, b];
}
/** Ekranda `gorunen` bildirim varken sıradan çıkacaklar ve kalanlar. */
export function siradanAl(sira: readonly BekleyenBildirim[], gorunen: number): { cikan: BekleyenBildirim[]; kalan: BekleyenBildirim[] } {
  const n = Math.max(0, EKRANDA - gorunen);
  return { cikan: sira.slice(0, n), kalan: sira.slice(n) };
}
