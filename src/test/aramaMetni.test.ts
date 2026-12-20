import { describe, expect, it } from "vitest";
import { aramaSayfalari, sayfaMetni } from "@/lib/aramaMetni";

// Arama motoruna açık sayfaların listesi ve metinleri (bkz. `lib/aramaMetni.ts`, `scripts/on-cizim.ts`).
describe("arama sayfaları", () => {
  const sayfalar = aramaSayfalari();

  it("her adres bir kez geçer", () => {
    const yollar = sayfalar.map((p) => p.yol);
    expect(new Set(yollar).size).toBe(yollar.length);
  });

  it("aranmayacak sayfalar listede yok", () => {
    const yollar = sayfalar.map((p) => p.yol);
    for (const yasak of ["/giris", "/sifre-sifirla", "/ayarlar", "/ilerleme", "/bahce", "/koleksiyon", "/abonelik", "/prova", "/konu/elifba/yazilis-hafiza"]) {
      expect(yollar).not.toContain(yasak);
    }
    expect(yollar.some((y) => y.endsWith("/flashcard"))).toBe(false);
  });

  it("her sayfanın başlığı ve açıklaması farklı ve makul uzunlukta", () => {
    const basliklar = new Set<string>();
    const aciklamalar = new Set<string>();
    for (const p of sayfalar) {
      const m = sayfaMetni(p);
      expect(m.baslik.length, p.yol).toBeLessThanOrEqual(75);
      expect(m.aciklama.length, p.yol).toBeLessThanOrEqual(170);
      expect(m.aciklama.length, p.yol).toBeGreaterThan(40);
      basliklar.add(m.baslik);
      aciklamalar.add(m.aciklama);
    }
    expect(basliklar.size).toBe(sayfalar.length);
    expect(aciklamalar.size).toBe(sayfalar.length);
  });
});
