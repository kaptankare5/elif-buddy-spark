import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { KOSTEBEK_KAZI, PATLAMA_BUYUK, patlamaHalkalari, hix, hxz, MAGARA, type Kat } from "@/pages/games/_ciftlikMagara";
import { KOSTEBEK, kostebekYerleri, kostebekTemas, kostebekKilidi } from "@/pages/games/_ciftlikKostebek";

/**
 * 🐾 KÖSTEBEK SORUSU (kullanıcı, 4 Aralık 2026): "Ayak altı Elif Ba harfi olmaz… havada sorsun, bir köstebek
 * gelsin; doğru cevaplarsan toprağa baya kazsın." Madende harf kartı TAŞIN ÜSTÜNE konup kazmayla vurulmaz.
 */
const oyun = readFileSync("src/pages/games/CiftlikGame.tsx", "utf8");
const govde = (ad: string) => {
  const i = oyun.indexOf(`const ${ad} = useCallback(`);
  expect(i, ad).toBeGreaterThan(-1);
  return oyun.slice(i, oyun.indexOf("}, [", i));
};

describe("köstebek sorusu (maden)", () => {
  it("yıldızlı taşın sorusu kartları taşlara KOYMAZ (şık taşı yok)", () => {
    const g = govde("madenSoruBaslat");
    expect(g).not.toMatch(/madenSoruKur\(/);
    expect(g).not.toMatch(/sikTaslari\(/);
    expect(g).toMatch(/kostebek:/);
  });

  it("oyuna gömülü: köstebekler 3B sahnede, cevap köstebeğe VARMAK (ekran paneli yok — 9 Aralık 2026: \"test çözüyorsun sanki\")", () => {
    expect(oyun).not.toMatch(/<KostebekSoru/);
    expect(govde("madenSoruBaslat")).toMatch(/s\.kostebekSoruKur\(/);
    expect(oyun).toMatch(/kostebekTemas\(kb\.yer[\s\S]{0,120}madenCevapla\(t\)/);
    expect(govde("madenCevapla")).toMatch(/KOSTEBEK_KAZI/);
  });

  it("yuva yoksa yıldız tüketilmez: yer aranması soruTasiBitti'den ÖNCE", () => {
    const g = govde("madenSoruBaslat");
    expect(g.indexOf("kostebekYerleri(")).toBeGreaterThan(-1);
    expect(g.indexOf("kostebekYerleri(")).toBeLessThan(g.indexOf("soruTasiBitti("));
  });

  it("yıldızlı taş KAPI sorusudur: tempo onu kısamaz (9 Aralık 2026: 2 katta hiç soru gelmedi)", () => {
    const g = govde("madenSoruBaslat");
    expect(g).toMatch(/soruIzni\("kapi"\)/);
    expect(g).not.toMatch(/soruIzni\("araya"\)/);
    // Sinema sürerken yıldız sönmez: kontrol, yıldızı tüketen çağrıdan ÖNCE.
    expect(g.indexOf("soruAcilabilir(")).toBeLessThan(g.indexOf("soruTasiBitti("));
  });

  it("köstebeğin kazısı eski doğru taş patlamasından geniş", () => {
    const say = (r: number) => patlamaHalkalari(hix(20, 20), r).flat().length;
    expect(KOSTEBEK_KAZI).toBeGreaterThan(PATLAMA_BUYUK);
    expect(say(KOSTEBEK_KAZI)).toBeGreaterThan(say(PATLAMA_BUYUK) + 8);
  });
});

/** Test katı: her yer taş, `acik` hücreleri boş zemin. */
function kat(acik: (x: number, z: number) => boolean): Kat {
  const hucreler = Array.from({ length: MAGARA.gen * MAGARA.der }, (_, i) => { const p = hxz(i); return { tur: acik(p.x, p.z) ? "bos" : "tas" }; });
  return { hucreler } as unknown as Kat;
}
const sabit = () => 0.5;

describe("köstebek yuvaları ve varma kuralı", () => {
  it("geniş odada şık sayısı kadar yuva: yürünür, oyuncudan 2+ adım, birbirinden 2+ hücre ayrık, yıldızda değil", () => {
    const k = kat((x, z) => x >= 5 && x <= 15 && z >= 5 && z <= 15);
    const yildiz = hix(11, 10);
    const y = kostebekYerleri(k, 10.5, 10.5, yildiz, 3, sabit);
    expect(y).toHaveLength(3);
    for (const i of y) {
      const p = hxz(i);
      expect(k.hucreler[i].tur).toBe("bos");
      expect(i).not.toBe(yildiz);
      expect(Math.abs(p.x - 10) + Math.abs(p.z - 10)).toBeGreaterThanOrEqual(KOSTEBEK.enAzAdim);
    }
    for (const a of y) for (const b of y) if (a !== b) {
      const p = hxz(a), q = hxz(b);
      expect(Math.max(Math.abs(p.x - q.x), Math.abs(p.z - q.z))).toBeGreaterThanOrEqual(2);
    }
  });

  it("kapalı cepteki boşluğa yuva açılmaz (yürüyerek varılmalı)", () => {
    // Oyuncu tek hücrelik bir oyukta; dışarıdaki oda duvarla ayrık.
    const k = kat((x, z) => (x === 3 && z === 3) || (x >= 10 && x <= 16 && z >= 10 && z <= 16));
    expect(kostebekYerleri(k, 3.5, 3.5, hix(4, 3), 3, sabit)).toEqual([]);
  });

  it("dar tünelde 2 yuva da yoksa boş döner (soru kurulmaz)", () => {
    const k = kat((x, z) => z === 10 && x >= 10 && x <= 11);
    expect(kostebekYerleri(k, 10.5, 10.5, hix(12, 10), 3, sabit).length).toBeLessThan(2);
  });

  it("varma: yalnız temas çemberinin içinde, en yakın köstebek", () => {
    const yer = [{ x: 0, z: 0 }, { x: 3, z: 0 }];
    expect(kostebekTemas(yer, 1.5, 0)).toBe(-1);
    expect(kostebekTemas(yer, 0.4, 0)).toBe(0);
    expect(kostebekTemas(yer, 2.7, 0.2)).toBe(1);
  });

  it("ses biterken yanında durulan köstebek kilitli: uzaklaşınca kilit kalkar", () => {
    const yer = [{ x: 0, z: 0 }];
    expect(kostebekKilidi(new Set([0]), yer, 0.5, 0).has(0)).toBe(true);
    expect(kostebekKilidi(new Set([0]), yer, KOSTEBEK.kilitBirak + 0.1, 0).has(0)).toBe(false);
  });
});
