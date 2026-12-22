// Veli kapısının sorusu ve deneme sınırı (ekranı `components/ParentGate.tsx`).

export interface VeliSorusu { a: number; b: number; metin: string; cevap: number }

const EN_AZ = 13;
const EN_COK = 21;

/**
 * Rakamla verilen kolay toplama: 10-14 + 3-7, sonuç 13-21.
 * ⚠️ Önce SONUÇ seçilir, her sonuç eşit olasılıkla gelir. İki sayı ayrı ayrı seçilince ortadaki sonuçlar yığılıyordu:
 * hep "17" yazan beşte bir tutturuyordu. `oncekiCevap` verilirse o sonuç gelmez (yanlıştan sonra soru gerçekten değişir).
 */
export function veliSorusu(oncekiCevap?: number, rastgele: () => number = Math.random): VeliSorusu {
  const sonuclar: number[] = [];
  for (let s = EN_AZ; s <= EN_COK; s++) if (s !== oncekiCevap) sonuclar.push(s);
  const cevap = sonuclar[Math.floor(rastgele() * sonuclar.length)];
  const enAzB = Math.max(3, cevap - 14);
  const enCokB = Math.min(7, cevap - 10);
  const b = enAzB + Math.floor(rastgele() * (enCokB - enAzB + 1));
  const a = cevap - b;
  return { a, b, metin: `${a} + ${b}`, cevap };
}

/** Bu kadar yanlıştan sonra kapı kısa süre bekletir (sayı deneyerek geçilmesin). */
export const YANLIS_SINIRI = 3;
export const BEKLEME_SN = 10;

// ⚠️ Sayaç bileşenin DIŞINDA: kapıyı kapatıp açmak ya da başka bir düğmenin kapısına geçmek beklemeyi sıfırlamasın.
// `performance.now()`: cihazın saati değişince bekleme uzamaz, kısalmaz.
let yanlis = 0;
let beklemeSonu = 0;

/** Beklemenin bitmesine kalan saniye (bekleme yoksa 0). */
export function kapiBeklemesi(): number {
  return Math.max(0, Math.ceil((beklemeSonu - performance.now()) / 1000));
}

/** Yanlış cevabı sayar; sınır dolduysa beklemeyi başlatır. Döner: kalan saniye. */
export function kapiYanlis(): number {
  yanlis++;
  if (yanlis >= YANLIS_SINIRI) {
    yanlis = 0;
    beklemeSonu = performance.now() + BEKLEME_SN * 1000;
  }
  return kapiBeklemesi();
}

/** Kapı geçildi: yanlış sayısı baştan başlar. */
export function kapiGecildi(): void {
  yanlis = 0;
}

/** Yalnız testler için: sayaç testler arasında kalmasın. */
export function __kapiSifirla(): void {
  yanlis = 0;
  beklemeSonu = 0;
}
