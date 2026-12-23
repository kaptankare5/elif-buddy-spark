// 🧱 Survival'a görünüş ("Doğada Elifbâ") — davranış bekçisi. Elif Ba Survival için YALNIZ kendi dolabındaki kıyafetin iki
// rengini, Elif'te bir de başörtüsünü (`karakter`) yazar; Mim'de `karakter` yoktur. Saç, başlık, sırt hiçbir seçimde yazılmaz ve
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
  localStorage.setItem(dolapAnahtari(), JSON.stringify({ secim: { [k]: secim }, enCok: SON, gorulen: { kiz: 0, mim: 0 }, surum: 2 }));
/** Sözleşme (Survival `docs/bulut-ilerleme.md`): Mim'de dört alan, Elif'te bir de `karakter`; başka hiçbir alan yok. */
const HAL: Record<string, [string, string]> = {
  "elif-uzun-tunik": ["dolama", "uzunTunik"], "elif-tunik-lila": ["dolama", "salvar"], "elif-tunik-turkuaz": ["dolama", "salvar"],
};
const beklenen = (k: Karakter, kiyafet = "elif-uzun-tunik") => {
  const [bicim, giysi] = HAL[kiyafet] ?? ["omuz", "etek"];
  const t = oyuncuGorunusu(k);
  return { v: 1, ev: "elifba", ust: hex(t.ust), alt: hex(t.alt), ...(k === "kiz" ? { karakter: { kim: "elif", ortu: hex(t.basortu!), bicim, giysi } } : {}) };
};

beforeEach(() => localStorage.clear());

describe("🧱 Survival'a görünüş (Elif Ba)", () => {
  it("her karakterde, dolabın HER parçasıyla: yalnız v, ev, üst, alt; Elif'te başörtülü karakter, Mim'de yok", () => {
    for (const k of ["kiz", "mim"] as Karakter[]) {
      for (const p of karakterParcalari(k)) {
        localStorage.clear();
        karakterSec(k);
        giy(k, { [p.tur]: p.id });
        survivalGorunusunuYaz();
        const r = kayit();
        // Üç hâl ayrı ayrı taşınır: uzun tunik, şalvarlı tunik, etek (öbür elbiseler de etekli).
        expect(r).toEqual(beklenen(k, p.tur === "kiyafet" ? p.id : undefined));
        expect("karakter" in r).toBe(k === "kiz");
        // giyilen örtünün rengi (varsayılan değil)
        if (p.tur === "basortu") expect(r.karakter.ortu).toBe(hex(p.basortu!));
      }
    }
  });

  it("karakter Elif'ten Mim'e dönünce başörtüsü kayıttan silinir, Elif'e dönünce giydiği örtüyle gelir", () => {
    giy("kiz", { basortu: "ortu-lacivert", kiyafet: "elif-etek-lila" });
    karakterSec("kiz");
    survivalGorunusunuYaz();
    expect(kayit().karakter).toEqual({ kim: "elif", ortu: "#30479a", bicim: "omuz", giysi: "etek" });
    karakterSec("mim");
    survivalGorunusunuYaz();
    expect(kayit()).not.toHaveProperty("karakter");
    karakterSec("kiz");
    survivalGorunusunuYaz();
    expect(kayit().karakter.ortu).toBe("#30479a");
  });

  it("Endless Mum'un dolap kaydı aynı kökende dursa da hiçbir şey geçmez", () => {
    localStorage.setItem("endlessmum-dolap-v1-ben", JSON.stringify({ secim: { kiyafet: "kiyafet-kirmizi", sac: "sac-uzun", baslik: "baslik-bere" }, enCok: 999, gorulen: 0 }));
    localStorage.setItem(SURVIVAL_GORUNUS_ANAHTARI, JSON.stringify({ v: 1, ev: "endlessmum", ust: "#e11d48", alt: "#374151", ayakkabi: "#ffffff", sac: { renk: "#6b3f22", bicim: "uzun" }, sirt: null }));
    for (const k of ["kiz", "mim"] as Karakter[]) {
      karakterSec(k);
      survivalGorunusunuYaz();
      expect(kayit()).toEqual(beklenen(k));
    }
  });

  it("depolama yazılamazsa çökmez", () => {
    const eski = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error("kota"); };
    try { expect(() => survivalGorunusunuYaz()).not.toThrow(); } finally { Storage.prototype.setItem = eski; }
  });
});
