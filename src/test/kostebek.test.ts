import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { KOSTEBEK_KAZI, PATLAMA_BUYUK, patlamaHalkalari, hix } from "@/pages/games/_ciftlikMagara";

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

  it("cevap karta DOKUNARAK verilir ve doğruda köstebek geniş kazar", () => {
    expect(oyun).toMatch(/<KostebekSoru[\s\S]*?onSec=\{madenCevapla\}/);
    expect(govde("madenCevapla")).toMatch(/KOSTEBEK_KAZI/);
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
