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

  it("Koşu karakteri seçimi okur; Elif'te etek bacakları örter, bacak salınımı küçülür", () => {
    const kosu = oku("pages/games/SubwayGame.tsx");
    expect(kosu).toContain('const kiz = useMemo(() => oyuncuGorunumu() === "kiz", []);');
    expect(kosu).toContain("KIZ_RENK.basortu");
    expect(kosu).toContain("<cylinderGeometry args={[0.31, 0.5, 0.74, 18, 1, true]} />");
    expect(kosu).toMatch(/const ETEK_SALINIM = 0\.\d+;/);
    expect(kosu).toContain("(!s.grounded ? -0.5 : swing) * salinim");
    expect(kosu).toContain("MIM_RENK.takke");
  });

  it("Koşu: tunikli takımda gövde ve kollar tunik, bacak bol şalvar renginde; tunik diz altına, şalvar ayakkabıya iner", () => {
    const kosu = oku("pages/games/SubwayGame.tsx");
    const oyuncu = kosu.slice(kosu.indexOf("function Player("), kosu.indexOf("// ================= dünya varlıkları"));
    expect(oyuncu).toContain('const t = kiz ? oyuncuGorunusu("kiz") : null;');
    expect(oyuncu).toContain("kiz ? giysi?.ust ?? KIZ_RENK.gomlek : MIM_RENK.yelek");
    expect(oyuncu).toContain("kiz ? giysi?.alt ?? KIZ_RENK.elbise : MIM_RENK.pantolon");
    expect(oyuncu.match(/color=\{kolRengi\}/g)).toHaveLength(2);
    expect(oyuncu.match(/color=\{ortuRengi\}/g)).toHaveLength(2);
    // Tunik: orta 0.62, boy 0.52 → ucu 0.36; şalvar: kalça 0.62, orta −0.26, boy 0.5 → altı 0.11, ayakkabının üstü 0.12.
    expect(oyuncu).toMatch(/position=\{\[0, 0\.62, 0\]\}>\s*<cylinderGeometry args=\{\[0\.31, 0\.46, 0\.52, 18, 1, true\]\} \/>\s*<meshLambertMaterial color=\{tunik\.ust\}/);
    expect(oyuncu).toMatch(/position=\{\[0, -0\.26, 0\]\}>\s*<boxGeometry args=\{salvar \? \[0\.27, 0\.5, 0\.28\]/);
    // Uzun tunik ve lila etek, bileğe inen çan etekle çizilir (ince bacak içinde kalır); renk dolaptan.
    expect(oyuncu).toContain("const salvar = !!tunik && !tunik.uzun;");
    expect(oyuncu).toContain("color={tunik?.ust ?? etek?.alt ?? KIZ_RENK.elbise}");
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
