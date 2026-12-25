/**
 * Üçlü Eşle uçuşu: kopya tam hedef gözün üstünde biter (yer ve boy), az hareket isteyen cihazda yay kısılır.
 */
import { describe, it, expect } from "vitest";
import { ucusAdimlari } from "@/pages/games/_ucluEsleUcus";

const coz = (t: string) => {
  const m = t.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([-\d.]+)\)/);
  if (!m) throw new Error(t);
  return { x: +m[1], y: +m[2], s: +m[3] };
};

describe("Üçlü Eşle uçuşu", () => {
  const kaynak = { left: 100, top: 200, width: 80, height: 80 };
  const hedef = { left: 20, top: 700, width: 40, height: 40 };

  it("son adım kopyayı hedef gözün sol üstüne, hedefin boyunda bırakır", () => {
    const son = coz(ucusAdimlari(kaynak, hedef).at(-1)!);
    expect(kaynak.left + son.x).toBeCloseTo(hedef.left);
    expect(kaynak.top + son.y).toBeCloseTo(hedef.top);
    expect(kaynak.width * son.s).toBeCloseTo(hedef.width);
  });

  it("ilk adım taşın kendi yerinde başlar", () => {
    expect(coz(ucusAdimlari(kaynak, hedef)[0])).toEqual({ x: 0, y: 0, s: 1 });
  });

  it("ortada yukarı doğru yay çizer; az harekette yay kısılır ama hedef değişmez", () => {
    const tam = coz(ucusAdimlari(kaynak, hedef, 1)[1]);
    const az = coz(ucusAdimlari(kaynak, hedef, 0.25)[1]);
    const duz = (hedef.top - kaynak.top) / 2;
    expect(tam.y).toBeLessThan(duz);
    expect(duz - az.y).toBeLessThan(duz - tam.y);
    expect(coz(ucusAdimlari(kaynak, hedef, 0.25).at(-1)!)).toEqual(coz(ucusAdimlari(kaynak, hedef, 1).at(-1)!));
  });
});

describe("tasUcur (DOM)", () => {
  /** jsdom'da `animate` yok: sahte animasyon; `bitir()` uçuşun sonunu canlandırır. */
  function kur() {
    const anims: { onfinish: (() => void) | null; oncancel: (() => void) | null }[] = [];
    const sahteAnimate = function () { const a = { onfinish: null, oncancel: null }; anims.push(a); return a; };
    const kutu = (el: HTMLElement, l: number, t: number) => {
      el.getBoundingClientRect = () => ({ left: l, top: t, width: 60, height: 60, right: l + 60, bottom: t + 60, x: l, y: t, toJSON() {} }) as DOMRect;
    };
    (HTMLElement.prototype as unknown as { animate: unknown }).animate = sahteAnimate;
    const yuz = document.createElement("div");
    const ic = document.createElement("div");
    ic.className = "ue-salla animate-pulse";
    yuz.appendChild(ic);
    const goz = document.createElement("div");
    document.body.append(yuz, goz);
    kutu(yuz, 100, 100); kutu(goz, 10, 600);
    return { yuz, goz, anims };
  }
  const kopyalar = () => [...document.body.children].filter((e) => e.getAttribute("aria-hidden") === "true");

  it("eşleşmesiz uçuş: göz uçuşta gizli, bitince görünür; kopya silinir; titreten sınıflar kopyada yok", async () => {
    const { tasUcur } = await import("@/pages/games/_ucluEsleUcus");
    const { yuz, goz, anims } = kur();
    tasUcur(yuz, goz, false);
    expect(goz.style.visibility).toBe("hidden");
    expect(kopyalar()).toHaveLength(1);
    expect(kopyalar()[0].querySelector(".ue-salla, .animate-pulse")).toBeNull();
    anims[0].onfinish!();
    expect(goz.style.visibility).toBe("");
    expect(kopyalar()).toHaveLength(0);
  });

  it("eşleşmede göz gizlenmez; iptal edilen uçuş da kopyayı siler", async () => {
    const { tasUcur } = await import("@/pages/games/_ucluEsleUcus");
    const { yuz, goz, anims } = kur();
    tasUcur(yuz, goz, true);
    expect(goz.style.visibility).toBe("");
    anims[0].oncancel!();
    expect(kopyalar()).toHaveLength(0);
  });
});
