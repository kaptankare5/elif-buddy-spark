/**
 * 🪧 Harf kartının üstüne hiçbir şey binmez (26 Aralık 2026): hasat sorusunda 🧺 simgesi seçili karttaki ب'nin noktasını örtüyordu,
 * nokta görünmeyince yanlış harf öğretilir. Oyunu kurar, bütün kartlı sorularda kartların önünde durur, cevap verir ve her adımda
 * ekrandaki kartların kutusunu üstlerine çizilen her işaretle (simge, ok, uçan yazı, ödül resmi, öbür kartlar) kesiştirir.
 */
import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KOVAN_SLOTLARI } from "@/pages/games/_ciftlikHarita";
import type { DenemeId } from "@/pages/games/_ciftlikDeneme";
import type { EkranKutusu } from "@/pages/games/_ciftlikGorunurluk";
import { kartBoySiniri, kartsizYer, kutularKesisir, odulKutulari, ucanKutulari, yaziKutusu, type Nokta } from "@/pages/games/_ciftlikKartKoru";
import { TABLA_KAMERA, tablaKamerasi } from "@/pages/games/_ciftlikBahce";
import { ciftligiAc, ciftligiKapat, ilerle, kanca } from "./_ciftlikMontaj";

vi.mock("three", async (asil) => (await import("./_ciftlikMontaj")).sahteUc(await asil()));
vi.mock("@/lib/soruTemposu", async (asil) => ({ ...(await asil<typeof import("@/lib/soruTemposu")>()), soruIzni: () => true }));
beforeEach(() => { document.body.innerHTML = ""; });
afterEach(ciftligiKapat);

type Yer = { x: number; z: number };
type Oyun = {
  git: (x: number, z: number, yon: number) => void; eylem: () => void; dovusZorla: () => void; madenDene: () => void; madenVur: (n: number) => void;
  hasatSoru: () => { kareler: Yer[]; dogru: number; acik: boolean } | null;
  kovanSoru: () => { kovan: Array<{ id: number }>; dogru: number; acik: boolean } | null;
  hayvanSoru: () => { hayvan: Array<{ id: number }>; dogru: number; acik: boolean } | null;
  tabla: () => { yerler: Yer[]; dogruI: number; acik: boolean; bitti: boolean } | null;
  maden: () => { acik: boolean; dogruI: number; yaratik: number[] | null } | null;
  magara: () => { kat: { kat: number } | null };
};
const oyun = () => kanca() as unknown as Oyun;
const sahne = () => kanca().sahne();

/** Kartın harf bölgesi: resimde harf kenardan en az %16 içeride (`kartResmi`). */
const harf = (k: EkranKutusu): EkranKutusu => { const p = (k.x1 - k.x0) * 0.16; return { x0: k.x0 + p, y0: k.y0 + p, x1: k.x1 - p, y1: k.y1 - p }; };
let bakilan = 0;
/** Şu anki kare: kartların üstüne binen ne varsa adıyla. */
function binenler(): string[] {
  if (!sahne().kartliSoruVar()) return [];
  const { kartlar, ustundekiler } = sahne().kartUstuDenetimi(), out: string[] = [];
  const buyuk = kartlar.filter((k) => k.x1 - k.x0 > 12);   // çocuktan yeni fışkıran minik kart sayılmaz
  bakilan += buyuk.length;
  buyuk.forEach((k, i) => {
    for (const u of ustundekiler) if (kutularKesisir(k, u)) out.push(`kart ${i}: sahne işareti`);
    for (const e of document.querySelectorAll<HTMLElement>(".ciftlik-ucan,.ciftlik-odul")) {
      if (e.style.visibility !== "hidden" && ucanKutulari(e).some((o) => kutularKesisir(k, o))) out.push(`kart ${i}: ${e.className.split(" ")[0]} ${e.textContent}`);
    }
  });
  return out;
}
/** Yerine konmuş kartlar birbirinin harfini örtmez. */
const harfiOrten = () => { const k = sahne().kartUstuDenetimi().kartlar; return k.flatMap((a, i) => k.flatMap((b, j) => (i !== j && kutularKesisir(a, harf(b)) ? [`${i} → ${j}`] : []))); };
async function izle(ms: number, ne: string) {
  for (let t = 0; t < ms; t += 50) { await ilerle(50); expect(binenler(), ne).toEqual([]); }
}
async function bekle(kosul: () => boolean, ne: string, her?: () => void) {
  for (let i = 0; i < 400 && !kosul(); i++) { if (her) act(her); await ilerle(100); if (oyun()?.git) expect(binenler(), ne).toEqual([]); }
  expect(kosul(), ne).toBe(true);
}

const EKRAN = [[390, 844], [844, 390], [1280, 800]] as const;
describe("kartlı soruda harfin üstü açık", () => {
  const isler: Array<{ id: DenemeId; ad: string; acik: () => { dogru: number; yer: Yer[] } | null }> = [
    { id: "hasatSoru", ad: "hasat", acik: () => { const q = oyun()?.hasatSoru?.(); return q?.acik ? { dogru: q.dogru, yer: q.kareler.map((k) => ({ x: k.x + 0.5, z: k.z + 1.45 })) } : null; } },
    { id: "kovanSoru", ad: "kovan", acik: () => { const q = oyun()?.kovanSoru?.(); return q?.acik ? { dogru: q.dogru, yer: q.kovan.map((k) => ({ x: KOVAN_SLOTLARI[k.id].x + 0.5, z: KOVAN_SLOTLARI[k.id].z + 1.55 })) } : null; } },
    { id: "hayvanSoru", ad: "hayvan", acik: () => { const q = oyun()?.hayvanSoru?.(); return q?.acik ? { dogru: q.dogru, yer: q.hayvan.map((k) => { const p = sahne().hayvanKonumu(k.id)!; return { x: p.x, z: p.z + 1 }; }) } : null; } },
  ];
  for (const [en, boy] of EKRAN) for (const is of isler) for (const dogru of [true, false]) {
    it(`${is.ad}, ${en}×${boy}, ${dogru ? "doğru" : "yanlış"} cevap`, async () => {
      bakilan = 0;
      await ciftligiAc(is.id, en, boy);
      await bekle(() => !!is.acik(), "soru açılır");
      const q = is.acik()!;
      for (const y of q.yer) { act(() => oyun().git(y.x, y.z, Math.PI)); await izle(900, "kartın önünde"); expect(harfiOrten()).toEqual([]); }
      const y = q.yer[dogru ? q.dogru : (q.dogru + 1) % q.yer.length];
      act(() => oyun().git(y.x, y.z, Math.PI)); await izle(300, "seçili");
      act(() => oyun().eylem());
      expect([...document.querySelectorAll<HTMLElement>(".ciftlik-ucan")].filter((e) => e.style.visibility !== "hidden").length, "kazanılan yine yazar").toBeGreaterThan(0);
      await izle(1500, "cevaptan sonra");
      expect(bakilan).toBeGreaterThan(50);
    }, 120_000);
  }
  for (const [en, boy] of EKRAN) {
    it(`köstebek (maden), ${en}×${boy}`, async () => {
      await ciftligiAc("madenPatlama", en, boy);
      await bekle(() => !!oyun()?.maden?.()?.acik, "köstebek sorusu", () => { if (oyun()?.magara?.()?.kat && !oyun().maden()) oyun().madenDene(); });
      await izle(600, "kartlar açık");
      expect(harfiOrten()).toEqual([]);
      act(() => oyun().madenVur(oyun().maden()!.dogruI));
      await izle(2400, "cevaptan sonra");
    }, 120_000);
    it(`levhalı taşçık (maden), ${en}×${boy}`, async () => {
      await ciftligiAc("magaraArena", en, boy);
      await bekle(() => !!oyun()?.maden?.()?.acik, "dövüş sorusu", () => { if (oyun()?.magara?.()?.kat && !oyun().maden()) oyun().dovusZorla(); });
      await izle(1200, "kartlar açık");
      expect(harfiOrten()).toEqual([]);
    }, 120_000);
    it(`elma, ${en}×${boy}: üstü açık, çocuk uzaktayken bile bütün levhalar ekranda`, async () => {
      await ciftligiAc("elmaSoru", en, boy);
      await bekle(() => !!oyun()?.tabla?.(), "elma sorusu");
      const q = oyun().tabla()!;
      for (const dx of [-6, 6]) {
        if (oyun().tabla()?.bitti !== false) break;
        act(() => oyun().git(q.yerler[0].x + dx, q.yerler[0].z + 1, 0));
        await izle(1100, "uzakta");
        const kart = sahne().kartUstuDenetimi().kartlar;
        expect(Math.min(...kart.map((k) => k.x0)), "sol levha").toBeGreaterThanOrEqual(0);
        expect(Math.max(...kart.map((k) => k.x1)), "sağ levha").toBeLessThanOrEqual(en);
        expect(harfiOrten()).toEqual([]);
      }
      act(() => oyun().git(q.yerler[q.dogruI].x, q.yerler[q.dogruI].z, 0));
      await izle(5000, "tablada ve cevaptan sonra");
    }, 120_000);
  }
});

describe("kartsız yer ve elma kamerası (saf)", () => {
  const kartlar: EkranKutusu[] = [{ x0: 150, y0: 200, x1: 230, y1: 280 }, { x0: 240, y0: 180, x1: 320, y1: 260 }];
  it("kart yokken ya da uzakken yer değişmez; kartın üstündeyse en yakın boş yere gider", () => {
    const alan = (q: Nokta) => [yaziKutusu(q, "+1 🥕")];
    expect(kartsizYer({ x: 190, y: 240 }, alan, [], 390, 844)).toEqual({ x: 190, y: 240 });
    expect(kartsizYer({ x: 190, y: 600 }, alan, kartlar, 390, 844)).toEqual({ x: 190, y: 600 });
    for (let x = 0; x <= 390; x += 15) for (let y = 0; y <= 500; y += 20) {
      const p = kartsizYer({ x, y }, alan, kartlar, 390, 844)!;
      expect(p).not.toBeNull();
      expect(alan(p).some((a) => kartlar.some((k) => kutularKesisir(a, k))), `${x},${y}`).toBe(false);
    }
  });
  it("yer yoksa çizilmez; ödülün bütün yolu kartlardan geçmez", () => {
    expect(kartsizYer({ x: 50, y: 50 }, (q) => [yaziKutusu(q, "+1")], [{ x0: 0, y0: 0, x1: 390, y1: 844 }], 390, 844)).toBeNull();
    for (const h of [{ x: 200, y: 800 }, { x: 340, y: 20 }, { x: 30, y: 20 }]) {
      const alan = (q: Nokta) => odulKutulari(q, h, 3), p = kartsizYer({ x: 200, y: 270 }, alan, kartlar, 390, 844);
      if (p) expect(alan(p).some((a) => kartlar.some((k) => kutularKesisir(a, k)))).toBe(false);
    }
    expect(kartsizYer({ x: 200, y: 270 }, (q) => odulKutulari(q, { x: 200, y: 800 }, 3), kartlar, 390, 844), "sepete giden ödül görünür").not.toBeNull();
  });
  it("yan yana kartlar: uzaksa boy değişmez, yakınsa büyüyen kart komşunun harfine girmez", () => {
    expect(kartBoySiniri(2.2, 1.6, [])).toBe(2.2);
    expect(kartBoySiniri(2.2, 1.6, [3])).toBe(2.2);
    for (let d = 0.6; d < 3; d += 0.1) {
      const secili = kartBoySiniri(2.2, 1.6, [d]), komsu = kartBoySiniri(1.68, 1.6, [d]);
      expect(secili / 2 + komsu * 0.34, `aralık ${d}`).toBeLessThan(d);
    }
  });
  it("levhalar ve çocuk karede; yetmezse çocuk öncelikli, gerekmezse kamera kıpırdamaz", () => {
    expect(tablaKamerasi(10, 8, [8, 12], 10)).toEqual({ x: 10, kat: 1 });
    for (let kx = -4; kx <= 24; kx++) {
      const { x, kat } = tablaKamerasi(kx, 6, [8, 10, 12], kx), y = 6 * kat;
      expect(Math.abs(kx - x)).toBeLessThanOrEqual(y);
      if (kat < TABLA_KAMERA.azami) for (const l of [8, 10, 12]) expect(Math.abs(l - x) + 0.9).toBeLessThanOrEqual(y);
    }
  });
});
