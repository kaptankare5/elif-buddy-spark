/** 🎬 Ara sahnede ekran sahnenindir (104. tur): göstergeler, tabelalar ve hedef çerçevesi gizlenir; bitince geri gelir. Oyunu kurarak dener. */
import { act } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Sprite, SpriteMaterial } from "three";
import type { CiftlikDurum } from "@/pages/games/_ciftlikMantik";
import { NOKTALAR } from "@/pages/games/_ciftlikHarita";
import { ciftligiAc, ciftligiKapat, ilerle, kanca } from "./_ciftlikMontaj";

vi.mock("three", async (asil) => (await import("./_ciftlikMontaj")).sahteUc(await asil()));
afterEach(ciftligiKapat);

type Oyun = {
  durum: () => CiftlikDurum; yenile: () => void; olayDokun: () => void; olayGec: () => void;
  olay: () => { sinema: unknown };
  sahne: () => { koyTabelaKutulari: () => Array<{ opaklik: number }>; levhalar: () => Sprite[]; hedefGoster: (x: number | null) => void };
};
const oyun = () => kanca() as unknown as Oyun;
const gosterge = () => document.querySelector<HTMLElement>("[data-hud-ust]")!.style.visibility;
const tabela = () => oyun().sahne().koyTabelaKutulari().map((t) => t.opaklik);
const levha = () => oyun().sahne().levhalar().map((s) => (s.material as SpriteMaterial).opacity);
const sahneBekle = async () => { for (let i = 0; i < 80 && !oyun()?.olay?.().sinema; i++) await ilerle(200); expect(oyun().olay().sinema, "sahne başladı").toBeTruthy(); };

describe("🎬 ara sahnede gösterge ve tabela yok", () => {
  for (const [en, boy] of [[844, 390], [390, 844]] as const) it(`köye ilk giriş ${en}×${boy}: sahne boyunca gizli, bitince geri gelir`, async () => {
    await ciftligiAc("koyGiris", en, boy);
    await sahneBekle();
    await ilerle(700);
    expect(tabela().length).toBeGreaterThan(5);
    for (let i = 0; i < 40 && oyun().olay().sinema; i++) {
      expect(gosterge()).toBe("hidden");
      expect(Math.max(...tabela())).toBe(0);
      await ilerle(700);
      if (oyun().olay().sinema) act(() => oyun().olayDokun());
      await ilerle(16);
    }
    expect(oyun().olay().sinema).toBeNull();
    await ilerle(1200);
    expect(gosterge()).not.toBe("hidden");
    expect(Math.min(...tabela())).toBe(1);
  }, 90_000);

  it("çiftlikte dost sahnesi: yapımın '🔨 2' levhası da gizlenir, bitince geri gelir", async () => {
    await ciftligiAc("binaYapim", 844, 390);
    await ilerle(2500);
    expect(levha().length).toBeGreaterThan(0);
    expect(Math.min(...levha())).toBe(1);
    const d = oyun().durum();
    d.gorulenSahne.push("dost:pofu:3");
    d.pitir.pofu.durum = "dost"; d.pitir.pofu.kalp = 7;
    // Çocuk satış sandığının önünde: hedef çerçevesi sahneden önce var, sahnede yok.
    const cerceve = vi.spyOn(oyun().sahne(), "hedefGoster"), cerceveVar = () => cerceve.mock.lastCall![0] !== null;
    kanca().git(NOKTALAR.sandik.x + 0.5, NOKTALAR.sandik.z + 1.5, Math.PI);
    await ilerle(100);
    expect(cerceveVar(), "sahneden önce çerçeve var").toBe(true);
    act(() => oyun().yenile());
    await sahneBekle();
    await ilerle(700);
    expect(gosterge()).toBe("hidden");
    expect(Math.max(...levha())).toBe(0);
    expect(cerceveVar(), "sahnede hedef çerçevesi yok").toBe(false);
    act(() => oyun().olayGec());
    await ilerle(1200);
    expect(gosterge()).not.toBe("hidden");
    expect(Math.min(...levha())).toBe(1);
  }, 90_000);
});
