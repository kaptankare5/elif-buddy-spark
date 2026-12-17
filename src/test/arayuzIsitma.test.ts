/**
 * ARAYÜZ ISITMASI BEKÇİSİ (Kelime Yarışı + Kelime Partisi).
 *
 * Yarış sırasındaki tek seferlik donuk kareleri gidermek için üç karar alındı; bu dosya onları KAYNAK düzeyinde
 * kilitler (three.js sahnesi jsdom'da kurulmaz):
 *  1. Yarış ortasında üretilen kart dokuları yazılım tuvalinde çizilir (`willReadFrequently`).
 *  2. Arayüz ısıtması: sayımdan önce yarışta belirecek öğeler örnek değerlerle boyanır, perde onları örter,
 *     `isinmayiBitir` hepsini siler (`basla` içinde VE basla çağrılmadan sökülürken).
 *  3. `animate-pop` öğelerinde `drop-shadow` filtresi yok, yazı gölgesi var.
 *
 * Her denetim kaynak METNİNİ parametre alan saf bir işlevdir ve sorun listesi döner (boş = sağlam). "Bozulmuş
 * kaynakta yakalar" testleri kaynağın bellekteki kopyasını bozup aynı denetimin kırıldığını gösterir; böylece
 * bekçinin boş olmadığı kanıtlanır. Diskteki dosyalara dokunulmaz.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const kok = process.cwd();
const oku = (p: string) => readFileSync(join(kok, p), "utf8").replace(/\r\n/g, "\n");

const DOKU = "src/pages/games/_letterTexture.ts";
const CSS = "src/index.css";
const OYUNLAR = {
  Yarış: "src/pages/games/KartGame.tsx",
  Parti: "src/pages/games/PartyGame.tsx",
} as const;

// ---------------------------------------------------------------- yardımcılar

/** Blok ve satır yorumlarını at: gerekçe yorumları yasak adları bilerek anıyor. */
function yorumsuz(s: string): string {
  return s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
}

/** `bas` konumundan sonraki ilk `{` ile başlayan bloğun gövdesini ({} içi) döndürür; yoksa null. */
function blokGovdesi(s: string, bas: number): string | null {
  const ac = s.indexOf("{", bas);
  if (ac < 0) return null;
  let derinlik = 0;
  for (let i = ac; i < s.length; i++) {
    if (s[i] === "{") derinlik++;
    else if (s[i] === "}" && --derinlik === 0) return s.slice(ac + 1, i);
  }
  return null;
}

/** `capa` ilk geçtiği yerden sonraki ilk `neyi` ifadesini `neye` çevirir (bellekte bozma için). */
function capadanSonraDegistir(s: string, capa: string, neyi: string, neye: string): string {
  const i = s.indexOf(capa);
  if (i < 0) throw new Error(`bozma çapası bulunamadı: ${capa}`);
  const j = s.indexOf(neyi, i);
  if (j < 0) throw new Error(`bozulacak ifade bulunamadı: ${neyi}`);
  return s.slice(0, j) + neye + s.slice(j + neyi.length);
}

function birKezDegistir(s: string, neyi: string, neye: string): string {
  if (!s.includes(neyi)) throw new Error(`bozulacak ifade bulunamadı: ${neyi}`);
  return s.replace(neyi, () => neye);
}

const DOKU_ISLEVLERI = ["letterTexture", "wordTexture", "blockedTexture"] as const;

// ---------------------------------------------------------------- denetimler

/** (a) Yarış ortasında üretilen dokular yazılım tuvalinde çizilir. */
function dokuTuvaliSorunlari(src: string): string[] {
  const kod = yorumsuz(src);
  const sorun: string[] = [];
  for (const ad of DOKU_ISLEVLERI) {
    const bas = kod.indexOf(`export function ${ad}(`);
    if (bas < 0) { sorun.push(`${ad} işlevi bulunamadı; adı değiştiyse bu bekçiyi güncelle.`); continue; }
    const son = kod.indexOf("\nexport function ", bas + 1);
    const govde = kod.slice(bas, son < 0 ? undefined : son);
    if (!govde.includes('getContext("2d", TUVAL_AYARI)')) {
      sorun.push(`${ad} içinde getContext("2d", TUVAL_AYARI) yok: tuvali TUVAL_AYARI ile aç, yoksa yarış ortasında donuk kare döner.`);
    }
    if (/getContext\(\s*"2d"\s*\)/.test(govde)) {
      sorun.push(`${ad} içinde çıplak getContext("2d") var: TUVAL_AYARI ver (ekran kartı tuvali ilk çizimde 80-100 ms donduruyor).`);
    }
  }
  const ayar = /const TUVAL_AYARI[^=]*=\s*\{([^}]*)\}/.exec(kod);
  if (!ayar) sorun.push("TUVAL_AYARI tanımı bulunamadı.");
  else if (!/willReadFrequently\s*:\s*true/.test(ayar[1])) {
    sorun.push("TUVAL_AYARI içinde willReadFrequently: true yok: yazılım tuvali kapanırsa dokular yeniden GPU tuvaline düşer.");
  }
  return sorun;
}

/** (b) Isıtma perdesi: tam opak olmayan, en üst arayüz katmanından yüksek. */
function perdeKuraliSorunlari(css: string): string[] {
  const kural = /\[data-arayuz-isinma\]::after\s*\{([^}]*)\}/.exec(css);
  if (!kural) return ["index.css içinde [data-arayuz-isinma]::after kuralı yok: ısıtma perdesi olmadan çocuk örnek değerleri görür."];
  const sorun: string[] = [];
  const op = /(?:^|[;\s])opacity\s*:\s*([0-9.]+)/.exec(kural[1]);
  const opacity = op ? Number(op[1]) : NaN;
  if (!(opacity < 1 && opacity > 0.9)) {
    sorun.push(`perde opacity değeri (${op?.[1] ?? "yok"}) 0,9 ile 1 arasında (1 hariç) olmalı: tam opak olursa tarayıcı altını boyamaz ve ısıtma boşa gider; 0,9 ya da altı çocuğa örnek değerleri sızdırır.`);
  }
  const z = /z-index\s*:\s*(-?\d+)/.exec(kural[1]);
  if (!z || Number(z[1]) <= 40) {
    sorun.push(`perde z-index değeri (${z?.[1] ?? "yok"}) oyunlardaki en yüksek arayüz katmanından (z-40) büyük olmalı: yoksa üstteki öğeler perdenin dışında kalır.`);
  }
  return sorun;
}

/** (c) Kök öğe ısıtma özniteliğini taşır. */
function kokOznitelikSorunlari(src: string): string[] {
  const satirlar = src.split("\n").filter((l) => l.includes("ref={wrapRef}"));
  if (satirlar.length !== 1) return [`ref={wrapRef} olan tam bir satır beklenir (bulunan: ${satirlar.length}); kök öğe değiştiyse bekçiyi güncelle.`];
  return satirlar[0].includes("data-arayuz-isinma")
    ? []
    : ["Kök öğe (ref={wrapRef}) data-arayuz-isinma özniteliğini taşımalı: yoksa perde hiç çıkmaz, çocuk örnek değerleri görür."];
}

/** Isıtma bloğunun (içinde `setFlash({ k: -1` geçen `if (pool[0]) {`) gövdesi. */
function isitmaBlogu(kod: string): string | null {
  const i = kod.indexOf("setFlash({ k: -1");
  if (i < 0) return null;
  const bas = kod.lastIndexOf("if (pool[0]) {", i);
  if (bas < 0) return null;
  return blokGovdesi(kod, bas);
}

function isinmayiBitirGovdesi(kod: string): string | null {
  const i = kod.indexOf("const isinmayiBitir = () =>");
  return i < 0 ? null : blokGovdesi(kod, i);
}

/** (d) Isıtmanın boyadığı her durum `isinmayiBitir` içinde silinir. */
function silmeEsleSorunlari(src: string): string[] {
  const kod = yorumsuz(src);
  const blok = isitmaBlogu(kod);
  const govde = isinmayiBitirGovdesi(kod);
  if (blok === null) return ["Isıtma bloğu (setFlash({ k: -1 içeren if (pool[0]) { … }) bulunamadı."];
  if (govde === null) return ["isinmayiBitir işlevi bulunamadı."];
  const cagrilar = [...new Set(blok.match(/\bset[A-Z]\w*\(/g) ?? [])];
  const sorun: string[] = [];
  if (cagrilar.length === 0) sorun.push("Isıtma bloğunda hiç setXxx( çağrısı bulunamadı; ayrıştırma bozulmuş olabilir.");
  for (const c of cagrilar) {
    if (!govde.includes(c)) {
      sorun.push(`Isıtmada ${c} çağrılıyor ama isinmayiBitir içinde yok: ısıtmanın boyadığı örnek değeri isinmayiBitir içinde de sil, yoksa çocuk yarışta örnek değeri görür.`);
    }
  }
  return sorun;
}

/** (e) isinmayiBitir hem `basla` içinde hem söküm yolunda çağrılır. */
function bitirCagrisiSorunlari(src: string): string[] {
  const kod = yorumsuz(src);
  const sorun: string[] = [];
  const i = kod.indexOf("const basla = () =>");
  const basla = i < 0 ? null : blokGovdesi(kod, i);
  if (basla === null) sorun.push("basla işlevi bulunamadı.");
  else if (!/\bisinmayiBitir\(\)/.test(basla)) {
    sorun.push("basla içinde isinmayiBitir() çağrısı yok: sayım başlayınca örnek değerler ekranda kalır.");
  }
  if (!/if \(!(?:basladi|hazir)\) isinmayiBitir\(\)/.test(kod)) {
    sorun.push("Efekt temizliğinde `if (!basladi) isinmayiBitir()` / `if (!hazir) isinmayiBitir()` yok: basla çağrılmadan sökülürse örnek değerler sonraki açılışa sızar.");
  }
  return sorun;
}

/** (f) animate-pop ile drop-shadow filtresi aynı sınıf dizgisinde bulunmaz. */
function popGolgeSorunlari(src: string): string[] {
  const kod = yorumsuz(src);
  const dizgiler = kod.match(/"[^"\n]*"|`[^`]*`/g) ?? [];
  return dizgiler
    .filter((d) => /\banimate-pop\b/.test(d) && /drop-shadow/.test(d))
    .map((d) => `animate-pop ile drop-shadow aynı className'de: drop-shadow yerine [text-shadow:…] kullan (filtre + beliriş animasyonu ilk kullanımda donuk kare üretiyor). Dizgi: ${d.slice(0, 80)}`);
}

/** (g) Parti ısıtmasında geri sayım yok. */
function partiSayimSorunlari(src: string): string[] {
  const blok = isitmaBlogu(yorumsuz(src));
  if (blok === null) return ["Isıtma bloğu bulunamadı."];
  return blok.includes("setGeriSayim(")
    ? ["Parti ısıtma bloğunda setGeriSayim( var: sayım açıkken arayüzün çoğu gizlenir, ısıtma boşa gider ve koşu başındaki takılma geri gelir; çağrıyı kaldır."]
    : [];
}

// ---------------------------------------------------------------- gerçek kaynaklar

const doku = oku(DOKU);
const css = oku(CSS);
const kaynak = { Yarış: oku(OYUNLAR.Yarış), Parti: oku(OYUNLAR.Parti) };
const ad = Object.keys(OYUNLAR) as (keyof typeof OYUNLAR)[];

const saglam = (sorunlar: string[]) => expect(sorunlar, sorunlar.join("\n")).toEqual([]);
const yakalar = (sorunlar: string[]) => expect(sorunlar.length, "bozulmuş kaynak denetimden geçti: bekçi boş").toBeGreaterThan(0);

describe("kart dokuları yazılım tuvalinde çizilir (a)", () => {
  it("letterTexture, wordTexture, blockedTexture TUVAL_AYARI kullanır ve TUVAL_AYARI willReadFrequently: true der", () => {
    saglam(dokuTuvaliSorunlari(doku));
  });
  it("bozulmuş kaynakta yakalar: bir işlevde çıplak getContext", () => {
    yakalar(dokuTuvaliSorunlari(birKezDegistir(doku, 'getContext("2d", TUVAL_AYARI)', 'getContext("2d")')));
  });
  it("bozulmuş kaynakta yakalar: son işlevde (blockedTexture) ayar unutulur", () => {
    yakalar(dokuTuvaliSorunlari(capadanSonraDegistir(doku, "export function blockedTexture", 'getContext("2d", TUVAL_AYARI)', 'getContext("2d")')));
  });
  it("bozulmuş kaynakta yakalar: willReadFrequently false olur", () => {
    yakalar(dokuTuvaliSorunlari(birKezDegistir(doku, "willReadFrequently: true", "willReadFrequently: false")));
  });
});

describe("ısıtma perdesi tam opak değil ve en üst katmanın üstünde (b)", () => {
  it("[data-arayuz-isinma]::after: 0,9 < opacity < 1 ve z-index > 40", () => {
    saglam(perdeKuraliSorunlari(css));
  });
  it("bozulmuş kaynakta yakalar: tam opak perde (opacity 1) ısıtmayı boşa çıkarır", () => {
    yakalar(perdeKuraliSorunlari(birKezDegistir(css, "opacity: 0.99", "opacity: 1")));
  });
  it("bozulmuş kaynakta yakalar: fazla saydam perde (opacity 0.5)", () => {
    yakalar(perdeKuraliSorunlari(birKezDegistir(css, "opacity: 0.99", "opacity: 0.5")));
  });
  it("bozulmuş kaynakta yakalar: z-index 40'a düşer", () => {
    yakalar(perdeKuraliSorunlari(birKezDegistir(css, "z-index: 70", "z-index: 40")));
  });
  it("bozulmuş kaynakta yakalar: kural silinir", () => {
    yakalar(perdeKuraliSorunlari(birKezDegistir(css, "[data-arayuz-isinma]::after", "[data-baska]::after")));
  });
});

describe.each(ad)("%s: arayüz ısıtması", (oyun) => {
  const src = kaynak[oyun];

  it("kök öğe data-arayuz-isinma özniteliğini taşır (c)", () => {
    saglam(kokOznitelikSorunlari(src));
  });
  it("bozulmuş kaynakta yakalar (c): öznitelik kökten kalkar", () => {
    yakalar(kokOznitelikSorunlari(birKezDegistir(src, "data-arayuz-isinma={", "data-baska={")));
  });

  it("ısıtmada boyanan her durum isinmayiBitir içinde de silinir (d)", () => {
    saglam(silmeEsleSorunlari(src));
  });
  it("bozulmuş kaynakta yakalar (d): ısıtmaya silinmeyen yeni durum eklenir", () => {
    yakalar(silmeEsleSorunlari(birKezDegistir(src, "setFlash({ k: -1", "setYeniOrnek(1); setFlash({ k: -1")));
  });
  it("bozulmuş kaynakta yakalar (d): isinmayiBitir bir durumu silmeyi unutur", () => {
    yakalar(silmeEsleSorunlari(capadanSonraDegistir(src, "const isinmayiBitir = () =>", "setPrompt(null);", "")));
  });

  it("isinmayiBitir hem basla içinde hem efekt temizliğinde çağrılır (e)", () => {
    saglam(bitirCagrisiSorunlari(src));
  });
  it("bozulmuş kaynakta yakalar (e): basla içinden çağrı kalkar", () => {
    yakalar(bitirCagrisiSorunlari(capadanSonraDegistir(src, "const basla = () =>", "isinmayiBitir();", "")));
  });
  it("bozulmuş kaynakta yakalar (e): söküm yolundaki çağrı kalkar", () => {
    const bozuk = src.replace(/if \(!(?:basladi|hazir)\) isinmayiBitir\(\);/, "");
    expect(bozuk, "bozma uygulanamadı").not.toBe(src);
    yakalar(bitirCagrisiSorunlari(bozuk));
  });

  it("animate-pop öğelerinde drop-shadow filtresi yok (f)", () => {
    saglam(popGolgeSorunlari(src));
  });
  it("bozulmuş kaynakta yakalar (f): animate-pop öğesine drop-shadow eklenir", () => {
    yakalar(popGolgeSorunlari(birKezDegistir(src, 'className="animate-pop', 'className="animate-pop drop-shadow-lg')));
  });
});

describe("Parti ısıtmasında geri sayım yazısı yok (g)", () => {
  it("ısıtma bloğunda setGeriSayim( çağrısı yok", () => {
    saglam(partiSayimSorunlari(kaynak.Parti));
  });
  it("bozulmuş kaynakta yakalar: ısıtmaya setGeriSayim eklenir", () => {
    yakalar(partiSayimSorunlari(capadanSonraDegistir(kaynak.Parti, "setFlash({ k: -1", "setPower(", "setGeriSayim(3); setPower(")));
  });
});
