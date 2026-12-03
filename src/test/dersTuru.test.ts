import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { TUR_SORU, yeniTur, turIsle, turBitti, sureYazisi } from "@/lib/tur";
import {
  recordStreakActivity,
  seriEkraniBekliyor,
  seriEkraniGosterildi,
  seriOnceki,
  haftaGunleri,
  getStreak,
} from "@/lib/streak";

describe("ders turu (lib/tur.ts)", () => {
  it(`${TUR_SORU} soruda biter, yanlış cevap da soru sayılır`, () => {
    let t = yeniTur(0);
    for (let i = 0; i < TUR_SORU - 1; i++) t = turIsle(t, i % 2 === 0);
    expect(turBitti(t)).toBe(false);
    t = turIsle(t, false);
    expect(turBitti(t)).toBe(true);
  });

  it("doğru sayacı YALNIZ İLERİ gider — yanlış cevap onu sıfırlamaz", () => {
    let t = yeniTur(0);
    t = turIsle(t, true);
    t = turIsle(t, true);
    t = turIsle(t, false);
    expect(t.dogru).toBe(2);
    t = turIsle(t, true);
    expect(t.dogru).toBe(3);
  });

  it("süre dakika:saniye yazılır", () => {
    expect(sureYazisi(0)).toBe("0:00");
    expect(sureYazisi(102_000)).toBe("1:42");
  });
});

describe("seri ekranı (lib/streak.ts)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("günde YALNIZ BİR KEZ gösterilir", () => {
    vi.setSystemTime(new Date(2026, 11, 3, 10));   // Perşembe
    expect(seriEkraniBekliyor()).toBe(false);       // bugün çalışılmadı
    recordStreakActivity();
    expect(seriEkraniBekliyor()).toBe(true);
    seriEkraniGosterildi();
    expect(seriEkraniBekliyor()).toBe(false);
    vi.setSystemTime(new Date(2026, 11, 4, 10));
    recordStreakActivity();
    expect(seriEkraniBekliyor()).toBe(true);        // ertesi gün yeniden
  });

  it("sayaç dünkü sayıdan yukarı sayar; seri kırılınca GERİ saymaz", () => {
    vi.setSystemTime(new Date(2026, 11, 3, 10));
    recordStreakActivity();
    vi.setSystemTime(new Date(2026, 11, 4, 10));
    recordStreakActivity();
    expect(getStreak().count).toBe(2);
    expect(seriOnceki()).toBe(1);
    // 3 gün ara → seri 1'den başlar; ekran "2 → 1" diye geri saymaz.
    vi.setSystemTime(new Date(2026, 11, 8, 10));
    recordStreakActivity();
    expect(getStreak().count).toBe(1);
    expect(seriOnceki()).toBe(0);
  });

  it("hafta yalnız GERÇEK kayıtlı günleri işaretler (geçmiş uydurulmaz)", () => {
    // Bu sürümden önce kurulmuş 5 günlük bir seri: yalnız `last` biliniyor.
    vi.setSystemTime(new Date(2026, 11, 4, 10));    // Cuma
    localStorage.setItem("elifba-streak-v1", JSON.stringify({ last: "2026-12-3", count: 5, best: 5 }));
    recordStreakActivity();
    const h = haftaGunleri();
    expect(h.map((g) => g.aktif)).toEqual([false, false, false, true, true, false, false]);
    expect(h[4].bugun).toBe(true);
    expect(h[5].gelecek && h[6].gelecek).toBe(true);
  });

  it("eski seri kaydının biçimi değişmez (cihazdaki ilerleme korunur)", () => {
    vi.setSystemTime(new Date(2026, 11, 4, 10));
    recordStreakActivity();
    const eski = JSON.parse(localStorage.getItem("elifba-streak-v1")!);
    expect(Object.keys(eski).sort()).toEqual(["best", "count", "last"]);
  });
});

describe("tasarım kuralları", () => {
  const src = (p: string) => readFileSync(p, "utf8");

  it("ders tamam ekranı yanlış sayısı ya da yüzde göstermez (utandırma yok)", () => {
    const s = src("src/components/DersTamam.tsx").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    expect(s).not.toMatch(/yanl[ıi]ş/i);
    // Yüzde METNİ aranır (`{oran}%`); renk sınıflarındaki hsl(…%) sayılmaz.
    expect(s).not.toMatch(/\}%|\d%\s*</);
  });

  it("konfeti yalnız büyük kutlamada (kilit haberinde yağmaz)", () => {
    const s = src("src/components/UnlockCelebration.tsx");
    expect(s).toMatch(/sound === "kutlama" && <Konfeti/);
  });

  it("testte tek dokunuşla, onaysız sıfırlama yok", () => {
    const s = src("src/pages/Topic.tsx");
    expect(s).not.toMatch(/onReset=/);
    expect(s).toMatch(/ConfirmDestructive/);
  });
});
