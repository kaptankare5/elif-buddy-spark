// 🧱 Elifbâ Partisi yol kenarı: kutudan kalıplar (ağaç, ot, çiçek, kaya, ev). Saf işlevler.
//
// Yerel eksenler: a = yoldan dışarı, b = parkur boyunca ileri, y = kutunun TABANI.
// Kamera hep ileri bakar: görünen yüzler üst, −b (kameraya bakan) ve −a (yola bakan) yüzlerdir; kapı, pencere,
// meyve o yüzlere konur. Ölçü "blok"tur; dizilim her ağacı kendi ölçeğiyle büyütür (ağaç karakterden belirgin iri).
// Ağaç biçimleri kullanıcının Survival Academy fotoğraflarındaki ağaçlardan ESİNDİR: koyu kahve gövde, taç birkaç
// iri bloktan. Var olan bir oyunun modeli ya da dokusu alınmaz.
import type { AgacAd, CevrePalet, UzakAgacAd } from "./_partiCevrePalet";

export interface CevreParca {
  x: number; y: number; z: number; w: number; h: number; d: number; renk: number;
  /** Benekli yaprak dokusuyla çizilir. */
  yaprak?: boolean;
  /** Kendi ışığıyla parlar (ışıktan etkilenmez). */
  isik?: boolean;
}
/** tur: 0 düz, 1 yaprak dokulu, 2 ışıklı. */
export type Koy = (a: number, y: number, b: number, wa: number, h: number, wb: number, renk: number, tur?: 0 | 1 | 2) => void;
export type Rnd = (i: number) => number;
export type Kalip = (k: Koy, p: CevrePalet, r: Rnd, tac: readonly number[]) => void;

const sec = <T,>(l: readonly T[], v: number): T => l[Math.min(l.length - 1, Math.floor(v * l.length))];
const BEYAZ = 0xffffff;

export const AGAC: Record<AgacAd, Kalip> = {
  /** Basamaklı meşe: geniş alt kat, üstte daralan iki kat, yanlarda iki çıkıntı. */
  basamakli: (k, p, r, tac) => {
    const c = sec(tac, r(1)), c2 = sec(tac, r(2));
    k(0, 0, 0, 1.1, 4, 1.1, p.govde);
    k(0, 3.2, 0, 7, 2.2, 6, c, 1);
    k(0.3, 5.4, 0.2, 5.4, 2, 5, c, 1);
    k(-0.3, 7.4, 0, 3.4, 1.6, 3.4, c2, 1);
    k(-2.4, 4.6, -1.8, 2.6, 2, 2.6, c2, 1);
    k(2.7, 2.6, 1, 2.4, 1.6, 3, c2, 1);
  },
  /** Üç katlı: gövde üstünde küçülen üç tabla, tepesi açık renk. */
  ucKatli: (k, p, r, tac) => {
    const c = sec(tac, r(1)), c2 = sec(tac, r(2));
    // ⚠️ Gövde EN ÜST tablaya kadar çıkar: ilk katta bitiyordu, üstteki tablalar aradaki boşlukla havada asılı
    // duruyordu (kullanıcı, 20 Aralık 2026: "Ağacın yaprakları uçuyor sanki"; bekçi `partiCevreKalip.test.ts`).
    k(0, 0, 0, 1, 9, 1, p.govde);
    k(0, 4, 0, 6.2, 1.7, 6.2, c, 1);
    k(0.4, 6.1, 0.3, 4.6, 1.7, 4.6, c, 1);
    k(-0.2, 8.2, 0, 2.9, 1.6, 2.9, c2, 1);
    k(0, 9.8, 0, 1.5, 1, 1.5, c2, 1);
  },
  /** Elmalı: yuvarlak kubbe taç, kameraya ve yola bakan yüzlerde kırmızı meyve. */
  elmali: (k, p, r, tac) => {
    const c = sec(tac, r(1)), c2 = sec(tac, r(2));
    k(0, 0, 0, 1.1, 4.4, 1.1, p.govde);
    k(0, 3.4, 0, 4.6, 0.9, 4.6, c2, 1);
    k(0, 4.3, 0, 6.2, 3, 6.2, c, 1);
    k(0, 7.3, 0, 4.4, 1.5, 4.4, c, 1);
    k(-1.6, 5.2, -3.1, 0.8, 0.8, 0.5, p.meyve);
    k(1.4, 6.2, -3.1, 0.8, 0.8, 0.5, p.meyve);
    k(-3.1, 5.8, 0.8, 0.5, 0.8, 0.8, p.meyve);
  },
  /** Kiraz: alçak gövde, yana yayılan düzensiz geniş taç, sarkan öbekler. */
  kiraz: (k, p, r, tac) => {
    const c = sec(tac, r(1)), c2 = sec(tac, r(2));
    k(0, 0, 0, 1.1, 4, 1.1, p.govde);
    k(0, 3.5, 0, 8, 2.1, 5.6, c, 1);
    k(1, 5.6, 0.5, 6, 1.8, 6, c2, 1);
    k(-1.6, 5.4, -1, 4, 1.7, 3.6, c, 1);
    k(0.5, 7.3, 0, 3, 1.2, 3, c2, 1);
    k(-3, 2.3, -1.2, 2, 1.2, 2, c2, 1);
    k(3, 2.5, 1.5, 2, 1, 2.4, c, 1);
  },
  /** Güz: taç iki renge bölünür (turuncu ve sarı), tepede üçüncü ton. */
  guz: (k, p, r, tac) => {
    const i = Math.floor(r(1) * tac.length);
    const c = tac[i % tac.length], c2 = tac[(i + 1) % tac.length], c3 = tac[(i + 2) % tac.length];
    k(0, 0, 0, 1.1, 4.5, 1.1, p.govde);
    k(-1.5, 4, 0, 5, 3, 5, c, 1);
    k(2, 4.5, 0.5, 4.6, 3, 4.6, c2, 1);
    k(0.2, 7.2, 0.2, 4, 1.7, 3.6, c, 1);
    k(-3.2, 5, -1.6, 2.2, 2.4, 2.2, c3, 1);                         // tepesi ana tacınkinden yüksek: aynı düzlemde iki renk titrerdi
  },
  /** Katlı çam: uzun gövde, aralıklı küçülen tablalar. */
  katliCam: (k, p, r, tac) => {
    const c = sec(tac, r(1)), c2 = sec(tac, r(2));
    k(0, 0, 0, 1, 9.6, 1, p.govde);
    const kat: Array<[number, number]> = [[2.5, 7], [5, 5.2], [7.2, 3.8], [9, 2.2]];
    for (const [y, w] of kat) {
      k(0, y, 0, w, 1.2, w, c, 1);
      if (p.kar) k(0, y + 1.2, 0, w - 0.8, 0.5, w - 0.8, BEYAZ);
    }
    k(0, 10.2, 0, 1.1, 1.5, 1.1, c2, 1);
  },
  /** Karlı çam: piramit; her yeşil katın üstünde beyaz kar tablası. */
  karliCam: (k, p, r, tac) => {
    const c = sec(tac, r(1));
    k(0, 0, 0, 1.1, 2, 1.1, p.govde);
    const en = [8, 6.4, 4.8, 3.2, 1.8];
    en.forEach((w, i) => {
      const y = 1.6 + i * 1.6;
      k(0, y, 0, w, 1, w, c, 1);
      k(0, y + 1, 0, w - 0.7, 0.6, w - 0.7, BEYAZ);
    });
  },
  /** Huş: açık gövde (koyu benekli), dar ve uzun taç. */
  hus: (k, p, r, tac) => {
    const c = sec(tac, r(1)), c2 = sec(tac, r(2));
    k(0, 0, 0, 1, 5, 1, 0xe9e5d8);
    k(-0.2, 1.2, -0.5, 0.5, 0.4, 0.12, 0x3a3530);
    k(0.2, 3, -0.5, 0.5, 0.4, 0.12, 0x3a3530);
    k(0, 4.2, 0, 3.2, 2.6, 3.2, c, 1);
    k(0.3, 6.8, 0, 2.6, 2.2, 2.6, c2, 1);
    k(-0.2, 9, 0, 1.8, 1.6, 1.8, c, 1);
  },
  /** Servi: yukarı daralan ince sütun. */
  servi: (k, p, r, tac) => {
    const c = sec(tac, r(1)), c2 = sec(tac, r(2));
    k(0, 0, 0, 0.9, 1.6, 0.9, p.govde);
    k(0, 1.5, 0, 2.5, 4, 2.5, c, 1);
    k(0, 5.5, 0, 1.9, 3, 1.9, c, 1);
    k(0, 8.5, 0, 1.2, 2, 1.2, c2, 1);
  },
  /** Şemsiye (savan): eğri gövde, tepede geniş ve yassı taç. */
  semsiye: (k, p, r, tac) => {
    const c = sec(tac, r(1)), c2 = sec(tac, r(2));
    k(0, 0, 0, 1.1, 3, 1.1, p.govde);
    k(0.7, 2.6, 0, 1.1, 3, 1.1, p.govde);
    k(-0.6, 5, 0, 3, 0.8, 0.9, p.govde);
    k(0.2, 5.8, 0, 10, 1.3, 8, c, 1);
    k(0.6, 7.1, 0, 6.4, 1, 5.4, c2, 1);
  },
  /** Işıklı (Işık Ormanı): kalın koyu gövde, mavi taç, taçta ve altında parlayan bloklar. */
  isikli: (k, p, r, tac) => {
    const c = sec(tac, r(1)), c2 = sec(tac, r(2));
    k(0, 0, 0, 1.5, 5.6, 1.5, p.govde);
    k(0, 4.8, 0, 7, 2.3, 6, c, 1);
    k(0.5, 7.1, 0, 5, 1.9, 4.6, c2, 1);
    k(-2.6, 3.6, -1.6, 2.2, 1.4, 2.2, c2, 1);
    k(-1.8, 5.6, -3.05, 0.6, 0.6, 0.3, p.isik, 2);
    k(1.6, 6.1, -3.05, 0.6, 0.6, 0.3, p.isik, 2);
    k(-3.55, 5.7, 1, 0.3, 0.6, 0.6, p.isik, 2);
    k(0.8, 8, -2.35, 0.6, 0.6, 0.3, p.isik, 2);
    k(2.4, 4.1, -1.5, 0.6, 0.7, 0.6, p.isik, 2);
  },
};

/** Uzak siluet ağaçları: birkaç kutu; rengi dizilim ufka doğru soldurur. */
export const UZAK_AGAC: Record<UzakAgacAd, Kalip> = {
  yuvarlak: (k, p, r, tac) => {
    const c = sec(tac, r(1));
    k(0, 0, 0, 1, 3, 1, p.govde);
    k(0, 2.5, 0, 5.2, 3, 5.2, c, 1);
    k(0, 5.5, 0, 3.2, 1.6, 3.2, c, 1);
  },
  cam: (k, p, r, tac) => {
    const c = sec(tac, r(1));
    k(0, 0, 0, 1, 6, 1, p.govde);                                   // en üst kata kadar (katlar arası boşlukta havada kalmasın)
    k(0, 1.5, 0, 5, 1.6, 5, c, 1);
    k(0, 3.6, 0, 3.4, 1.6, 3.4, p.kar ? BEYAZ : c, 1);
    k(0, 5.7, 0, 1.8, 1.8, 1.8, c, 1);
  },
  duz: (k, p, r, tac) => {
    const c = sec(tac, r(1));
    k(0, 0, 0, 1, 4.4, 1, p.govde);
    k(0, 4.2, 0, 7.5, 1.3, 6.5, c, 1);
  },
};

/** Ot öbeği: iki üç ince sap. */
export const otObegi: Kalip = (k, p, r) => {
  const n = 2 + (r(1) > 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    k((r(2 + i) - 0.5) * 1, 0, (r(5 + i) - 0.5) * 1, 0.26, 0.5 + r(8 + i) * 0.5, 0.26, sec(p.ot, r(11 + i)));
  }
};
/** Küçük çiçek öbeği: iki üç sap, hepsi aynı renkte baş. */
export const cicekObegi: Kalip = (k, p, r) => {
  const c = sec(p.cicek, r(1));
  const n = 2 + (r(2) > 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const a = (r(3 + i) - 0.5) * 1.3, b = (r(6 + i) - 0.5) * 1.3;
    k(a, 0, b, 0.14, 0.5, 0.14, p.sap);
    k(a, 0.5, b, 0.44, 0.36, 0.44, c, p.cicekIsik ? 2 : 0);
  }
};
/** Gri kaya: bir iri, iki küçük blok. */
export const kaya: Kalip = (k, p) => {
  k(0, 0, 0, 1.8, 1, 1.5, p.kaya);
  k(0.5, 1, 0.1, 0.9, 0.45, 0.8, p.kaya);
  k(-1.2, 0, 0.5, 0.8, 0.5, 0.8, p.kaya);
};
/** Buz sütunları (Buz Ovası): üç boyda soluk mavi sütun. */
export const buzSutunu: Kalip = (k, p, r) => {
  const h = 4.5 + r(1) * 3;
  k(0, 0, 0, 1.3, h, 1.3, 0xbfe4ff);
  k(0, h * 0.55, 0, 1.4, 0.5, 1.4, 0xe8f6ff);
  k(1.6, 0, 0.6, 1, h * 0.55, 1, 0xa6d6fb);
  k(-1.3, 0, -0.7, 0.8, h * 0.3, 0.8, 0xd2edff);
};
/** Sade ev: gövde, basamaklı çatı, kameraya bakan yüzde kapı ve pencere. Tabanı 1 blok yere gömülür. */
export const ev: Kalip = (k, p) => {
  k(0, -1, 0, 5, 4.4, 4.6, p.ev);
  k(0, 3.4, 0, 5.8, 0.9, 5.4, p.cati);
  k(0, 4.3, 0, 4, 0.9, 3.6, p.cati);
  k(0, 5.2, 0, 2.2, 0.7, 1.8, p.cati);
  if (p.kar) k(0, 5.9, 0, 2.2, 0.35, 1.8, BEYAZ);
  k(-0.9, 0, -2.35, 1.1, 2, 0.14, p.kapi);
  k(1.1, 1.4, -2.35, 1.1, 1.1, 0.14, p.pencere, p.pencereIsik ? 2 : 0);
  k(-2.55, 1.4, 0.4, 0.14, 1.1, 1.1, p.pencere, p.pencereIsik ? 2 : 0);
};
