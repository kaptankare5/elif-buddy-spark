// 🧕 Parti sonuç ekranı: çocuk Elif'i seçtiyse kutlayan Elif'tir, Mim seçtiyse maskot Mim (kullanıcı onayı, 22 Aralık 2026).
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { YarisBitis } from "@/pages/games/_yarisBitis";

const ekran = (kahraman?: JSX.Element) => render(
  <YarisBitis sira={1} baslik="b" altBaslik="a" dogru={1} yanlis={0} arkaPlan="none" kahraman={kahraman}>x</YarisBitis>,
).container;

describe("Parti sonuç ekranının kahramanı", () => {
  it("kahraman verilirse maskotun yerine o çizilir, verilmezse Mim", () => {
    const mim = ekran().querySelectorAll("svg, img").length;
    expect(mim).toBeGreaterThan(0);
    const c = ekran(<img alt="" data-test="bitis-elif" />);
    expect(c.querySelector('[data-test="bitis-elif"]')).not.toBeNull();
    expect(c.querySelectorAll("svg, img").length).toBe(1);
  });

  it("Parti kahramanı karakter seçiminden ve dolaptaki kıyafetten kurar", () => {
    const parti = readFileSync(join(__dirname, "../pages/games/PartyGame.tsx"), "utf8");
    expect(parti).toContain('kahraman={oyunSecimi() === "kiz"');
    expect(parti).toContain("karakterResimleri([oyuncuKarakteri()], { boy: 300, kutla: bitisSirasi <= 3 })");
  });
});
