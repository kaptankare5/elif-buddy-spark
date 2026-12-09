// 🐾 KÖSTEBEK SORUSU — madende yıldızlı taşın sorusu (kurallar; React/three yok).
//
// Kullanıcı (4 Aralık 2026): *"Ayak altı Elif Ba harfi olmaz… havada sorsun, bir köstebek gelsin, B falan diye
// sorsun. Eğer doğru cevaplarsan toprağa kazsın baya."* İlk sürümde kartlar ekranın üstünde bir panelde, tek bir
// 2B köstebeğin başında duruyordu. Kullanıcı (9 Aralık 2026): *"daha çok teste benzemiş… oyuna entegre edilememiş,
// test çözüyorsun sanki."*
//
// Şimdiki biçim — hayvan sorusuyla (`_ciftlikHayvanSoru.ts`) AYNI dil: yıldızlı taşa vurunca madenin zemininde
// şık sayısı kadar yuvadan köstebek başını çıkarır, harf kartı her köstebeğin BAŞININ ÜSTÜNDE havada durur (3B
// sahnede). Harf sesle sorulur; çocuk KOŞUP doğru köstebeğin yanına gider (`kostebekTemas`). Doğru köstebek
// sevinir, yıldızlı taşa dalar ve çevresini geniş kazar (`KOSTEBEK_KAZI`). Cevap köstebeğe VARMAKTIR: harfe ya da
// harfi taşıyan şeye vurulmaz, basılmaz (dinî hassasiyet kuralı 1-3).
//
// ⚠️ Cevap kuralı öteki sorularla aynı: şıklar ses bitmeden açılmaz. Ses biterken çocuk zaten bir köstebeğin
// yanındaysa o köstebek KİLİTLİ kalır (`kostebekKilidi`): çocuk oradan uzaklaşıp yeniden gelmedikçe sayılmaz —
// dinlemeden önce varılan köstebek cevap değildir.
import { MAGARA, hix, hxz, yurumeAdimlari, type Kat } from "./_ciftlikMagara";

export const KOSTEBEK = {
  /** Çocuk köstebeğin merkezine bu kadar yaklaşınca köstebeğe VARMIŞ sayılır (blok). */
  temas: 0.72,
  /** Kilitli köstebekten bu kadar uzaklaşınca kilit kalkar (temastan biraz geniş: sınırda titremesin). */
  kilitBirak: 1.05,
  /** Yuva, çocuktan en az / en çok bu kadar YÜRÜME adımı ötede (yanı başında değil, odanın öbür ucunda değil). */
  enAzAdim: 2,
  enCokAdim: 7,
} as const;

/**
 * Köstebek yuvaları: çocuğun YÜRÜYEREK vardığı boş zemin hücreleri (merdiven değil, kenar değil, yıldızlı taş
 * değil), `enAzAdim`..`enCokAdim` adım ötede, birbirinden en az 2 hücre ayrık (Chebyshev) — biri ötekinin
 * temas çemberine girmesin. Yakın (3 adım civarı) yerler önce. Yer yetmezse eşik gevşer; 2'den azsa soru
 * kurulmaz (oyun yıldızı tüketmez, sonraki vuruşta yeniden dener).
 */
export function kostebekYerleri(k: Kat, ox: number, oz: number, yildiz: number, n: number, rng: () => number = Math.random): number[] {
  const bx = Math.max(0, Math.min(MAGARA.gen - 1, Math.floor(ox))), bz = Math.max(0, Math.min(MAGARA.der - 1, Math.floor(oz)));
  const adim = yurumeAdimlari(k, hix(bx, bz));
  const uygun = (i: number) => {
    const p = hxz(i);
    return i !== yildiz && p.x > 0 && p.z > 0 && p.x < MAGARA.gen - 1 && p.z < MAGARA.der - 1 && k.hucreler[i]?.tur === "bos";
  };
  for (const [az, cok] of [[KOSTEBEK.enAzAdim, KOSTEBEK.enCokAdim], [1, 10]] as const) {
    const aday = [...adim]
      .filter(([i, a]) => a >= az && a <= cok && uygun(i))
      .map(([i, a]) => ({ i, p: Math.abs(a - 3) + rng() * 1.5 }))
      .sort((a, b) => a.p - b.p);
    const sec: number[] = [];
    for (const { i } of aday) {
      if (sec.length >= n) break;
      const p = hxz(i);
      if (sec.every((j) => { const q = hxz(j); return Math.max(Math.abs(p.x - q.x), Math.abs(p.z - q.z)) >= 2; })) sec.push(i);
    }
    if (sec.length >= Math.min(n, 2)) return sec;
  }
  return [];
}

/** Çocuk hangi köstebeğe vardı (en yakın, temas çemberinin içindeki); yoksa −1. */
export function kostebekTemas(yer: ReadonlyArray<{ x: number; z: number }>, ox: number, oz: number): number {
  let en = -1, enM: number = KOSTEBEK.temas;
  yer.forEach((p, n) => { const m = Math.hypot(p.x - ox, p.z - oz); if (m <= enM) { enM = m; en = n; } });
  return en;
}

/**
 * Kilit güncellemesi: şıklar açıldığı anda çocuğun yanında durduğu köstebekler kilitlenir; çocuk `kilitBirak`
 * kadar uzaklaşınca kilit kalkar. Dönen küme yeni kilittir.
 */
export function kostebekKilidi(kilit: ReadonlySet<number>, yer: ReadonlyArray<{ x: number; z: number }>, ox: number, oz: number): Set<number> {
  const yeni = new Set<number>();
  for (const n of kilit) { const p = yer[n]; if (p && Math.hypot(p.x - ox, p.z - oz) < KOSTEBEK.kilitBirak) yeni.add(n); }
  return yeni;
}
