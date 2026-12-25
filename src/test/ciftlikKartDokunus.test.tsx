/**
 * 👆📐 Kartlı soruda dokunuş ve soru bandı: oyunun KENDİSİ kurulur (`_ciftlikMontaj.tsx`), parmak tuvale değer, sonuca bakılır.
 * Neden: `secili` bağlantısı ya da kartın parlaması bozulunca kaynak metnine bakan testler geçiyordu (bağımsız denetim, 22 Aralık 2026).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { kartDokunusu, kartaDokunulurMu, seciliKart } from "@/pages/games/_ciftlikHasatSoru";
import { ciftligiKapat, ciftlikSorusuAc, ilerle, kanca, kartaGoreDur, kartinYeri, parmak } from "./_ciftlikMontaj";

vi.mock("three", async (asil) => (await import("./_ciftlikMontaj")).sahteUc(await asil()));
afterEach(ciftligiKapat);
const SURE = 90_000;

type Kart = { kart: { scale: { x: number } }; halka: { scale: { x: number } } };
const kartlar = () => (kanca().sahne() as unknown as { madenKartlar: Kart[] }).madenKartlar;
const sepet = () => Object.values(kanca().durum().sepet).reduce((a, b) => a + b, 0);
const yer = () => document.querySelector<HTMLElement>("[data-soru-bandi]")?.dataset.yer;

describe.each([["yatay (sol yarı)", 844, 390], ["dikey", 390, 844]])("👆 karta dokunuş — %s", (_ad, en, boy) => {
  it("uzak kart parlar ve hiçbir şey toplanmaz; seçili kart düğme gibi toplanır", async () => {
    await ciftlikSorusuAc("hasatSoru", en, boy);
    const { dogru } = kanca().hasatSoru()!;
    // Uzak: çocuk doğru kartın doğusunda, sırtı dönük; kart ekranın solunda kalır.
    await kartaGoreDur(dogru, 2.5, -0.2, Math.PI / 2);
    const uzak = kartinYeri(dogru);
    expect(uzak.x, "kart sol yarıda").toBeLessThan(en / 2);
    const boyOnce = kartlar()[dogru].kart.scale.x, halkaOnce = kartlar()[dogru].halka.scale.x;
    await parmak(uzak.x, uzak.y);
    await ilerle(350);
    expect(kartlar()[dogru].kart.scale.x, "dokunulan uzak kart gözle görülür büyür").toBeGreaterThan(boyOnce * 1.2);
    expect(kartlar()[dogru].halka.scale.x, "halkası genişler").toBeGreaterThan(halkaOnce * 1.3);
    expect(kanca().hasatSoru()!.bitti).toBe(false);
    expect(sepet()).toBe(0);
    await ilerle(1200);
    expect(kartlar()[dogru].kart.scale.x, "parlama biter").toBeLessThan(boyOnce * 1.15);
    // Seçili: düğmenin erişiminde ama "önündeki" noktaya uzak; başka hiçbir şey dokunuşu toplamaya çeviremez.
    await kartaGoreDur(dogru, 1.5, -0.7, -Math.PI / 2);
    const secili = kartinYeri(dogru);
    expect(secili.x).toBeLessThan(en / 2);
    expect(kartlar()[dogru].kart.scale.x, "seçilecek kart basmadan önce büyür").toBeGreaterThan(boyOnce * 1.15);
    await parmak(secili.x, secili.y);
    expect(kanca().hasatSoru()?.bitti, "seçili karta dokunuş cevaptır").toBe(true);
    expect(sepet()).toBeGreaterThan(0);
  }, SURE);
});

describe("↔️ yatayda sol yarı", () => {
  it("boş yere kısa dokunuş iş yapmaz; kartın üstünden başlayan sürükleme yürütür, karta dokunuş sayılmaz", async () => {
    await ciftlikSorusuAc("hasatSoru", 844, 390);
    const { dogru } = kanca().hasatSoru()!;
    await kartaGoreDur(dogru, 1.5, -0.7, -Math.PI / 2);
    await parmak(40, 60);
    expect(kanca().hasatSoru()!.bitti, "seçili kart varken bile boş yer toplamaz").toBe(false);
    expect(sepet()).toBe(0);
    const k = kartinYeri(dogru), once = kanca().oyuncu();
    await parmak(k.x, k.y, Array.from({ length: 8 }, (_, i) => ({ x: 0, y: 8 * (i + 1) })));
    expect(kanca().oyuncu().z, "aşağı sürükleyince güneye yürür").toBeGreaterThan(once.z + 0.3);
    expect(kanca().hasatSoru()!.bitti).toBe(false);
    const dur = kanca().oyuncu();
    await ilerle(300);
    expect(kanca().oyuncu().z, "parmak kalkınca durur").toBeCloseTo(dur.z, 1);
  }, SURE);
});

describe("📐 soru bandı kartların karşı tarafında", () => {
  it("çocuk kartların kuzeyine geçince bant karşıya geçer, güneyine dönünce geri gelir", async () => {
    await ciftlikSorusuAc("hasatSoru", 844, 390);
    await kartaGoreDur(0, 0, 1.7, Math.PI);
    expect(yer()).toBe("asil");
    await kartaGoreDur(0, 0, -4, 0);
    expect(yer(), "kartlar ekranın altında: bant üste").toBe("karsi");
    await kartaGoreDur(0, 0, 4, Math.PI);
    expect(yer(), "kartlar ekranın üstünde: bant alta").toBe("asil");
  }, SURE);
});

describe("🎯 düğmenin seçtiği kart ve karta dokunuş", () => {
  const tarla = { bitti: false, tarla: [{ x: 14, z: 18 }, { x: 16, z: 17 }], hucreler: [] };
  const hayvan = { bitti: false, hayvan: [{ id: 5 }, { id: 9 }], hucreler: [] };
  const maden = { bitti: false, hucreler: [120, 44] };
  it("tarlada kare, kümeste hayvan, madende hücre; başka hedef ya da biten soru −1", () => {
    expect(seciliKart({ tur: "kare", x: 16, z: 17 }, tarla)).toBe(1);
    expect(seciliKart({ tur: "kare", x: 15, z: 17 }, tarla)).toBe(-1);
    expect(seciliKart({ tur: "hayvan", id: 9 }, hayvan)).toBe(1);
    expect(seciliKart({ tur: "magara", i: 44 }, maden)).toBe(1);
    expect(seciliKart({ tur: "hayvan", id: 9 }, tarla)).toBe(-1);
    expect(seciliKart({ tur: "kare", x: 16, z: 17 }, { ...tarla, bitti: true })).toBe(-1);
    expect(seciliKart(null, tarla)).toBe(-1);
  });
  it("seçili hayvanın kartı toplar, öteki parlar, kart yoksa null", () => {
    const uzak = { x: 0, z: 0 }, h = { tur: "hayvan", id: 9 };
    expect(kartDokunusu({ n: 1, x: 5, z: 5 }, hayvan, h, uzak)).toBe("topla");
    expect(kartDokunusu({ n: 0, x: 0, z: 0 }, hayvan, h, uzak), "önünde olsa da seçili değil").toBe("parla");
    expect(kartDokunusu({ n: 0, x: 5, z: 5 }, hayvan, null, uzak)).toBe("parla");
    expect(kartDokunusu(null, hayvan, h, uzak)).toBeNull();
  });
  it("karta dokunuş tarla ve kümes sorusundadır; madende dokunuş bakılan taşa vurur", () => {
    expect(kartaDokunulurMu(tarla)).toBe(true);
    expect(kartaDokunulurMu(hayvan)).toBe(true);
    expect(kartaDokunulurMu(maden)).toBe(false);
    expect(kartaDokunulurMu({ ...maden, yaratik: [0, 1] }), "levhalı taşçığın kartına dokunulur").toBe(true);
    expect(kartaDokunulurMu({ ...tarla, bitti: true })).toBe(false);
    expect(kartaDokunulurMu(null)).toBe(false);
  });
});
