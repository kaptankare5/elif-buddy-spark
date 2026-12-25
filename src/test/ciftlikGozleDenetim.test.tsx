/**
 * 👀 Gözle denetimde (22 Aralık 2026, 100. tur) bulunan üç kusurun bekçileri: yatay telefonda Görevler penceresinde görev
 * görünmüyordu, Taş Bahçesi'nde itilecek taşın üstü çimenle aynıydı, dostluk sahnesinde Pıtırcık çocuğun önünü kapatıyordu.
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PencereKabugu } from "@/pages/games/_ciftlikPencere";
import { CiftlikSahne } from "@/pages/games/_ciftlikSahne";
import { DOST_DURAK_ADAYLARI, dostOlayi, durakCocuguOrter, type Izgara, type Nokta } from "@/pages/games/_ciftlikOlay";

describe("📱 kısa ekranda pencere", () => {
  /** Kısa ekranda (yatay telefon) kayan kutu: listeyi ve verilen metni birlikte taşıyor mu. */
  const kisaKayan = (metin: string) => [...document.querySelectorAll<HTMLElement>("*")]
    .some((e) => e.className.includes?.("[@media(max-height:460px)]:overflow-y-auto") && e.textContent!.includes("liste") && e.textContent!.includes(metin));
  it("ayar yığını listeyle birlikte kayar; iş düğmesi her zaman sabit durur", () => {
    const { unmount } = render(<PencereKabugu baslik="Görevler" alt={<i>ayarlar</i>} altKayar><p>liste</p></PencereKabugu>);
    expect(screen.getByText("ayarlar")).toBeTruthy();
    expect(kisaKayan("ayarlar")).toBe(true);
    unmount();
    render(<PencereKabugu baslik="Pano" alt={<button>Teslim et</button>}><p>liste</p></PencereKabugu>);
    expect(kisaKayan("Teslim et")).toBe(false);
  });
});

describe("🪨 Taş Bahçesi'nin itilecek taşı", () => {
  it("zeminin (çimen) ve duvarın (kaya) dokusunu kullanmaz", () => {
    const adlar = new Set<string>();
    const uv = (ad: string) => { adlar.add(ad); return [0, 0, 1, 1]; };
    const sahte = { atlas: { uv, uvParca: uv }, mevsim: 0, opakMat: undefined };
    (CiftlikSahne.prototype as unknown as { tasMeshKur: () => unknown }).tasMeshKur.call(sahte);
    expect(adlar.size).toBeGreaterThan(0);
    for (const ad of adlar) expect(ad).not.toMatch(/^(cimen|kaya|toprak)/);
  });
});

describe("💞 dostluk sahnesinde Pıtırcık çocuğun önünü kapatmaz", () => {
  const cocuk: Nokta = { x: 10.5, z: 10.5 };
  const durak = (iz: Izgara, pitir: Nokta) => {
    const o = dostOlayi("pofu", 7, { pitir, cocuk, izgara: iz });
    const y = o.adimlar.find((a) => a.tur === "yuru");
    if (y?.tur !== "yuru") throw new Error("yürüyüş yok");
    const [x, z] = y.yol[y.yol.length - 1];
    return { dx: x - cocuk.x, dz: z - cocuk.z };
  };
  const acik: Izgara = { gen: 24, uzun: 24, gecer: () => true };
  it("güneyden gelen dost, tam güneyde değil yanda durur", () => {
    for (let x = 6; x <= 15; x++) {
      const d = durak(acik, { x: x + 0.5, z: 18.5 });
      expect(durakCocuguOrter(d.dx, d.dz), `x ${x}: (${d.dx}, ${d.dz})`).toBe(false);
    }
  });
  it("yanlar kapalıysa yine çocuğun yanına gelir (tam güney son çare)", () => {
    const dar: Izgara = { ...acik, gecer: (x) => x === 10 };
    const d = durak(dar, { x: 10.5, z: 16.5 });
    expect(durakCocuguOrter(d.dx, d.dz)).toBe(true);
  });
  it("aday listesinde hem örten hem örtmeyen durak var (kural boş değil)", () => {
    expect(new Set(DOST_DURAK_ADAYLARI.map(([dx, dz]) => durakCocuguOrter(dx, dz))).size).toBe(2);
  });
});
