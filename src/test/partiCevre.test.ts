// 🧱 Elifbâ Partisi yol kenarı çevresi: süs yola girmez, yola yakın yerde engel sanılacak yükseklikte bir şey durmaz,
// kenarlar seyrek kalmaz (kullanıcı, 13 Aralık 2026: "sağ sol aşırı az şeyler var"). Dizilim saf işlevdir; oyun da onu çizer.
import { describe, it, expect } from "vitest";
import { partiCevreDizilimi } from "@/pages/games/_partiCevre";
import { PARTI_TEMA, type PartiTemaAd } from "@/pages/games/_partiTema";

const YOL = 9;
const TEMALAR = Object.keys(PARTI_TEMA) as PartiTemaAd[];
const UZUNLUKLAR = [300, 620, 940];

describe("🧱 parti çevresi (dizilim)", () => {
  it("aynı girdi aynı dizilimi verir (rastgelelik yok)", () => {
    expect(partiCevreDizilimi(620, YOL, "gunduz")).toEqual(partiCevreDizilimi(620, YOL, "gunduz"));
  });

  it("hiçbir süs yola girmez; yola yakın şeritte yol düzeyini aşan bir şey yok", () => {
    for (const t of TEMALAR) for (const uz of UZUNLUKLAR) {
      const c = partiCevreDizilimi(uz, YOL, t);
      const kutular = [
        ...c.bloklar.map((k) => ({ ad: "blok", ic: Math.abs(k.x) - k.w / 2, ust: k.y + k.h })),
        ...c.evler.map((k) => ({ ad: "ev", ic: Math.abs(k.x) - k.w / 2, ust: k.y + k.h })),
        ...c.agaclar.map((k) => ({ ad: "ağaç", ic: Math.abs(k.x) - 2.2, ust: k.y + k.h })),
        ...c.cicekler.map((k) => ({ ad: "çiçek", ic: Math.abs(k.x) - k.w / 2, ust: k.y + k.h })),
        // Oyunun asıl çizdiği liste: ağaç, ev, süs, zemin yaması, dağ hepsi buradadır.
        ...c.parcalar.map((k) => ({ ad: "parça", ic: Math.abs(k.x) - k.w / 2, ust: k.y + k.h })),
      ];
      // Dizilim kuralı tutmayan kutuyu sessizce atar; atılan varsa yerleştirme bozuktur (denetçi bulgusu, 13 Aralık 2026).
      expect(c.atilan, `${t} ${uz}: süzgeç kutu attı`).toBe(0);
      for (const k of kutular) {
        expect(k.ic, `${t} ${uz} ${k.ad}: yola girmiş`).toBeGreaterThanOrEqual(YOL + 1.2);
        if (k.ust > 0) expect(k.ic, `${t} ${uz} ${k.ad}: yola yakın ve yüksek`).toBeGreaterThanOrEqual(YOL + 3.5);
      }
      for (const k of c.teraslar) {
        const ic = Math.abs(k.x) - k.w / 2;
        expect(ic, `${t} ${uz} teras: duvarın içine girmiş`).toBeGreaterThanOrEqual(YOL + 0.9);
        if (ic < YOL + 3.5) expect(k.y + k.h, `${t} ${uz} yakın teras yol düzeyinin altında`).toBeLessThanOrEqual(0);
      }
      for (const k of c.bulutlar) expect(k.y, `${t} ${uz} bulut yüksekte`).toBeGreaterThanOrEqual(15);
    }
  });

  it("kenarlar dolu: iki yanda da ağaç, blok ve çiçek var; sayı parkurla birlikte artar", () => {
    for (const t of TEMALAR) {
      const kisa = partiCevreDizilimi(300, YOL, t), uzun = partiCevreDizilimi(940, YOL, t);
      for (const c of [kisa, uzun]) {
        for (const liste of [c.agaclar, c.bloklar, c.cicekler]) {
          expect(liste.some((k) => k.x < 0), `${t}: solda yok`).toBe(true);
          expect(liste.some((k) => k.x > 0), `${t}: sağda yok`).toBe(true);
        }
        expect(c.teraslar.length).toBeGreaterThanOrEqual(6);
        expect(c.evler.length).toBeGreaterThanOrEqual(2);
      }
      expect(kisa.agaclar.length, `${t}: 300 birimde ağaç`).toBeGreaterThanOrEqual(300 / 8);
      expect(uzun.agaclar.length).toBeGreaterThan(kisa.agaclar.length * 2);
    }
  });
});
