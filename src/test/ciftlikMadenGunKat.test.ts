/** 🛗 Madende aynı gün başka kata gidip dönünce kırılanlar yeniden dolmaz (107. tur); yeni günde dolar. */
import { describe, expect, it } from "vitest";
import * as M from "@/pages/games/_ciftlikMantik";
import * as MG from "@/pages/games/_ciftlikMagara";
import type { CiftlikDurum } from "@/pages/games/_ciftlikMantik";

const maden = (gun = 6, enDerin = 15): CiftlikDurum => { const d = M.yeniDurum(); d.gun = gun; d.magara.acik = true; d.magara.enDerin = enDerin; d.xp = 5000; return d; };
const bas = MG.hix(MG.MAGARA.giris.x, MG.MAGARA.giris.z - 1);
/** Girişten yürüyerek varılan kırılabilirler. */
const varilan = (d: CiftlikDurum) => { const k = MG.gunceKat(d)!, y = MG.yurumeAdimlari(k, bas); return k.hucreler.flatMap((c, i) => (MG.kirilirMi(c) && Number.isFinite(MG.tasaAdim(k, y, i)) ? [i] : [])); };
const kir = (d: CiftlikDurum, n: number) => { for (let j = 0; j < n; j++) { const a = varilan(d); if (!a.length) break; MG.hucreKir(d, a[0]); } };
const hucreler = (d: CiftlikDurum) => JSON.stringify(MG.gunceKat(d)!.hucreler);

describe("🛗 aynı gün dönülen kat", () => {
  it("asansörle gidip dönünce kırılan taş, kristal, böcek ve sorulan yıldız aynen kalır; öteki kat kendi hâlinde", () => {
    const d = maden();
    MG.asansorleGit(d, 10);
    kir(d, 12);
    const yildiz = MG.gunceKat(d)!.hucreler.findIndex((c) => c.soru);
    if (yildiz >= 0) MG.soruTasiBitti(d, yildiz);
    d.magara.bocek = [7];
    const on = hucreler(d);
    MG.asansorleGit(d, 5);
    expect(hucreler(d), "ilk gelinen kat taze").toBe(JSON.stringify(MG.katUret(5, d.gun).hucreler));
    kir(d, 6);
    const bes = hucreler(d);
    MG.asansorleGit(d, 10);
    expect(hucreler(d)).toBe(on);
    expect(d.magara.bocek).toEqual([7]);
    MG.magaradanCik(d);
    MG.asansorleGit(d, 5);
    expect(hucreler(d), "dışarı çıkıp girmek de doldurmaz").toBe(bes);
  });

  it("mekik kazanç getirmez: 10-13. katları tüketip asansörle başa dönen çocuk ikinci turda hiçbir şey kıramaz", () => {
    const d = maden();
    const tur = () => { const o = d.sayac.tasKir ?? 0; MG.asansorleGit(d, 10); kir(d, 2000); for (let k = 11; k < 14; k++) { MG.merdivenIn(d); kir(d, 2000); } return (d.sayac.tasKir ?? 0) - o; };
    expect(tur()).toBeGreaterThan(100);
    expect(tur()).toBe(0);
  });

  it("yeni günde bütün katlar yeniden dolu", () => {
    const d = maden();
    for (const k of [10, 5]) { MG.asansorleGit(d, k); kir(d, 10); }
    M.gunuBitir(d, () => 0.99);
    for (const k of [10, 5]) { MG.asansorleGit(d, k); expect(hucreler(d)).toBe(JSON.stringify(MG.katUret(k, d.gun).hucreler)); }
  });

  it("gün başka yoldan değişse de (deneme menüsü) dünün katı geri gelmez", () => {
    const d = maden();
    MG.asansorleGit(d, 10); kir(d, 9);
    MG.asansorleGit(d, 5); kir(d, 3);
    d.gun++;
    for (const k of [5, 10]) {   // önce son kat, sonra saklanan kat: saklanan hâl de dünden kalmamalı
      MG.asansorleGit(d, k); expect(hucreler(d)).toBe(JSON.stringify(MG.katUret(k, d.gun).hucreler)); }
  });

  it("kayıttan dönünce de hatırlar; eski (alansız) ve bozuk kayıt sorunsuz açılır", () => {
    const d = maden();
    MG.asansorleGit(d, 10); kir(d, 9);
    const on = hucreler(d);
    MG.asansorleGit(d, 5); kir(d, 3);
    const oku = (x: unknown) => { const r = M.kayitOku(JSON.stringify(x)); if (r.tur !== "tamam") throw new Error(r.tur); return r.durum; };
    const y = oku(d);
    MG.asansorleGit(y, 10);
    expect(hucreler(y)).toBe(on);
    const eski = structuredClone(d) as CiftlikDurum;
    delete eski.magara.gunKatlar;
    const e = oku(eski);
    expect(e.magara.kirilan).toEqual(d.magara.kirilan);
    MG.asansorleGit(e, 10);
    expect(hucreler(e)).toBe(JSON.stringify(MG.katUret(10, e.gun).hucreler));
    for (const bozuk of [null, 3, "x", [1], { 10: null, "-1": { kirilan: [1] }, 9999: { kirilan: [1] }, 7: { kirilan: ["a", -4, 1e9, 41] } }]) {
      const b = oku({ ...d, magara: { ...d.magara, gunKatlar: bozuk } });
      expect(Object.keys(b.magara.gunKatlar ?? {}).every((k) => k === "7")).toBe(true);
      expect(b.magara.gunKatlar?.[7]?.kirilan ?? [41]).toEqual([41]);
      expect(MG.asansorleGit(b, 10)).toBeTruthy();
    }
  });

  it("yol kapanmaz: 12 gün × 15 kat, kat tüketilip dönülünce bulunan merdiven yerinde, asansör ve merdiven ulaşılır", () => {
    for (let gun = 5; gun < 17; gun++) {
      const d = maden(gun);
      for (let kat = 1; kat <= 15; kat++) {
        MG.magaradanCik(d);
        MG.asansorleGit(d, kat, true);
        kir(d, 2000);
        const once = hucreler(d);
        MG.asansorleGit(d, kat === 5 ? 10 : 5);
        MG.asansorleGit(d, kat, true);
        expect(hucreler(d), `gün ${gun} kat ${kat}`).toBe(once);
        const k = MG.gunceKat(d)!, y = MG.yurumeAdimlari(k, bas);
        const m = k.hucreler.findIndex((c) => c.tur === "merdiven");
        expect(m >= 0 && Number.isFinite(MG.tasaAdim(k, y, m)), `gün ${gun} kat ${kat}: merdiven`).toBe(true);
        const a = k.hucreler.findIndex((c) => c.tur === "asansor");
        if (a >= 0) expect(Number.isFinite(MG.tasaAdim(k, y, a)), `gün ${gun} kat ${kat}: asansör`).toBe(true);
        expect(MG.merdivenIn(d)!.kat).toBe(kat + 1);
      }
    }
  }, 120_000);
});
