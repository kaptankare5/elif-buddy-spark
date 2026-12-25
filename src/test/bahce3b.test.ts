import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { ADA, HUCRE, HUCRE_N, cicekHucreleri } from "@/pages/_bahce3b";
import { getAllTopics } from "@/data/subjects";
import {
  AGAC_YERI, ALAN, ODULLER, acikEsyalar, duzenOku, duzenUygula, duzenYaz, izKutusu, siradakiOdul, yerUygun,
} from "@/lib/bahceDuzen";

/**
 * 🌳 3B HARF BAHÇEM (kullanıcı, 4 Aralık 2026): "Minecraft gibi 3B olsun, içinde gezebilelim."
 * 🕌 ÖDÜLLER (8 Aralık 2026): "Ödüllerden biri cami olsun; bank, ağaç, taşlı yol… yerlerini değiştirebilsin,
 * ama hiç uğraşmak istemiyorsa da güzel yerleşsin."
 * Sahne yalnız GÖSTERİR; hangi öğenin çiçek, hangi ödülün açık olduğu SRS'ten türetilir.
 */
describe("3B Harf Bahçem", () => {
  const tohum = (n: number) => Array.from({ length: n }, (_, i) => (Math.sin(i * 12.9898) * 43758.5453) % 1);
  const toplam = getAllTopics().filter((t) => !t.noPractice).reduce((a, t) => a + t.items.length, 0);
  const hepsi = () => acikEsyalar({ mastered: 9999, trees: AGAC_YERI.map((_, konu) => ({ hue: 0, seed: konu / 10, konu })) });

  it("her alıştırmalı öğeye ayrı bir çiçek yeri var — bütün ödüller açıkken bile", () => {
    const yer = cicekHucreleri(tohum(toplam), hepsi().map(izKutusu));
    expect(new Set(yer.map((y) => `${y.x}|${y.z}`)).size).toBe(toplam);
  });

  it("çiçekler çitin içinde kalır, ortadaki alan Mim'e ayrılır, eşyaların altında çiçek bitmez", () => {
    const izler = hepsi().map(izKutusu);
    for (const y of cicekHucreleri(tohum(toplam), izler)) {
      expect(Math.abs(y.x)).toBeLessThan(ADA - 1);
      expect(Math.abs(y.z)).toBeLessThan(ADA - 1);
      expect(Math.abs(y.x) < HUCRE * 2 && Math.abs(y.z) < HUCRE * 2).toBe(false);
      expect(izler.some((k) => y.x > k.x0 && y.x < k.x1 && y.z > k.z0 && y.z < k.z1)).toBe(false);
    }
    expect(HUCRE_N * HUCRE * 0.5).toBeLessThan(ADA - 1);
  });

  it("aynı öğe her açılışta aynı yerde çıkar", () => {
    expect(cicekHucreleri(tohum(50))).toEqual(cicekHucreleri(tohum(50)));
  });

  it("sahne ilerlemeye yazmaz (yalnız gösterir)", () => {
    const kod = readFileSync("src/pages/_bahce3b.ts", "utf8").replace(/\/\/.*$/gm, "");
    expect(kod).not.toMatch(/localStorage|recordSrsAnswer|setItem/);
  });
});

describe("Bahçe ödülleri ve düzen", () => {
  beforeEach(() => localStorage.clear());
  const hepsi = () => acikEsyalar({ mastered: 9999, trees: AGAC_YERI.map((_, konu) => ({ hue: 0, seed: konu / 10, konu })) });

  it("cami ödüller arasında; merdiven artan eşikli ve kimlikler tekil", () => {
    expect(ODULLER.some((o) => o.esyalar.some((e) => e.tur === "cami"))).toBe(true);
    const esik = ODULLER.map((o) => o.esik);
    expect([...esik].sort((a, b) => a - b)).toEqual(esik);
    const id = hepsi().map((e) => e.id);
    expect(new Set(id).size).toBe(id.length);
  });

  it("hiç dokunmayan çocuğun düzeni çakışmasız: her eşya varsayılan yerinde durabiliyor", () => {
    const liste = hepsi();
    for (const e of liste) expect(yerUygun(e, liste), e.id).toBe(true);
    expect(duzenUygula(liste, {})).toEqual(liste);
  });

  it("ödüller ustalıkla açılır, sıradaki ödüle kalan sayı doğru", () => {
    expect(acikEsyalar({ mastered: 0, trees: [] })).toHaveLength(0);
    expect(acikEsyalar({ mastered: 28, trees: [] }).some((e) => e.tur === "cami")).toBe(true);
    expect(acikEsyalar({ mastered: 27, trees: [] }).some((e) => e.tur === "cami")).toBe(false);
    expect(siradakiOdul(25)).toMatchObject({ ad: "Cami", kalan: 3 });
  });

  it("taşınan eşya kaydedilir ve geri okunur; çakışan kayıt varsayılana döner", () => {
    const liste = hepsi();
    duzenYaz({ "bank-1": { x: -8, z: -3, don: 0 } });
    const uygulanan = duzenUygula(liste, duzenOku());
    expect(uygulanan.find((e) => e.id === "bank-1")).toMatchObject({ x: -8, z: -3, don: 0 });
    // Bankı caminin içine koyan (bozuk/eski) kayıt: eşya varsayılan yerine döner.
    const bozuk = duzenUygula(liste, { "bank-1": { x: 0, z: 11, don: 0 } });
    const ilk = liste.find((e) => e.id === "bank-1")!;
    expect(bozuk.find((e) => e.id === "bank-1")).toMatchObject({ x: ilk.x, z: ilk.z });
  });

  it("eşya adacığın dışına ve Mim'in ortasına konamaz; katı eşyalar iç içe giremez", () => {
    const liste = hepsi();
    const bank = liste.find((e) => e.id === "bank-1")!;
    expect(yerUygun({ ...bank, x: ALAN + 1 }, liste)).toBe(false);
    expect(yerUygun({ ...bank, x: 0, z: 0 }, liste)).toBe(false);
    const sadirvan = liste.find((e) => e.id === "sadirvan")!;
    expect(yerUygun({ ...bank, x: sadirvan.x, z: sadirvan.z }, liste)).toBe(false);
    // Düz eşya (yol) her şeyin altına girebilir: bank kaldırımın üstünde durur.
    const yol = liste.find((e) => e.id === "yol-1")!;
    expect(yerUygun({ ...yol, x: sadirvan.x, z: sadirvan.z }, liste)).toBe(true);
  });
});

describe("Mim'in kutuları", () => {
  // İki kutunun aynı yöne bakan yüzü aynı hizada ve üst üsteyse ekran kartı hangisini çizeceğini bilemez: titrer.
  it("aynı hizada üst üste binen iki yüz yok (saç ve alın titriyordu)", () => {
    const k = readFileSync("src/pages/_bahce3b.ts", "utf8"), blok = k.slice(k.indexOf("// ---- Mim ("), k.indexOf("const golgeMat"));
    const kutular = [...blok.matchAll(/parca\((0x[0-9a-f]+), ([^)]*)\)/g)].map((m) => m[2].split(",").map((x) => x.trim())).filter((x) => x.length === 6).map((x) => x.map(Number));
    expect(kutular.length).toBeGreaterThan(8);
    const ust: string[] = [];
    kutular.forEach((a, i) => kutular.slice(i + 1).forEach((b) => [0, 1, 2].forEach((e) => [-1, 1].forEach((y) => {
      const hiza = Math.abs((a[3 + e] + (y * a[e]) / 2) - (b[3 + e] + (y * b[e]) / 2)) < 0.008;
      const ortak = [0, 1, 2].filter((q) => q !== e).every((q) => Math.min(a[3 + q] + a[q] / 2, b[3 + q] + b[q] / 2) - Math.max(a[3 + q] - a[q] / 2, b[3 + q] - b[q] / 2) > 0.01);
      if (hiza && ortak) ust.push(`${a.join()} | ${b.join()} eksen ${e} yön ${y}`);
    }))));
    expect(ust).toEqual([]);
  });
});
