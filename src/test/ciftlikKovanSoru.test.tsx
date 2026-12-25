/** 🍯 Kovanda soru (106. tur; ana plan §9.6/6): oyunu kurarak dener. */
import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KOVAN_SLOTLARI } from "@/pages/games/_ciftlikHarita";
import { hasatBonusu } from "@/pages/games/_ciftlikHasatSoru";
import type { CiftlikDurum } from "@/pages/games/_ciftlikMantik";
import { recordGameAnswer } from "@/lib/gameProgress";
import { ciftligiAc, ciftligiKapat, ilerle, kanca, parmak } from "./_ciftlikMontaj";

const tempo = vi.hoisted(() => ({ izin: true }));
vi.mock("three", async (asil) => (await import("./_ciftlikMontaj")).sahteUc(await asil()));
vi.mock("@/lib/gameProgress", async (asil) => ({ ...(await asil<typeof import("@/lib/gameProgress")>()), recordGameAnswer: vi.fn() }));
vi.mock("@/lib/soruTemposu", async (asil) => ({ ...(await asil<typeof import("@/lib/soruTemposu")>()), soruIzni: () => tempo.izin }));
beforeEach(() => { tempo.izin = true; vi.mocked(recordGameAnswer).mockClear(); });
afterEach(ciftligiKapat);

type Soru = { kovan: Array<{ id: number }>; dogru: number; acik: boolean; bitti: boolean };
type Oyun = { durum: () => CiftlikDurum; git: (x: number, z: number, yon: number) => void; eylem: () => void; hedef: () => { tur: string; i?: number } | null; kovanSoru: () => Soru | null };
const oyun = () => kanca() as unknown as Oyun;
const bal = () => oyun().durum().sepet.bal ?? 0;
/** i. kovanın güneyinde dur, ona bak. */
const kovana = async (i: number) => { oyun().git(KOVAN_SLOTLARI[i].x + 0.5, KOVAN_SLOTLARI[i].z + 1.55, Math.PI); await ilerle(150); expect(oyun().hedef()).toMatchObject({ tur: "kovan", i }); };
const al = async () => { act(() => oyun().eylem()); await ilerle(100); };
const soruBekle = async (ms = 6000) => { for (let t = 0; t < ms && !oyun()?.kovanSoru?.(); t += 100) await ilerle(100); return oyun().kovanSoru(); };
const acil = async () => { for (let i = 0; i < 80 && !oyun().kovanSoru()?.acik; i++) await ilerle(200); expect(oyun().kovanSoru()?.acik).toBe(true); return oyun().kovanSoru()!; };

describe("🍯 kovan sorusu", () => {
  it("ses bitmeden kartlı kovandan bal alınmaz; doğru kovan fazladan bal verir ve cevap yazılır", async () => {
    await ciftligiAc("kovanSoru", 844, 390);
    const q = (await soruBekle())!;
    expect(q.kovan.length).toBeGreaterThanOrEqual(2);
    if (!q.acik) {
      await kovana(q.kovan[q.dogru].id);
      await al();
      expect(bal(), "ses çalarken alınmaz").toBe(0);
    }
    await acil();
    await kovana(q.kovan[q.dogru].id);
    await al();
    expect(bal()).toBe(1 + hasatBonusu(false));
    expect(recordGameAnswer).toHaveBeenCalledTimes(1);
    expect(vi.mocked(recordGameAnswer).mock.calls[0][1]).toBe(true);
    await ilerle(2500);
    expect(oyun().kovanSoru(), "soru kapanır").toBeNull();
  }, 90_000);

  it("yanlış kovan: normal bal (ceza yok), yanlış yazılır; kartsız kovan cevap sayılmaz", async () => {
    await ciftligiAc("kovanSoru", 390, 844);
    await soruBekle();
    const q = await acil(), kartsiz = KOVAN_SLOTLARI.findIndex((_s, i) => !q.kovan.some((k) => k.id === i));
    await kovana(kartsiz);
    await al();
    expect(bal()).toBe(1);
    expect(recordGameAnswer).not.toHaveBeenCalled();
    expect(oyun().kovanSoru()).toMatchObject({ bitti: false });
    await kovana(q.kovan[q.dogru === 0 ? 1 : 0].id);
    await al();
    expect(bal()).toBe(2);
    expect(vi.mocked(recordGameAnswer).mock.calls.map((c) => c[1])).toEqual([false]);
  }, 90_000);

  it("uzaktaki doğru karta dokunmak bal almaz, önündeki doğru karta dokunmak alır", async () => {
    await ciftligiAc("kovanSoru", 844, 390);
    await soruBekle();
    const q = await acil();
    const kart = () => { const k = kanca().sahne().soruKartiKutulari()[q.dogru]; return { x: (k.x0 + k.x1) / 2, y: (k.y0 + k.y1) / 2 }; };
    await kovana(q.kovan[q.dogru === 0 ? 1 : 0].id);
    await ilerle(1600);
    await parmak(kart().x, kart().y);
    expect(bal()).toBe(0);
    expect(oyun().kovanSoru()).toMatchObject({ bitti: false });
    await kovana(q.kovan[q.dogru].id);
    await ilerle(1600);
    await parmak(kart().x, kart().y);
    expect(bal()).toBe(1 + hasatBonusu(false));
  }, 90_000);

  const kendiliginden = async (kovan: number[]) => ciftligiAc("kovanSoru", 844, 390, (d, adim) => {
    delete adim.kovanSoru;
    d.kovanlar = Object.fromEntries(kovan.map((i) => [String(i), { gun: 3, hazir: true }]));
  });
  it("yoldan geçerken gelmez; çocuk bir kovandan bal alınca gelir", async () => {
    await kendiliginden([0, 1, 2, 3]);
    expect(await soruBekle(9000)).toBeNull();
    await kovana(2);
    await al();
    expect(bal()).toBe(1);
    expect(await soruBekle(2000)).toBeTruthy();
  }, 90_000);
  it("tempo izin vermezse ya da başka hazır kovan ikiden azsa soru yok, bal normal", async () => {
    tempo.izin = false;
    await kendiliginden([0, 1, 2, 3]);
    await ilerle(6000);
    await kovana(2); await al();
    expect(await soruBekle(2000)).toBeNull();
    await kovana(3); await al();
    expect(bal()).toBe(2);
    ciftligiKapat();
    tempo.izin = true;
    await kendiliginden([0, 1]);
    await ilerle(6000);
    await kovana(0); await al();
    expect(await soruBekle(2000)).toBeNull();
    expect(bal()).toBe(1);
  }, 90_000);
  it("cevapsız soru süre dolunca kapanır, yazılmaz", async () => {
    await ciftligiAc("kovanSoru", 844, 390);
    await soruBekle();
    await acil();
    for (let i = 0; i < 60 && oyun().kovanSoru(); i++) await ilerle(1000);
    expect(oyun().kovanSoru()).toBeNull();
    expect(recordGameAnswer).not.toHaveBeenCalled();
  }, 90_000);
});
