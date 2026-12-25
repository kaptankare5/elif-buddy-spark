/** 📐 Soru bandının yeri: bant ekranda görünen kartları örtmez, titremez, sağdaki HUD sütununa binmez. */
import { describe, expect, it } from "vitest";
import { BANT_YERI, bantBedeli, bantKaymasi, bantYeriSec, ortulenPay, type BantYeri } from "@/pages/games/_ciftlikBantYeri";

const kutu = (x: number, y: number, r: number) => ({ x0: x - r, y0: y - r, x1: x + r, y1: y + r });
// 740×360 yatay telefon (tarayıcıda ölçülen yerler).
const EN = 740, BOY = 360, ASIL = { x0: 191, y0: 236, x1: 548, y1: 300 }, KARSI = { x0: 191, y0: 44, x1: 548, y1: 108 };
const bedel = (kartlar: ReturnType<typeof kutu>[]) => ({ asil: bantBedeli(ASIL, kartlar, null, EN, BOY), karsi: bantBedeli(KARSI, kartlar, null, EN, BOY) });

describe("📐 soru bandının yeri", () => {
  it("örtülen pay: tam altında 1, dışında 0; ekranın dışındaki parça sayılmaz", () => {
    expect(ortulenPay(kutu(370, 268, 20), ASIL, EN, BOY)).toBe(1);
    expect(ortulenPay(kutu(370, 180, 20), ASIL, EN, BOY)).toBe(0);
    expect(ortulenPay(kutu(370, 236, 20), ASIL, EN, BOY)).toBeCloseTo(0.5);
    expect(ortulenPay(kutu(370, 380, 25), { ...ASIL, y0: 330, y1: 400 }, EN, BOY), "ekranın altında kalan parça").toBeCloseTo(0.1);
  });
  it("yeni soru: kartlar üstteyse asıl yer (alt), kartlar alttaysa karşı taraf; eşitlikte asıl", () => {
    expect(bantYeriSec(null, bedel([kutu(330, 90, 26), kutu(400, 140, 26)]), 0)).toBe("asil");
    expect(bantYeriSec(null, bedel([kutu(370, 250, 26), kutu(433, 210, 26)]), 0)).toBe("karsi");
    expect(bantYeriSec(null, bedel([]), 0)).toBe("asil");
  });
  it("iki yer de örtüyorsa en az örten seçilir", () => {
    const uc = bedel([kutu(300, 76, 20), kutu(370, 260, 20), kutu(440, 260, 20)]);
    expect(bantYeriSec(null, uc, 0)).toBe("karsi");
    expect(bantYeriSec("asil", uc, 5000)).toBe("karsi");
  });
  it("örtmediği sürece yerinde kalır; yer değiştirdikten sonra bekler; iki yer de örtüyorken gidip gelmez", () => {
    const temiz = bedel([kutu(370, 180, 26)]);
    expect(bantYeriSec("karsi", temiz, 60_000), "asıl yere kendiliğinden dönmez").toBe("karsi");
    const alt = bedel([kutu(370, 260, 26)]);
    expect(bantYeriSec("asil", alt, BANT_YERI.bekleMs - 1)).toBe("asil");
    expect(bantYeriSec("asil", alt, BANT_YERI.bekleMs)).toBe("karsi");
    for (const y of ["asil", "karsi"] as BantYeri[]) expect(bantYeriSec(y, { asil: 0.5, karsi: 0.45 }, 60_000)).toBe(y);
  });
  it("30 sn boyunca sınırda ileri geri yürüyen çocukta bant en çok bir kez yer değiştirir", () => {
    let yer: BantYeri = "asil", son = 0, degisme = 0;
    for (let t = 0; t < 30_000; t += 200) {
      const y = 215 + 30 * Math.sin(t / 160);
      const yeni = bantYeriSec(yer, bedel([kutu(370, y, 26), kutu(430, y - 40, 26)]), t - son);
      if (yeni !== yer) { yer = yeni; son = t; degisme++; }
    }
    expect(degisme).toBe(1);
  });
  it("çocuğu örtmek de bedeldir ama karttan hafiftir", () => {
    expect(bantBedeli(ASIL, [], kutu(370, 268, 14), EN, BOY)).toBeCloseTo(BANT_YERI.cocuk);
    expect(BANT_YERI.cocuk).toBeLessThan(1);
  });
  it("sağdaki HUD sütununa değen bant sola kayar, soldan taşmaz; değmiyorsa kıpırdamaz", () => {
    const sag = { x0: 452, y0: 6, x1: 563, y1: 120 };
    const bant = { x0: 90, y0: 44, x1: 477, y1: 108 };
    const k = bantKaymasi(bant, sag);
    expect(bant.x1 + k).toBeLessThan(sag.x0);
    expect(bant.x0 + bantKaymasi({ ...bant, x1: 560 }, sag)).toBeGreaterThanOrEqual(0);
    expect(bantKaymasi({ ...bant, y0: 196, y1: 260 }, sag)).toBe(0);
    expect(bantKaymasi({ x0: 191, y0: 44, x1: 440, y1: 108 }, sag)).toBe(0);
    expect(bantKaymasi(bant, null)).toBe(0);
  });
});
