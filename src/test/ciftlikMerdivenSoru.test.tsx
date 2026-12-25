/** 🪜 Kattan ayrılırken (merdiven, asansör, çıkış) açık maden sorusu sessizce silinmez (105. ve 110. tur). Oyunu kurarak dener. */
import { act } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { MAGARA, hix, hucreYurunur, hxz, katUret, tascikKatiMi } from "@/pages/games/_ciftlikMagara";
import { kostebekYerleri } from "@/pages/games/_ciftlikKostebek";
import type { CiftlikDurum } from "@/pages/games/_ciftlikMantik";
import { ciftligiAc, ciftligiKapat, ilerle, kanca } from "./_ciftlikMontaj";

vi.mock("three", async (asil) => (await import("./_ciftlikMontaj")).sahteUc(await asil()));
afterEach(ciftligiKapat);

interface Yer { kat: number; gun: number; yildiz: number; yildizYani: number; merdiven: number; merdivenYani: number }
type Oyun = {
  durum: () => CiftlikDurum; git: (x: number, z: number, yon: number) => void; eylem: () => void; hedef: () => { tur: string; i?: number } | null;
  maden: () => { acik: boolean; bitti: boolean; hucreler: number[]; dogruI: number; yaratik: number[] | null } | null;
  dovusZorla: () => void; onSalon: () => boolean; olay: () => { bekleten: { pencere: string | null } };
  magara: () => { kat: { kat: number; hucreler: string[] } };
};
const oyun = () => kanca() as unknown as Oyun;
/** Merdiveni, sorulu taşın en çok üç adım ötesinde olan ilk gerçek kat (4 kat × 60 gün taranır). */
function yerBul(): Yer {
  for (let gun = 1; gun <= 60; gun++) for (let kat = 1; kat <= 4; kat++) {
    const k = katUret(kat, gun), m = k.hucreler.findIndex((c) => c.tur === "merdiven");
    if (m < 0) continue;
    const komsu = (i: number) => { const { x, z } = hxz(i); return ([[0, 1], [0, -1], [1, 0], [-1, 0]] as const).map(([a, b]) => hix(x + a, z + b)).find((j) => hucreYurunur(k.hucreler[j])); };
    const mk = komsu(m), mm = hxz(m);
    if (mk === undefined) continue;
    for (let i = 0; i < k.hucreler.length; i++) {
      if (k.hucreler[i].tur !== "tas" || !k.hucreler[i].soru) continue;
      const p = hxz(i), yk = komsu(i);
      if (yk === undefined || Math.hypot(p.x - mm.x, p.z - mm.z) > 3) continue;
      // 🐾 Köstebek yuvaları merdivenin önünden uzakta: merdivene gelen çocuk yanlışlıkla bir köstebeğe varmış olmasın.
      const y = hxz(yk), m0 = hxz(mk), yuva = kostebekYerleri(k, y.x + 0.5, y.z + 0.5, i, 3, () => 0.5);
      if (yuva.length < 2 || yuva.some((j) => { const q = hxz(j); return Math.hypot(q.x - m0.x, q.z - m0.z) < 1.5; })) continue;
      return { kat, gun, yildiz: i, yildizYani: yk, merdiven: m, merdivenYani: mk };
    }
  }
  throw new Error("merdiveni sorunun dibinde olan kat yok");
}
/** `i` hücresinde dur, `j` hücresine bak. */
const dur = (i: number, j: number) => { const a = hxz(i), b = hxz(j); oyun().git(MAGARA.x0 + a.x + 0.5, MAGARA.z0 + a.z + 0.5, Math.atan2(b.x - a.x, b.z - a.z)); };
const bas = async (ms = 50) => { act(() => oyun().eylem()); await ilerle(ms); };

describe("🪜 sorunun dibindeki merdiven", () => {
  let y: Yer;
  beforeAll(() => { y = yerBul(); });
  const soruyuAc = async () => {
    await ciftligiAc("madenPatlama", 844, 390, (d, adim) => { d.gun = y.gun; d.enerji.deger = 999; d.magara.enDerin = 5; adim.magaraKat = y.kat; delete adim.madenSoru; });
    for (let i = 0; i < 60 && oyun()?.magara?.().kat?.kat !== y.kat; i++) await ilerle(200);
    await ilerle(800);
    dur(y.yildizYani, y.yildiz);
    // Yuvalar `yerBul`daki sırayla seçilsin.
    const rastgele = vi.spyOn(Math, "random").mockReturnValue(0.5);
    act(() => oyun().eylem());
    rastgele.mockRestore();
    await ilerle(50);
    expect(oyun().maden(), "soru kuruldu").toBeTruthy();
  };
  const merdivende = async () => { dur(y.merdivenYani, y.merdiven); await ilerle(100); expect(oyun().hedef()).toMatchObject({ tur: "magara", i: y.merdiven }); };

  it("soru açıkken inilmez: doğru köstebek gösterilip kazar, sonra merdiven iner", async () => {
    await soruyuAc();
    for (let i = 0; i < 60 && !oyun().maden()?.acik; i++) await ilerle(200);
    const q = oyun().maden()!;
    expect(q.acik).toBe(true);
    await merdivende();
    await bas(1000);                                        // "inmek için bir daha bas"
    expect(oyun().maden(), "ilk basış yalnız sorar, soru sürer").toMatchObject({ bitti: false });
    await bas();
    expect(oyun().magara().kat.kat, "soru görünür biçimde kapanmadan inilmez").toBe(y.kat);
    expect(oyun().maden(), "soru sessizce silinmez").toMatchObject({ bitti: true });
    await bas(300);                                         // kapanırken art arda basış da indirmez
    expect(oyun().magara().kat.kat).toBe(y.kat);
    await ilerle(2600);
    expect(oyun().maden()).toBeNull();
    expect(oyun().magara().kat.hucreler[y.yildiz], "köstebek yıldızlı taşı kazdı").not.toBe("tas");
    await merdivende();
    for (let i = 0; i < 3 && oyun().magara().kat.kat === y.kat; i++) await bas(1000);
    expect(oyun().magara().kat.kat, "merdiven kilitli kalmaz").toBe(y.kat + 1);
  }, 90_000);

  it("ses çalarken inilmez, soru ses bitince açılır", async () => {
    await soruyuAc();
    expect(oyun().maden()!.acik).toBe(false);
    await merdivende();
    await bas(950);
    if (!oyun().maden()!.acik) {
      await bas();
      expect(oyun().magara().kat.kat).toBe(y.kat);
      expect(oyun().maden()).toMatchObject({ bitti: false });
    }
    for (let i = 0; i < 60 && !oyun().maden()?.acik; i++) await ilerle(200);
    expect(oyun().maden()!.acik).toBe(true);
  }, 90_000);

  it("yaratıklı soruda da: basış soruyu gösterip kapatır, sonraki basış iner", async () => {
    let gun = 0, m = -1, mk: number | undefined;
    for (let g = 2; g < 60 && mk === undefined; g++) {
      const k = katUret(7, g);
      m = k.hucreler.findIndex((c) => c.tur === "merdiven"); gun = g;
      if (m >= 0) { const { x, z } = hxz(m); mk = ([[0, 1], [0, -1], [1, 0], [-1, 0]] as const).map(([a, b]) => hix(x + a, z + b)).find((j) => hucreYurunur(k.hucreler[j])); }
    }
    await ciftligiAc("magaraArena", 844, 390, (d) => { d.gun = gun; });
    for (let i = 0; i < 60 && oyun()?.magara?.().kat?.kat !== 7; i++) await ilerle(200);
    for (let i = 0; i < 80 && !oyun().maden(); i++) { act(() => oyun().dovusZorla()); await ilerle(250); }
    expect(oyun().maden()?.yaratik?.length).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < 60 && !oyun().maden()?.acik; i++) await ilerle(100);
    expect(oyun().maden()).toMatchObject({ acik: true, bitti: false });
    const git = async () => { dur(mk!, m); await ilerle(50); };
    await git(); await bas(950);
    await git(); await bas();
    expect(oyun().magara().kat.kat).toBe(7);
    expect(oyun().maden(), "sessizce silinmez").toMatchObject({ bitti: true });
    await ilerle(2200);
    expect(oyun().maden()?.bitti ?? null).not.toBe(true);
    for (let i = 0; i < 6 && oyun().magara().kat.kat === 7; i++) { await git(); await bas(1000); }
    expect(oyun().magara().kat.kat).toBe(8);
  }, 90_000);

  it("asansörlü katlarda soru zaten çıkmaz: sorulacak taş ve gezen yaratık yok (60 gün)", () => {
    let n = 0;
    for (let gun = 1; gun <= 60; gun++) for (let kat = 5; kat <= 60; kat += 5) {
      const h = katUret(kat, gun).hucreler;
      if (!h.some((c) => c.tur === "asansor")) continue;
      n++;
      expect(h.some((c) => c.tur === "tas"), `gün ${gun} kat ${kat}`).toBe(false);
      expect(tascikKatiMi(kat)).toBe(false);
    }
    expect(n).toBeGreaterThan(500);
  });

  it("madenden çıkarken: soru görünür kapanana dek eşikte beklenir, sonra çıkılır", async () => {
    await soruyuAc();
    for (let i = 0; i < 60 && !oyun().maden()?.acik; i++) await ilerle(200);
    oyun().git(MAGARA.x0 + MAGARA.giris.x + 0.5, MAGARA.z0 + MAGARA.der + 0.38, 0);
    await ilerle(60);
    expect(oyun().onSalon()).toBe(false);
    expect(oyun().maden(), "soru sessizce silinmez").toMatchObject({ bitti: true });
    await ilerle(1000);
    expect(oyun().onSalon(), "doğrusu gösterilirken içeride").toBe(false);
    await ilerle(2000);
    expect(oyun().maden()).toBeNull();
    expect(oyun().onSalon(), "kapanınca kendiliğinden çıkar").toBe(true);
  }, 90_000);

  it("kuyunun dibinde her basış konuşur (ikincisi de)", async () => {
    let gun = 2;
    while (katUret(200, gun).hucreler.findIndex((c) => c.tur === "merdiven") < 0) gun++;
    const k = katUret(200, gun), m = k.hucreler.findIndex((c) => c.tur === "merdiven"), { x, z } = hxz(m);
    const mk = ([[0, 1], [0, -1], [1, 0], [-1, 0]] as const).map(([a, b]) => hix(x + a, z + b)).find((j) => hucreYurunur(k.hucreler[j]))!;
    await ciftligiAc("kuyu", 844, 390, (d, adim) => { d.gun = gun; d.magara.enDerin = 200; d.magara.kalbi = true; adim.magaraKat = 200; });
    for (let i = 0; i < 60 && oyun()?.magara?.().kat?.kat !== 200; i++) await ilerle(200);
    await ilerle(3500);
    const yazi = () => /Kuyunun dibi|bottom of the well/i.test([...document.querySelectorAll(".ciftlik-bildirim")].map((e) => e.textContent).join(" "));
    dur(mk, m); await bas(3200);                            // senaryonun birikmiş görev bildirimleri çıkıp gitsin
    for (let n = 1; n <= 3; n++) {
      dur(mk, m);
      await bas(100);
      expect(yazi(), `${n}. basış`).toBe(true);
      await ilerle(3200);
      expect(yazi()).toBe(false);
    }
  }, 90_000);

  it("soru yokken merdiven eskisi gibi iki basışta iner", async () => {
    await ciftligiAc("madenPatlama", 844, 390, (d, adim) => { d.gun = y.gun; d.magara.enDerin = 5; adim.magaraKat = y.kat; delete adim.madenSoru; });
    for (let i = 0; i < 60 && oyun()?.magara?.().kat?.kat !== y.kat; i++) await ilerle(200);
    await ilerle(800);
    await merdivende();
    await bas(1000);
    expect(oyun().magara().kat.kat).toBe(y.kat);
    await bas();
    expect(oyun().magara().kat.kat).toBe(y.kat + 1);
  }, 90_000);
});
