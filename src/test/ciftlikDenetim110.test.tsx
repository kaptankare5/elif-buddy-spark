/** 🔎 Bağımsız denetimin bulduğu boşluklar (110. tur): hepsi oyunu kurarak denenir. */
import { act } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CiftlikDurum } from "@/pages/games/_ciftlikMantik";
import { ciftligiAc, ciftligiKapat, ilerle, kanca } from "./_ciftlikMontaj";

vi.mock("three", async (asil) => (await import("./_ciftlikMontaj")).sahteUc(await asil()));
afterEach(ciftligiKapat);

type Kart = { acik: boolean; bitti: boolean } | null;
type Oyun = {
  durum: () => CiftlikDurum; git: (x: number, z: number, yon?: number) => void; eylem: () => void; hedef: () => { tur: string } | null;
  olay: () => { sinema: unknown; bekleten: { pencere: string | null } };
  hasatSoru: () => Kart; olayGec: () => void;
};
const oyun = () => kanca() as unknown as Oyun;
const bildirimler = () => [...document.querySelectorAll(".ciftlik-bildirim")].map((e) => e.textContent ?? "").join(" | ");

describe("📱 Görevler penceresi yatay telefonda", () => {
  it("ayar yığını listeyle birlikte kayar", async () => {
    await ciftligiAc("kilitKurali", 844, 390);
    for (let i = 0; i < 40 && oyun()?.olay?.().bekleten.pencere !== "gorevler"; i++) await ilerle(200);
    expect(oyun().olay().bekleten.pencere).toBe("gorevler");
    const govde = document.querySelector<HTMLElement>("[data-pencere-govde]")!;
    expect(govde.className).toContain("[@media(max-height:460px)]:overflow-y-auto");
    expect(govde.querySelector("[data-karakter-ac]"), "ayar yığını kayan kutunun içinde").toBeTruthy();
  }, 90_000);
});

describe("🌙 gün biterken açık soru", () => {
  it("kartlı soru gün sonunda kapanır: sabah ekranda soru bandı kalmaz", async () => {
    await ciftligiAc("hasatSoru", 844, 390);
    for (let i = 0; i < 80 && !oyun()?.hasatSoru?.()?.acik; i++) await ilerle(200);
    expect(oyun().hasatSoru()).toMatchObject({ acik: true, bitti: false });
    expect(document.querySelector("[data-soru-bandi]")).toBeTruthy();
    const gun = oyun().durum().gun;
    oyun().durum().saat = 0.99999;
    for (let i = 0; i < 40 && oyun().durum().gun === gun; i++) await ilerle(200);
    expect(oyun().durum().gun).toBe(gun + 1);
    expect(oyun().hasatSoru()).toBeNull();
    const kapat = [...document.querySelectorAll("button")].find((b) => /Günaydın|Good morning/.test(b.textContent ?? ""));
    act(() => kapat!.click());
    await ilerle(400);
    expect(document.querySelector("[data-soru-bandi]")).toBeNull();
  }, 90_000);
});

describe("🎬 ara sahnede bildirim", () => {
  it("sahne başlayınca ekrandaki bildirim çekilir, sahne sırasında yenisi çıkmaz; bitince kaybolmadan döner", async () => {
    await ciftligiAc("dostSahne", 844, 390);
    let onceki = "";
    for (let i = 0; i < 100 && !oyun()?.olay?.().sinema; i++) { onceki = bildirimler() || onceki; await ilerle(100); }
    expect(oyun().olay().sinema).toBeTruthy();
    expect(onceki.length, "sahneden önce bildirim vardı").toBeGreaterThan(10);
    await ilerle(50);
    const ilk = onceki.split(" | ").pop()!.slice(0, 20);
    act(() => (kanca() as unknown as { bildir: (m: string) => void }).bildir("sahnede gelen haber"));
    for (let i = 0; i < 5; i++) { expect(document.body.textContent).not.toContain(ilk); expect(document.body.textContent).not.toContain("sahnede gelen haber"); await ilerle(300); }
    act(() => oyun().olayGec());
    await ilerle(200);
    expect(bildirimler()).toContain(ilk);
    expect(bildirimler()).toContain("sahnede gelen haber");
    await ilerle(3200);
    expect(bildirimler()).not.toContain(ilk);
  }, 90_000);
});
