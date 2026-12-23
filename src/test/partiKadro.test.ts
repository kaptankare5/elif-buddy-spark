// 🧕 Elifbâ Partisi kadrosu: kız karakterler başörtülü ve uzun etekli, saçları görünmez (CLAUDE.md "Dinî hassasiyet";
// kullanıcı, 13 Aralık 2026: "İslam'ı koşullara uygun şekilde", "elbiseler açık olmasın"). Kadro saf veridir.
import { describe, it, expect } from "vitest";
import { PARTI_BOTLAR, partiOyuncuTanimi } from "@/pages/games/_partiKadro";
import { OYUNCU_GORUNUMLERI } from "@/lib/karakter";

const KIZ_ADLARI = ["Zeynep", "Ayşe", "Fatma"];

describe("🧕 parti kadrosu", () => {
  it("oyuncu Elif: başörtülü, uzun tunikli, saçsız; Mim: takkeli, eteksiz", () => {
    const elif = partiOyuncuTanimi("kiz"), mim = partiOyuncuTanimi("mim");
    expect(elif.basortu).toBeDefined();
    expect(elif.uzunTunik).toBe(true);
    expect(elif.sac).toBeUndefined();
    expect(mim.etek).toBeFalsy();
    expect(mim.basortu).toBeUndefined();
  });

  it("kız botların hepsi başörtülü ve etekli; kadroda örtüsüz etekli ya da saçı açık kız yok", () => {
    const kizlar = PARTI_BOTLAR.filter((b) => KIZ_ADLARI.includes(b.ad));
    expect(kizlar.length).toBe(KIZ_ADLARI.length);
    for (const b of kizlar) {
      expect(b.tanim.basortu, b.ad).toBeDefined();
      expect(b.tanim.etek, b.ad).toBe(true);
      expect(b.tanim.sac, b.ad).toBeUndefined();
    }
    // Etek yalnız örtülü karakterde olur: yeni eklenen bir kız bot örtüsüz kalamaz.
    for (const b of PARTI_BOTLAR) if (b.tanim.etek) expect(b.tanim.basortu, b.ad).toBeDefined();
  });

  it("bot adı oyuncunun adıyla çakışmaz (yarışta iki Elif ya da iki Mim olmasın)", () => {
    const oyuncuAdlari = Object.values(OYUNCU_GORUNUMLERI).map((g) => g.ad);
    for (const b of PARTI_BOTLAR) expect(oyuncuAdlari, b.ad).not.toContain(b.ad);
  });
});
