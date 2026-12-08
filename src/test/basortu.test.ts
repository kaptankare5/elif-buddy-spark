// 🧕 Kullanıcı şartı (8 Aralık 2026): Elif Ba'daki bütün KADIN karakterler başörtülü.
// Harf Çiftliği'nin köylüleri İngilizce uygulamadan geldi; orada saçlı çiziliyorlardı.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { KISILER, kisiFarki } from "@/pages/games/_ciftlikKisi";
import { kisiYuzDokusu } from "@/pages/games/_ciftlikDoku";

const SRC = join(__dirname, "..");
function dosyalar(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? (d.name === "test" ? [] : dosyalar(join(dir, d.name))) : /\.(ts|tsx)$/.test(d.name) ? [join(dir, d.name)] : [],
  );
}

describe("başörtüsü", () => {
  it("Harf Çiftliği'ndeki her kadın köylü başörtülü, başörtülü olan da kadın", () => {
    const kadinlar = Object.entries(KISILER).filter(([, k]) => k.kadin);
    expect(kadinlar.length).toBeGreaterThan(0);
    for (const [id, k] of kadinlar) expect(k.basortu, id).toMatch(/^#[0-9a-f]{6}$/i);
    for (const [id, k] of Object.entries(KISILER)) if (k.basortu) expect(k.kadin, id).toBe(true);
  });

  it("tesettür: kadınlarda pantolon yok (etek), bacak ten renginde çizilmez, etek bileğe iner", () => {
    for (const [id, k] of Object.entries(KISILER)) if (k.kadin) expect(k.etek, id).toBe(true);
    const sahne = readFileSync(join(SRC, "pages/games/_ciftlikSahne.ts"), "utf8");
    const govde = sahne.slice(sahne.indexOf("function kisiKur("), sahne.indexOf("function insanKur("));
    expect(govde).toContain("const tesettur = !!k.basortu;");
    expect(govde).toContain("renkMat(tesettur ? k.alt :"); // bacak eteğin renginde
    expect(govde).toContain("if (tesettur) uzunEtekEkle(govde, k.alt);"); // uzun, bol etek
    // etek bileğe iner: alt parçanın tabanı (0.225 - 0.31/2) ayak bileğinin (≈0.08) yakınında
    expect(sahne).toContain("kutu(0.6, 0.31, 0.42, renkMat(renk), 0, 0.225, 0)");
  });

  it("başörtülü kadınlar uzaktan da birbirinden ayırt edilir (örtü renkleri ayrı)", () => {
    const renkler = Object.values(KISILER).filter((k) => k.basortu).map((k) => k.basortu!.toLowerCase());
    expect(new Set(renkler).size).toBe(renkler.length);
    const ids = Object.keys(KISILER) as (keyof typeof KISILER)[];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      expect(kisiFarki(KISILER[ids[i]], KISILER[ids[j]]), `${ids[i]}↔${ids[j]}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("3B modelde başörtülüye saç çizilmez", () => {
    const sahne = readFileSync(join(SRC, "pages/games/_ciftlikSahne.ts"), "utf8");
    const govde = sahne.slice(sahne.indexOf("function kisiKur("), sahne.indexOf("function insanKur("));
    // saç dalı başörtüsü dalının ARKASINDA, else ile bağlı
    expect(govde).toMatch(/if \(k\.basortu\) \{[^}]*\} else if \(k\.sacBicim === "kel"\)/);
  });

  it("yüz dokusunda başörtülünün alnı örtü renginde", () => {
    // tuval yoksa (jsdom) çizim denetlenemez; yalnız kaynak kuralı
    const doku = readFileSync(join(SRC, "pages/games/_ciftlikDoku.ts"), "utf8");
    expect(doku).toMatch(/if \(k\.basortu\) \{ c\.kutu\(0, 0, 16, 3, k\.basortu\)/);
    expect(typeof kisiYuzDokusu).toBe("function");
  });

  it("başı açık kadın emojisi (👵 👩 💃 👸 👰) uygulamada kullanılmaz", () => {
    const yasak = /👵|👩|💃|👸|👰|🙋‍♀️|🤷‍♀️|💁‍♀️/u;
    const bulunan = dosyalar(SRC).filter((f) => yasak.test(readFileSync(f, "utf8")));
    expect(bulunan).toEqual([]);
  });
});
