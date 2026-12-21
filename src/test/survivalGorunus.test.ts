// 🧱 Survival'a görünüş ("Doğada Elifbâ") — davranış bekçisi. Elif Ba Survival için YALNIZ kendi dolabındaki kıyafetin iki
// rengini yazar; saç, başlık, sırt hiçbir seçimde yazılmaz (Survival başörtüsü çizemez, açık saçlı kız çıkmasın) ve
// Endless Mum'un dolap kaydı (aynı kökende dursa bile) hiçbir yoldan geçmez. Oyunun çağırdığı işlev çağrılır.
import { describe, it, expect, beforeEach } from "vitest";
import { ACILMA_ESIKLERI, dolapAnahtari, karakterParcalari, oyuncuGorunusu, type Karakter } from "@/lib/dolap";
import { oyuncuGorunumYaz } from "@/lib/karakter";
import { SURVIVAL_GORUNUS_ANAHTARI, survivalGorunusunuYaz } from "@/lib/survivalGorunus";

const SON = ACILMA_ESIKLERI[ACILMA_ESIKLERI.length - 1];
const kayit = () => JSON.parse(localStorage.getItem(SURVIVAL_GORUNUS_ANAHTARI) ?? "null");
const hex = (n: number) => "#" + n.toString(16).padStart(6, "0");
const karakterSec = (k: Karakter) => oyuncuGorunumYaz(k);
const giy = (k: Karakter, secim: Record<string, string>) =>
  localStorage.setItem(dolapAnahtari(), JSON.stringify({ secim: { [k]: secim }, enCok: SON, gorulen: { kiz: 0, mim: 0 } }));

beforeEach(() => localStorage.clear());

describe("🧱 Survival'a görünüş (Elif Ba)", () => {
  it("her karakterde, dolabın HER parçasıyla: yalnız v, ev, üst ve alt rengi yazılır", () => {
    for (const k of ["kiz", "mim"] as Karakter[]) {
      for (const p of karakterParcalari(k)) {
        localStorage.clear();
        karakterSec(k);
        giy(k, { [p.tur]: p.id });
        survivalGorunusunuYaz();
        const r = kayit();
        expect(Object.keys(r).sort()).toEqual(["alt", "ev", "ust", "v"]);
        expect(r.ev).toBe("elifba");
        const t = oyuncuGorunusu(k);
        expect(r.ust).toBe(hex(t.ust));
        expect(r.alt).toBe(hex(t.alt));
      }
    }
  });

  it("Endless Mum'un dolap kaydı aynı kökende dursa da hiçbir şey geçmez", () => {
    localStorage.setItem("endlessmum-dolap-v1-ben", JSON.stringify({ secim: { kiyafet: "kiyafet-kirmizi", sac: "sac-uzun", baslik: "baslik-bere" }, enCok: 999, gorulen: 0 }));
    localStorage.setItem(SURVIVAL_GORUNUS_ANAHTARI, JSON.stringify({ v: 1, ev: "endlessmum", ust: "#e11d48", alt: "#374151", ayakkabi: "#ffffff", sac: { renk: "#6b3f22", bicim: "uzun" }, sirt: null }));
    for (const k of ["kiz", "mim"] as Karakter[]) {
      karakterSec(k);
      survivalGorunusunuYaz();
      const t = oyuncuGorunusu(k);
      expect(kayit()).toEqual({ v: 1, ev: "elifba", ust: hex(t.ust), alt: hex(t.alt) });
    }
  });

  it("depolama yazılamazsa çökmez", () => {
    const eski = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error("kota"); };
    try { expect(() => survivalGorunusunuYaz()).not.toThrow(); } finally { Storage.prototype.setItem = eski; }
  });
});
