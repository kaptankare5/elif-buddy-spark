/** ⬇️ Madende kat geçişi (103. tur): yeni kat karanlıktan açılır; Dipsiz Kuyu'nun son katındaki merdiven susmaz. */
import { afterEach, expect, it, vi } from "vitest";
import { KUYU_SON, MAGARA } from "@/pages/games/_ciftlikMagara";
import type { CiftlikDurum } from "@/pages/games/_ciftlikMantik";
import { ciftligiAc, ciftligiKapat, ilerle, kanca } from "./_ciftlikMontaj";

vi.mock("three", async (asil) => (await import("./_ciftlikMontaj")).sahteUc(await asil()));
afterEach(ciftligiKapat);

type Oyun = {
  sahne: () => { karartma: number };
  magara: () => { kat: { kat: number; hucreler: string[] } | null };
  hedef: () => { tur: string; i?: number } | null;
  durum: () => CiftlikDurum;
  eylem: () => void;
};
const oyun = () => kanca() as unknown as Oyun;
/** Çocuğu kattaki merdivenin yanına, ona bakarak koyar. */
async function merdiveneDur() {
  const i = oyun().magara().kat!.hucreler.indexOf("merdiven"), mx = i % MAGARA.gen, mz = Math.floor(i / MAGARA.gen);
  expect(i, "ilk katlarda merdiven açıktadır").toBeGreaterThanOrEqual(0);
  for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    kanca().git(MAGARA.x0 + mx + dx + 0.5, MAGARA.z0 + mz + dz + 0.5, Math.atan2(-dx, -dz));
    await ilerle(100);
    if (oyun().hedef()?.i === i) break;
  }
  expect(oyun().hedef()).toEqual({ tur: "magara", i });
}
async function katAc() {
  await ciftligiAc("magara1", 844, 390);
  for (let i = 0; i < 40 && !oyun()?.magara?.()?.kat; i++) await ilerle(250);
  await ilerle(1500);
  expect(oyun().magara().kat!.kat).toBe(1);
}

it("ikinci basış indirir; yeni kat siyahtan açılır, perde kalmaz", async () => {
  await katAc();
  await merdiveneDur();
  oyun().eylem();
  await ilerle(1200);
  expect(oyun().magara().kat!.kat, "ilk basış yalnız sorar").toBe(1);
  expect(oyun().sahne().karartma).toBe(0);
  oyun().eylem();
  expect(oyun().magara().kat!.kat).toBe(2);
  expect(oyun().sahne().karartma, "yeni kat karanlık başlar").toBe(1);
  await ilerle(1000);
  expect(oyun().sahne().karartma).toBe(0);
}, 90_000);

it("son katta merdiven 'inmek için bas' demez, dipte olduğunu söyler", async () => {
  await katAc();
  await merdiveneDur();
  oyun().durum().magara.kat = KUYU_SON;
  oyun().eylem();
  await ilerle(100);
  expect(document.body.textContent).toMatch(/Kuyunun dibi|The bottom of the well/);
  await ilerle(1200);
  oyun().eylem();
  await ilerle(100);
  expect(oyun().durum().magara.kat).toBe(KUYU_SON);
}, 90_000);
