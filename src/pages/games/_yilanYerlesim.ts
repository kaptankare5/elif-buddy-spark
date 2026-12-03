/**
 * Yılan şıklarının yerleşimi (saf işlev; oyun ve test aynı işlevi çağırır).
 *
 * ⚠️ YEDEK YOL KISITI BIRAKMAZ, KADEMELİ GEVŞETİR: eski yedek, hiçbir kare uymazsa
 * {0,0}'a düşüp bütün kısıtları atıyordu. Uzun yılanda yazılı iki şerit üst üste
 * binebiliyor, `findIndex` o kareyi hep birinci şık sayıyor ve doğru cevap yanlış
 * yazılıyordu. Gevşeme sırası: başa uzaklık ve başın önü → ayrı satır → şıklar
 * arası boşluk. İki kural HİÇ gevşemez: şıklar birbirine binmez, yılanın hiçbir
 * karesine binmez. Hiçbir kademede yer yoksa `null` döner: çağıran soruyu erteler.
 */

export type Cell = { x: number; y: number };
/** Kartın kapladığı kareler: sol üst köşe + en/boy (kare cinsinden). */
export interface Kutu { x: number; y: number; w: number; h: number }

export const kutuIcinde = (k: Kutu, c: Cell) =>
  c.x >= k.x && c.x < k.x + k.w && c.y >= k.y && c.y < k.y + k.h;

/** Bir kareden kutunun en yakın karesine Manhattan uzaklığı. */
export const kutuUzaklik = (k: Kutu, c: Cell) =>
  Math.max(0, k.x - c.x, c.x - (k.x + k.w - 1)) + Math.max(0, k.y - c.y, c.y - (k.y + k.h - 1));

/** İki kutu arasında en az `bosluk` kare var mı (0: yalnız binmesinler). */
const ayrik = (a: Kutu, b: Kutu, bosluk: number) =>
  a.x + a.w + bosluk <= b.x || b.x + b.w + bosluk <= a.x ||
  a.y + a.h + bosluk <= b.y || b.y + b.h + bosluk <= a.y;

/** Satır ARALIKLARI örtüşmüyor mu (2 satırlık şeritte a.y±1 de aynı satırdır). */
const ayriSatirda = (a: Kutu, b: Kutu) => a.y + a.h <= b.y || b.y + b.h <= a.y;

export interface SikYerlesimGirdisi {
  /** Izgara boyu. */
  cols: number; rows: number;
  /** Şık başına kutunun eni (resim KART, yazılı şerit AD_GENISLIK). */
  enler: number[];
  /** Kutuların yüksekliği (hepsi aynı). */
  h: number;
  /** Yılanın bütün kareleri (baş dahil). */
  dolu: Cell[];
  /** Yılanın başı ve gittiği yön (başın önü için). */
  bas?: Cell; yon?: Cell;
  /** Yazılı soru mu (ayrı satır kuralı yalnız yazılıda). */
  yazili: boolean;
  /** Rastgelelik kaynağı (testte sabitlenir). */
  rastgele?: () => number;
}

interface Kademe { minUzak: number; onuKare: number; ayriSatir: boolean; bosluk: number }

/** Sırayla gevşeyen kademeler; ilk tutan kullanılır. */
export const SIK_KADEMELERI: readonly Kademe[] = [
  { minUzak: 4, onuKare: 5, ayriSatir: true, bosluk: 1 },
  { minUzak: 2, onuKare: 2, ayriSatir: true, bosluk: 1 },
  { minUzak: 1, onuKare: 0, ayriSatir: true, bosluk: 1 },
  { minUzak: 1, onuKare: 0, ayriSatir: false, bosluk: 1 },
  { minUzak: 1, onuKare: 0, ayriSatir: false, bosluk: 0 },
];

function karistir<T>(dizi: T[], rastgele: () => number): T[] {
  const a = dizi.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Şıkların sol üst köşelerini (sırası `enler` ile aynı) döndürür; yer yoksa `null`.
 * Kademe içinde seçim taramayladır (bütün adaylar karıştırılıp sırayla denenir,
 * geri izlemeli): birinci şıkkın yeri ikinciye yer bırakmıyorsa başka yer denenir.
 */
export function sikYerlestir(g: SikYerlesimGirdisi): Cell[] | null {
  const rastgele = g.rastgele ?? Math.random;
  const adaylar: Cell[] = [];
  for (let y = 0; y < g.rows; y++) for (let x = 0; x < g.cols; x++) adaylar.push({ x, y });

  for (const k of SIK_KADEMELERI) {
    const onu: Cell[] = [];
    if (g.bas && g.yon) {
      for (let i = 1; i <= k.onuKare; i++) onu.push({ x: g.bas.x + g.yon.x * i, y: g.bas.y + g.yon.y * i });
    }
    const uygun = (kutu: Kutu, konan: Kutu[]) => {
      if (kutu.x < 0 || kutu.y < 0 || kutu.x + kutu.w > g.cols || kutu.y + kutu.h > g.rows) return false;
      if (g.dolu.some((d) => kutuIcinde(kutu, d))) return false;
      if (onu.some((d) => kutuIcinde(kutu, d))) return false;
      if (g.bas && kutuUzaklik(kutu, g.bas) < k.minUzak) return false;
      return konan.every((o) => ayrik(o, kutu, k.bosluk) && (!(k.ayriSatir && g.yazili) || ayriSatirda(o, kutu)));
    };
    const yerlestir = (i: number, konan: Kutu[]): Kutu[] | null => {
      if (i === g.enler.length) return konan;
      for (const c of karistir(adaylar, rastgele)) {
        const kutu: Kutu = { x: c.x, y: c.y, w: g.enler[i], h: g.h };
        if (!uygun(kutu, konan)) continue;
        const sonuc = yerlestir(i + 1, [...konan, kutu]);
        if (sonuc) return sonuc;
      }
      return null;
    };
    const sonuc = yerlestir(0, []);
    if (sonuc) return sonuc.map((s) => ({ x: s.x, y: s.y }));
  }
  return null;
}
