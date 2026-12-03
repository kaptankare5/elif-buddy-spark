import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * "AI SLOP" BEKÇİSİ (kullanıcı şartı, Aralık 2026: "normal sitede ai slop
 * olmasın"). Araştırma: docs/arastirma-ai-slop-2026-12-04.md.
 * Kapsam: oyunların DIŞINDAKİ sayfalar ve ortak bileşenler. Oyunlar kendi
 * dünyalarını çizer (sahne, gökyüzü), orada geçiş meşru.
 */
const KOKLER = ["src/pages", "src/components"];
const HARIC = [/src[\\/]pages[\\/]games/, /src[\\/]components[\\/]ui/];
// İşlevsel istisna: nokta karşılaştırmasında soldan sağa çizilen "aynı
// iskelet" alt çizgisi — süs değil, animasyonun kendisi.
const ISTISNA = ["DotCompare.tsx"];

function dosyalar(d: string): string[] {
  return readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    if (HARIC.some((r) => r.test(p))) return [];
    return statSync(p).isDirectory() ? dosyalar(p) : p.endsWith(".tsx") ? [p] : [];
  });
}

const hepsi = KOKLER.flatMap(dosyalar).filter((p) => !ISTISNA.some((i) => p.endsWith(i)));

describe("AI slop işaretleri (oyun dışı arayüz)", () => {
  it("iki renkli gradyan yok (bg-gradient-to-*)", () => {
    const kotu = hepsi.filter((p) => /bg-gradient-to-/.test(readFileSync(p, "utf8")));
    expect(kotu).toEqual([]);
  });

  it("üstüne gelince yukarı kalkan / büyüyen kart yok", () => {
    const kotu = hepsi.filter((p) => /hover:(-translate-y-|scale-1\d\d)/.test(readFileSync(p, "utf8")));
    expect(kotu).toEqual([]);
  });

  it("sayfa başlıklarında süs emoji yok", () => {
    const kotu = hepsi.filter((p) => /<PageHeader title="[^\sA-Za-zÇĞİÖŞÜçğıöşü0-9"]/.test(readFileSync(p, "utf8")));
    expect(kotu).toEqual([]);
  });

  it("gölgeler sert kenar, bulanık değil", () => {
    const css = readFileSync("src/index.css", "utf8");
    for (const ad of ["soft", "card", "elegant"]) {
      const m = css.match(new RegExp(`--shadow-${ad}:\\s*([^;]+);`));
      expect(m, ad).not.toBeNull();
      // "0 3px 0 0 renk" → bulanıklık (3. değer) 0 olmalı
      expect(m![1].trim().split(/\s+/)[2], ad).toBe("0");
    }
  });
});
