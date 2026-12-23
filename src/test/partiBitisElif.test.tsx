// 🧕 Parti ve Yarış sonuç ekranı: çocuk Elif'i seçtiyse kutlayan Elif'tir, Mim seçtiyse maskot Mim (kullanıcı onayı, 22 Aralık 2026).
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { oyuncuGorunumYaz } from "@/lib/karakter";
import { useBitisElifi } from "@/pages/games/_bitisElifi";
import { YarisBitis } from "@/pages/games/_yarisBitis";

const ekran = (kahraman?: JSX.Element) => render(
  <YarisBitis sira={1} baslik="b" altBaslik="a" dogru={1} yanlis={0} arkaPlan="none" kahraman={kahraman}>x</YarisBitis>,
).container;

describe("Parti ve Yarış sonuç ekranının kahramanı", () => {
  it("kahraman verilirse maskotun yerine o çizilir, verilmezse Mim", () => {
    const mim = ekran().querySelectorAll("svg, img").length;
    expect(mim).toBeGreaterThan(0);
    const c = ekran(<img alt="" data-test="bitis-elif" />);
    expect(c.querySelector('[data-test="bitis-elif"]')).not.toBeNull();
    expect(c.querySelectorAll("svg, img").length).toBe(1);
  });

  it("Elif seçiliyken bitince Elif çizilir; Mim seçiliyken ve yarış bitmeden çizilmez; iki oyun da aynı kancayı kullanır", () => {
    const Dene = ({ sira }: { sira?: number }) => <>{useBitisElifi(sira)}</>;
    const elif = (sira?: number) => render(<Dene sira={sira} />).container.querySelector('[data-test="bitis-elif"]');
    oyuncuGorunumYaz("kiz");
    expect(elif(1)).not.toBeNull();
    expect(elif()).toBeNull();
    oyuncuGorunumYaz("mim");
    expect(elif(1)).toBeNull();
    for (const oyun of ["PartyGame", "KartGame"]) {
      expect(readFileSync(join(__dirname, `../pages/games/${oyun}.tsx`), "utf8")).toContain("kahraman={bitisElifi}");
    }
  });
});
