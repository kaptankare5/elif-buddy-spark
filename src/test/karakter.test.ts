// 🧒 Oyuncu karakteri (lib/karakter.ts): Mim ya da başörtülü Elif (kullanıcı, 8 Aralık 2026).
// İlk girişte ana sayfada seçilir; Harf Çiftliği ve ElifBa Koşusu bu tek seçimi okur.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { setActiveStudentScope } from "@/data/srs";
import {
  KARAKTER_OLAY, OYUNCU_GORUNUMLERI, oyuncuGorunumOku, oyuncuGorunumYaz, oyuncuGorunumu,
} from "@/lib/karakter";

const SRC = join(__dirname, "..");
const sahne = readFileSync(join(SRC, "pages/games/_ciftlikSahne.ts"), "utf8");
const insan = sahne.slice(sahne.indexOf("function insanKur("), sahne.indexOf("export function oyuncuOnizlemeResmi"));
const kizDali = insan.slice(insan.indexOf("if (kiz) {"), insan.indexOf("} else if (oy) {"));

const oku = (y: string) => readFileSync(join(SRC, y), "utf8");

describe("oyuncu karakteri (Mim / Elif)", () => {
  afterEach(() => { localStorage.clear(); setActiveStudentScope(null); });

  it("hiç seçilmediyse null okunur, sahne Mim'i çizer", () => {
    expect(oyuncuGorunumOku()).toBeNull();
    expect(oyuncuGorunumu()).toBe("mim");
  });

  it("seçim kaydedilir; bozuk değer yok sayılır", () => {
    oyuncuGorunumYaz("kiz");
    expect(oyuncuGorunumu()).toBe("kiz");
    localStorage.setItem("elifba-karakter-v1", "ejderha");
    expect(oyuncuGorunumOku()).toBeNull();
  });

  it("seçim öğrenciye özel (Hoca Modu)", () => {
    oyuncuGorunumYaz("kiz");
    setActiveStudentScope("ogr1");
    expect(oyuncuGorunumOku()).toBeNull();
    oyuncuGorunumYaz("mim");
    setActiveStudentScope(null);
    expect(oyuncuGorunumu()).toBe("kiz");
  });

  it("iki görünüm var: erkek Mim, kız Elif (kullanıcı kararı); resimleri public/karakter'de", () => {
    expect(Object.keys(OYUNCU_GORUNUMLERI).sort()).toEqual(["kiz", "mim"]);
    expect(OYUNCU_GORUNUMLERI.mim.ad).toBe("Mim");
    expect(OYUNCU_GORUNUMLERI.kiz.ad).toBe("Elif");
    for (const g of Object.values(OYUNCU_GORUNUMLERI)) expect(existsSync(join(SRC, "..", "public", g.resim))).toBe(true);
  });

  it("seçim değişince olay yayılır (açık sayfalar yeniden okur)", () => {
    let duyuldu = 0;
    const f = () => duyuldu++;
    window.addEventListener(KARAKTER_OLAY, f);
    oyuncuGorunumYaz("mim");
    window.removeEventListener(KARAKTER_OLAY, f);
    expect(duyuldu).toBe(1);
  });

  it("ilk girişte ana sayfa sorar, Ayarlar'dan değişir", () => {
    const index = oku("pages/Index.tsx");
    expect(index).toContain("{karakter === null && <KarakterSecimPenceresi />}");
    expect(oku("pages/Settings.tsx")).toContain("<KarakterKartlari");
  });

  it("Harf Çiftliği'nde Elif adında köylü yok (oyunda iki Elif olmasın)", () => {
    expect(oku("pages/games/_ciftlikKisi.ts")).not.toMatch(/ad: "[^"]*\bElif"/);
  });

  it("Koşu karakteri seçimi okur; Elif'in kıyafeti dolaptan gelir, bacak salınımı küçülür", () => {
    const kosu = oku("pages/games/SubwayGame.tsx");
    expect(kosu).toContain('const kiz = useMemo(() => oyuncuGorunumu() === "kiz", []);');
    expect(kosu).toContain('const giysi = useMemo(() => (kiz ? oyuncuGorunusu("kiz") : null), [kiz]);');
    expect(kosu).toContain("{kosuGovdesi(giysi, { armL, armR, legL, legR })}"); // geometri `ortunme.test.ts`te ölçülür
    expect(kosu).toContain("const salinim = kiz ? ETEK_SALINIM : 1;");
    expect(kosu).toContain("(!s.grounded ? -0.5 : swing) * salinim");
    expect(oku("pages/games/_kosuKarakter.tsx")).toContain("MIM_RENK.takke");
  });

  it("kız tesettürlü: başörtüsü + bileğe inen etek, saç ve pantolon yok", () => {
    expect(kizDali).toContain("basortuEkle(kafa, govde, css(giysi.basortu!), tunik)");
    expect(kizDali).toContain("else uzunEtekEkle(govde, alt)");
    expect(kizDali).toContain("uzunEtekEkle(govde, gomlek)"); // uzun tunik
    expect(kizDali).not.toContain("MIM_RENK.sac");
    expect(kizDali).not.toContain("pantolon");
    // bacak eteğin (tunikte şalvarın) renginde, ten renginde değil; çizilen modelin kendisi `ortunme.test.ts`te ölçülür
    expect(insan).toContain("kiz ? css(giysi.alt) : MIM_RENK.pantolon");
  });

  it("Mim takkeli ve yelekli (ana sayfadaki çocuk)", () => {
    const mimDali = insan.slice(insan.indexOf("} else if (oy) {"), insan.lastIndexOf("} else {"));
    expect(mimDali).toContain("MIM_RENK.takke");
    expect(mimDali).toContain("MIM_RENK.serit");
    expect(mimDali).toContain("MIM_RENK.yelek");
  });
});
