// 🌳 Parti yol kenarı kalıpları: hiçbir parça havada durmaz. Kalıbın her kutusu, başka kutulara DEĞEREK (yüz yüze)
// yere bağlanır. Kullanıcı, 20 Aralık 2026: *"ağaçların üst kısımları … ağaca bağlı değil … Ağacın yaprakları uçuyor
// sanki"*: "üç katlı" ağacın gövdesi ilk katta bitiyordu, üstteki iki tabla aradaki boşlukla havada asılı duruyordu
// (uzak çamda da aynısı). Kural bütün kalıplar, bütün diyarlar ve farklı rastgele seçimler üstünden sınanır.
import { describe, it, expect } from "vitest";
import * as PARCA from "@/pages/games/_partiCevreParca";
import type { Kalip } from "@/pages/games/_partiCevreParca";
import { kutuSekli, titreyenler } from "@/test/_titreme";
import { CEVRE_PALET } from "@/pages/games/_partiCevrePalet";

type Kutu = { a0: number; a1: number; y0: number; y1: number; b0: number; b1: number; renk: number };
const EPS = 1e-6;

function kutular(kalip: Kalip, p: (typeof CEVRE_PALET)[keyof typeof CEVRE_PALET], tohum: number): Kutu[] {
  const l: Kutu[] = [];
  const r = (i: number) => {
    // Basit, tekrarlanabilir sözde rastgele: tohum 0 ve 1 uç değerleri de sınar.
    if (tohum === 0) return 0;
    if (tohum === 1) return 0.999;
    const x = Math.sin(i * 12.9898 + tohum * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  kalip((a, y, b, wa, h, wb, renk) => {
    l.push({ a0: a - wa / 2, a1: a + wa / 2, y0: y, y1: y + h, b0: b - wb / 2, b1: b + wb / 2, renk });
  }, p, r, [0x44aa44, 0x55bb55, 0x66cc66]);
  return l;
}

/** İki kutu yüz yüze değiyor ya da iç içe mi (yalnız kenar ya da köşe değmesi sayılmaz). */
function degiyor(s: Kutu, t: Kutu): boolean {
  const ort = [
    Math.min(s.a1, t.a1) - Math.max(s.a0, t.a0),
    Math.min(s.y1, t.y1) - Math.max(s.y0, t.y0),
    Math.min(s.b1, t.b1) - Math.max(s.b0, t.b0),
  ];
  if (ort.some((o) => o < -EPS)) return false;
  return ort.filter((o) => o > EPS).length >= 2;
}

/** Yere bağlı olmayan kutuların sırası (boşsa kalıp sağlam). */
function havadakiler(l: Kutu[]): number[] {
  const bagli = l.map((k) => k.y0 <= EPS);
  let degisti = true;
  while (degisti) {
    degisti = false;
    for (let i = 0; i < l.length; i++) {
      if (bagli[i]) continue;
      if (l.some((t, j) => bagli[j] && degiyor(l[i], t))) { bagli[i] = true; degisti = true; }
    }
  }
  return bagli.flatMap((b, i) => (b ? [] : [i]));
}

// Kalıp listesi elle yazılmaz: dosyanın dışa verdiği her kalıp (tek işlev ya da ad → kalıp tablosu) sınanır.
const KALIPLAR: Array<[string, Kalip]> = Object.entries(PARCA).flatMap(([ad, v]): Array<[string, Kalip]> =>
  typeof v === "function" ? [[ad, v as Kalip]]
    : v && typeof v === "object" ? Object.entries(v as Record<string, unknown>).filter(([, k]) => typeof k === "function").map(([alt, k]) => [`${ad}.${alt}`, k as Kalip])
      : []);

describe("🌳 parti çevre kalıpları", () => {
  it("hiçbir parça havada durmaz: her kutu değerek yere bağlanır", () => {
    const hatalar: string[] = [];
    for (const [diyar, p] of Object.entries(CEVRE_PALET)) {
      for (const [ad, kalip] of KALIPLAR) {
        for (const tohum of [0, 1, 2, 3, 4]) {
          const l = kutular(kalip, p, tohum);
          for (const i of havadakiler(l)) {
            const k = l[i];
            hatalar.push(`${diyar} · ${ad} · ${i}. kutu (y ${k.y0.toFixed(2)}–${k.y1.toFixed(2)})`);
          }
        }
      }
    }
    expect([...new Set(hatalar)]).toEqual([]);
  });

  it("görünen yüzlerde iki renk aynı düzlemde üst üste binmez (titreme)", () => {
    // Yol kenarında yalnız üst, kameraya bakan (−b) ve yola bakan (−a) yüz çizilir (`_partiCevre.ts` → kutu).
    const gorunur = (eksen: number, yon: number) => (eksen === 1 && yon > 0) || (eksen !== 1 && yon < 0);
    const hatalar: string[] = [];
    for (const [diyar, p] of Object.entries(CEVRE_PALET)) for (const [ad, kalip] of KALIPLAR) for (const tohum of [0, 1, 2, 3, 4]) {
      const sekil = kutuSekli(kutular(kalip, p, tohum).map((k) => ({ min: [k.a0, k.y0, k.b0], max: [k.a1, k.y1, k.b1], renk: k.renk })));
      for (const b of titreyenler(sekil, gorunur)) hatalar.push(`${diyar} · ${ad} · ${b}`);
    }
    expect([...new Set(hatalar)]).toEqual([]);
  });

  it("kalıp listesi dosyadan çıkar ve boş değil: her kalıp kutu verir", () => {
    // Ad aranmaz (doğru bir ad değişikliğinde kırılırdı); dışa verilen kalıp biçimi değişip liste boşalırsa kırılır.
    expect(KALIPLAR.length).toBeGreaterThanOrEqual(10);
    const p = Object.values(CEVRE_PALET)[0];
    for (const [ad, k] of KALIPLAR) expect(kutular(k, p, 0).length, ad).toBeGreaterThan(0);
  });

  it("bekçi boş değil: araya boşluk konan kalıbı yakalar", () => {
    const bozuk: Kalip = (k) => { k(0, 0, 0, 1, 4, 1, 1); k(0, 4.5, 0, 5, 2, 5, 2); };
    expect(havadakiler(kutular(bozuk, CEVRE_PALET.gunduz, 2))).toEqual([1]);
    const saglam: Kalip = (k) => { k(0, 0, 0, 1, 4, 1, 1); k(0, 4, 0, 5, 2, 5, 2); };
    expect(havadakiler(kutular(saglam, CEVRE_PALET.gunduz, 2))).toEqual([]);
  });
});
