/** 📬 Kartlı soru açıkken bildirim bekler, kaybolmaz, yığılmaz; elma sorusunun bandı da kartlara göre yer seçer; metinler "harf" der. */
import { act } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EKRANDA, siradanAl, sirayaKoy, type BekleyenBildirim } from "@/pages/games/_ciftlikBildirim";
import { ortulenPay } from "@/pages/games/_ciftlikBantYeri";
import { DEFTER } from "@/pages/games/_ciftlikMantik";
import { urunKelimesi } from "@/pages/games/_ciftlikSoru";
import { denemeSenaryosu, GUNCELLEMELER } from "@/pages/games/_ciftlikDeneme";
import { ciftligiAc, ciftligiKapat, ciftlikSorusuAc, ilerle, kanca } from "./_ciftlikMontaj";

vi.mock("three", async (asil) => (await import("./_ciftlikMontaj")).sahteUc(await asil()));
afterEach(ciftligiKapat);

type Oyun = { bildir: (m: string) => void; tabla: () => { yerler: unknown[] } | null; hasatSoru: () => unknown };
const oyun = () => kanca() as unknown as Oyun;
/** Soru bandı dışındaki bildirimler. */
const haberler = () => [...document.querySelectorAll(".ciftlik-bildirim")].filter((e) => !e.closest("[data-soru-bandi]")).map((e) => e.textContent ?? "");
const HABER = ["birinci haber", "ikinci haber", "üçüncü haber", "dördüncü haber", "beşinci haber"];

describe("📬 bekleyen bildirim sırası", () => {
  it("hiçbiri atılmaz, aynısı iki kez girmez; ekranda yer oldukça sırayla çıkar", () => {
    let sira: BekleyenBildirim[] = [];
    for (const m of [...HABER, HABER[0]]) sira = sirayaKoy(sira, { ikon: "🧪", metin: m });
    expect(sira.map((b) => b.metin)).toEqual(HABER);
    expect(siradanAl(sira, EKRANDA).cikan).toEqual([]);
    expect(siradanAl(sira, EKRANDA + 1).kalan).toHaveLength(5);
    const ilk = siradanAl(sira, 0);
    expect(ilk.cikan.map((b) => b.metin)).toEqual(HABER.slice(0, EKRANDA));
    expect(ilk.kalan.map((b) => b.metin)).toEqual(HABER.slice(EKRANDA));
  });
});

describe("📬 kartlı soru açıkken", () => {
  it("ekrandaki bildirim çekilir, yenisi çıkmaz; soru kapanınca hepsi sırayla görünür, sınırdan çok yığılmaz", async () => {
    await ciftlikSorusuAc("hasatSoru", 844, 390);
    expect(haberler(), "deneme açıklaması kartların üstünde kalmadı").toEqual([]);
    act(() => HABER.forEach((m) => oyun().bildir(m)));
    for (let i = 0; i < 5; i++) { await ilerle(200); expect(haberler()).toEqual([]); }
    // Soru cevapsız kapanana dek bekle.
    for (let i = 0; i < 400 && oyun().hasatSoru(); i++) await ilerle(250);
    expect(oyun().hasatSoru()).toBeNull();
    const gorulen = new Set<string>();
    let enCok = 0;
    for (let i = 0; i < 120; i++) { const h = haberler(); enCok = Math.max(enCok, h.length); h.forEach((x) => gorulen.add(x)); await ilerle(200); }
    for (const m of HABER) expect([...gorulen].join(" | ")).toContain(m);
    expect(enCok).toBe(EKRANDA);
    expect(haberler()).toEqual([]);
  }, 120_000);
});

describe("📬 soru açıldığı an", () => {
  it("ekranda duran bildirim kartların üstünden hemen çekilir ve sıraya girer", async () => {
    await ciftligiAc("hasatSoru", 844, 390);
    let once: string[] = [];
    for (let i = 0; i < 300 && !oyun()?.hasatSoru?.(); i++) { once = haberler(); await ilerle(50); }
    expect(oyun().hasatSoru()).toBeTruthy();
    expect(once.length, "sorudan hemen önce ekranda bildirim vardı").toBeGreaterThan(0);
    expect(haberler()).toEqual([]);
  }, 90_000);
});

describe("🎯 elma sorusunun bandı", () => {
  it("öbür sorularla aynı kapta: kartları ve tablaları ölçer, örtmeyen yerde durur; bildirim bekler", async () => {
    await ciftligiAc("elmaSoru", 844, 390);
    for (let i = 0; i < 300 && !oyun()?.tabla?.(); i++) await ilerle(100);
    const t = oyun().tabla();
    expect(t).toBeTruthy();
    await ilerle(400);
    const bant = document.querySelector<HTMLElement>("[data-soru-bandi]");
    expect(bant?.querySelector('[data-test="tabla-soru"]')).toBeTruthy();
    const kartlar = kanca().sahne().soruKartiKutulari();
    expect(kartlar, "her şıkkın kartı ve tablası").toHaveLength(t!.yerler.length * 2);
    const y0 = bant!.dataset.yer === "karsi" ? 44 : 390 - 60 - 64, x0 = (844 - 356) / 2;
    for (const k of kartlar) expect(ortulenPay(k, { x0, y0, x1: x0 + 356, y1: y0 + 64 }, 844, 390)).toBeLessThan(0.06);
    act(() => oyun().bildir(HABER[0]));
    await ilerle(200);
    expect(haberler()).toEqual([]);
  }, 120_000);
});

describe("🔤 Elif Ba'da soru harf sorar", () => {
  const kaynak = import.meta.glob("../pages/games/_ciftlik*.ts", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
  it("oyuncuya görünen metinde 'kelime yıldızı' yok", () => {
    expect(Object.keys(kaynak).length).toBeGreaterThan(40);
    for (const [ad, k] of Object.entries(kaynak)) {
      const metin = k.split(/\r?\n/).filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).map((l) => l.replace(/\s\/\/ .*$|\/\*.*?\*\//g, "")).join("\n");
      expect(metin, ad).not.toMatch(/kelime yıldız/i);
    }
  });
  it("soru denemeleri harfli kart der", () => {
    const idler = ["hasatSoru", "hayvanSoru", "elmaSoru"] as const;
    const metinler = [...idler.map((id) => denemeSenaryosu(id)!.gor), ...GUNCELLEMELER.flatMap((g) => g.maddeler).filter((m) => (idler as readonly string[]).includes(m.deneme)).map((m) => m.ne)];
    for (const m of metinler) expect(m).not.toMatch(/resimli|resmin/i);
    for (const id of idler) expect(denemeSenaryosu(id)!.gor).toMatch(/harfli/);
  });
  it("defterdeki şeylerin kaydı yok: pencere 'adını dinle' diye söz vermez", () => {
    expect(DEFTER.filter((x) => urunKelimesi(x.ikon, "tr"))).toEqual([]);
    expect(kaynak["../pages/games/_ciftlikMetin3.ts"]).not.toContain("İngilizce adını dinle");
  });
});
