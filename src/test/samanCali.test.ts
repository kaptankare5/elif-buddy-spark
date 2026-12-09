import { describe, it, expect } from "vitest";
import { URUNLER, yenebilirMi } from "@/pages/games/_ciftlikMantik";
import { YABANI, yabaniVerim } from "@/pages/games/_ciftlikArazi";
import { beklemeSn, BEKLEME_SINIR, BEKLEME_OTOMATIK_COK } from "@/lib/soruTemposu";

/** 🍃 Çalı saman verir (kullanıcı, 9 Aralık 2026: "çalıdan kütük olmaz ki… saman falan olsun"). */
describe("çalı → saman", () => {
  it("çalı odun vermez, saman verir", () => {
    expect(yabaniVerim("cali").odun).toBe(0);
    expect(YABANI.cali.saman).toBe(1);
  });
  it("saman ikonu başka ürünle çakışmaz, yenmez", () => {
    const ikonlar = Object.entries(URUNLER).filter(([id]) => id !== "saman").map(([, u]) => u.ikon);
    expect(ikonlar).not.toContain(URUNLER.saman.ikon);
    expect(yenebilirMi("saman")).toBe(false);
  });
});

describe("soru temposu bekleme sınırı", () => {
  it("150 sn sınırı yalnız Otomatik'te; elle seçilen kiplerde 240 kalır", () => {
    expect(beklemeSn(0.1, "otomatik")).toBe(BEKLEME_OTOMATIK_COK);
    expect(beklemeSn(0.1, "az")).toBe(BEKLEME_SINIR.cok);
  });
});
