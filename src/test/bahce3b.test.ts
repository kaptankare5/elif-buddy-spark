import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { ADA, HUCRE, HUCRE_N, cicekHucreleri } from "@/pages/_bahce3b";
import { getAllTopics } from "@/data/subjects";

/**
 * 🌳 3B HARF BAHÇEM (kullanıcı, 4 Aralık 2026): "Minecraft gibi 3B olsun, içinde gezebilelim."
 * Sahne yalnız GÖSTERİR; hangi öğenin çiçek olduğu SRS'ten türetilir. Buradaki kurallar yerleşimle ilgili.
 */
describe("3B Harf Bahçem", () => {
  const tohum = (n: number) => Array.from({ length: n }, (_, i) => (Math.sin(i * 12.9898) * 43758.5453) % 1);

  it("her alıştırmalı öğeye ayrı bir çiçek yeri var (hiçbir çiçek üst üste binmez)", () => {
    const toplam = getAllTopics().filter((t) => !t.noPractice).reduce((a, t) => a + t.items.length, 0);
    expect(HUCRE_N * HUCRE_N - 16).toBeGreaterThanOrEqual(toplam);
    const yer = cicekHucreleri(tohum(toplam));
    expect(new Set(yer.map((y) => `${y.x}|${y.z}`)).size).toBe(toplam);
  });

  it("çiçekler çitin içinde kalır ve ortadaki alan Mim'e ayrılır", () => {
    for (const y of cicekHucreleri(tohum(600))) {
      expect(Math.abs(y.x)).toBeLessThan(ADA - 1);
      expect(Math.abs(y.z)).toBeLessThan(ADA - 1);
      expect(Math.abs(y.x) < HUCRE * 2 && Math.abs(y.z) < HUCRE * 2).toBe(false);
    }
  });

  it("aynı öğe her açılışta aynı yerde çıkar", () => {
    expect(cicekHucreleri(tohum(50))).toEqual(cicekHucreleri(tohum(50)));
  });

  it("sahne ilerlemeye yazmaz (yalnız gösterir)", () => {
    const kod = readFileSync("src/pages/_bahce3b.ts", "utf8").replace(/\/\/.*$/gm, "");
    expect(kod).not.toMatch(/localStorage|recordSrsAnswer|setItem/);
  });
});
