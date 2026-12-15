// ELİFBÂ PARTİSİ — KADRO (bu uygulamada kimler koşar)
//
// Karakter kurucusu (`_partiKarakter.ts`) kimin koştuğunu bilmez; görünüşler buradaki SAF VERİDİR.
//
// OYUNCU uygulamanın tek karakter seçiminden gelir (`lib/karakter.ts`, kullanıcı 8 Aralık 2026): **Mim** (yeşil
// takke, yelek, uzun pantolon) ya da başörtülü ve tesettürlü **Elif** (başörtüsü, uzun kol, bileğe inen bol etek;
// saç ve pantolon görünmez). Renkler o dosyanın paletinden okunur (`MIM_RENK`, `KIZ_RENK`); burada yeniden yazılmaz.
// Maskot kedi bu uygulamada YOK.
//
// BOTLAR (kullanıcı, 13 Aralık 2026: "mümkün olduğunca elbiseler açık olmasın"): erkekler uzun kollu ve uzun
// pantolonlu (kurucuda kol hep bileğe kadar, bacak hep giysi rengindedir); kızlar başörtülü, uzun kollu, uzun etekli.
// Saçı görünen kız, kısa kol, şort, kısa etek YOK. Botlar oyuncudan ve birbirinden üst rengi + başlık/örtü + sırt
// eşyasıyla ayrışır (kamera arkadan baktığı için sırt önemlidir). Oyuncunun zümrüt yeşili ve gül pembesi bot
// örtüsünde/üstünde kullanılmaz: çocuk kendi karakterini kalabalıkta bulsun. Oyuncu DOLAPTAN bota benzer bir şey
// giyerse o botun rengi değişir (`partiBotlariAyir`, aşağıda).
import type { OyuncuGorunum } from "@/lib/karakter";
import { gorunusTanimi } from "@/lib/dolap";
import type { PartiKarakterTanim } from "./_partiKarakter";

/**
 * Oyuncunun VARSAYILAN görünüşü: Mim ya da başörtülü Elif (seçim `oyuncuGorunumu()`'nden gelir). Varsayılanlar
 * dolaptadır (`src/lib/dolap.ts`, renkler `lib/karakter.ts` paletinden; dolaptan önceki görünüşle birebir aynı).
 * Oyunda koşan görünüşü `oyuncuGorunusu` verir (dolap kaydı); bu işlev dolap seçimini ALMAZ.
 */
export function partiOyuncuTanimi(g: OyuncuGorunum): PartiKarakterTanim {
  return gorunusTanimi({}, g);
}

/** Botlar: ad + görünüş. Sıra, başlangıç ızgarasındaki şerit sırasıdır. Kızlarda `basortu` + `etek` ŞART. */
export const PARTI_BOTLAR: ReadonlyArray<{ ad: string; tanim: PartiKarakterTanim }> = [
  { ad: "Zeynep", tanim: {
    ten: 0xffd9b8, ust: 0xffc21a, alt: 0x2f6fde, ayakkabi: 0xffffff,
    basortu: 0xff4d6d, etek: true, yuz: { yanak: 0xffa3b5 },
    sirt: { tur: "canta", renk: 0x2f6fde, cep: 0xffffff },
  } },
  { ad: "Yusuf", tanim: {
    ten: 0xf2c49b, ust: 0xef3340, alt: 0x1f2a44, ayakkabi: 0xfff1c9,
    sac: { renk: 0x2b1d14, bicim: "kisa" }, baslik: { tur: "kasket", renk: 0xffffff, ters: true },
    sirt: { tur: "numara", sayi: 7 },
  } },
  { ad: "Ayşe", tanim: {
    ten: 0xe9b58c, ust: 0x22a6e0, alt: 0x5b3a8c, ayakkabi: 0xff7a1a,
    basortu: 0xffe14d, etek: true, yuz: { yanak: 0xf49aa8 },
    sirt: { tur: "canta", renk: 0xff7a1a, cep: 0xffe14d },
  } },
  { ad: "Ömer", tanim: {
    ten: 0xd9a273, ust: 0x1e3a8a, alt: 0x8a94a8, ayakkabi: 0xffd23f,
    sac: { renk: 0x1b1b24, bicim: "kisa" }, baslik: { tur: "bere", renk: 0xff7a1a, kat: 0xffffff },
    sirt: { tur: "numara", sayi: 3, renk: 0xffd23f },
  } },
  { ad: "Fatma", tanim: {
    ten: 0xffe0c4, ust: 0xfff1c9, alt: 0x7a3b12, ayakkabi: 0xffffff,
    basortu: 0x8b5cf6, etek: true, yuz: { yanak: 0xffa3b5 },
    sirt: { tur: "canta", renk: 0x38bdf8, cep: 0xffe14d },
  } },
];

// ---------------- oyuncu botlardan ayrışsın ----------------

/** İki rengin (0xRRGGBB) uzaklığı: düz RGB uzayında öklit (0-441). */
export function renkUzakligi(a: number, b: number): number {
  const dr = ((a >> 16) & 255) - ((b >> 16) & 255);
  const dg = ((a >> 8) & 255) - ((b >> 8) & 255);
  const db = (a & 255) - (b & 255);
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/** Bu uzaklığın altındaki iki renk arkadan "aynı" okunur. */
export const BOT_RENK_ESIGI = 100;

/**
 * Arkadan görünen üç bölge: BAŞ (başörtüsü, yoksa başlık, yoksa saç), GÖVDE (yelek, yoksa üst), ALT (pantolon/etek).
 * Elif Ba'da gövde tek başına yetmez: Mim'in sırtını yelek, Elif'inkini örtü kaplar; ikisinin de üstü krem.
 */
export type BotBolge = "bas" | "govde" | "alt";
export function bolgeRengi(t: PartiKarakterTanim, b: BotBolge): number | undefined {
  if (b === "alt") return t.alt;
  if (b === "govde") return t.yelek ?? t.ust;
  return t.basortu ?? t.baslik?.renk ?? t.sac?.renk;
}

/** Saf: botun oyuncuya YAKIN bölgeleri. İki ya da üç bölge yakınsa bot oyuncuya benzer (`partiBotlariAyir`). */
export function yakinBolgeler(oyuncu: PartiKarakterTanim, bot: PartiKarakterTanim): BotBolge[] {
  return (["bas", "govde", "alt"] as const).filter((b) => {
    const o = bolgeRengi(oyuncu, b), r = bolgeRengi(bot, b);
    return o !== undefined && r !== undefined && renkUzakligi(o, r) < BOT_RENK_ESIGI;
  });
}

/**
 * Yedek bot renkleri: oyuncunun zümrüt yeşili ve gül pembesi YOK (yukarıdaki kadro kuralı). Doğal saç rengine
 * dönülmez: yalnız başörtüsü ya da başlığı olan botun başı boyanır.
 */
/** Elif'in varsayılan örtüsü (dolaba girmemiş çocuk): `partiBotlariAyir` bu örtüde rakip örtüsüne dokunmaz. */
const VARSAYILAN_ORTU = gorunusTanimi({}, "kiz").basortu;

const BOT_YEDEK_RENK: readonly number[] = [0x84cc16, 0xf8fafc, 0x78350f, 0x0f172a, 0xfde047, 0xc2410c, 0x9ca3af];

/**
 * Saf: oyuncu dolaptan bir botunkine benzer giydiyse (arkadan görünen üç bölgeden en az İKİSİ yakın renk), o botun
 * yakın bölgeleri oyuncuya ve öbür botlara EN UZAK yedek renkle değişir. Çocuk kalabalıkta kendini bulsun (kamera
 * arkadan bakar). Tek bölge yakınlığı benzerlik sayılmaz: varsayılan Mim ve Elif'te kadro BİREBİR eskisi gibi kalır
 * (ikisinin de üstü krem, Fatma'nın üstü krem; ama başı ve eteği bambaşka). Benzer bot yoksa dizi aynen döner.
 */
export function partiBotlariAyir<T extends { tanim: PartiKarakterTanim }>(oyuncu: PartiKarakterTanim, botlar: readonly T[]): T[] {
  const sonuc: T[] = [...botlar];
  const enUzak = (yasak: readonly number[]) => {
    let en = BOT_YEDEK_RENK[0], enD = -1;
    for (const r of BOT_YEDEK_RENK) {
      const d = Math.min(...yasak.map((x) => renkUzakligi(r, x)));
      if (d > enD) { en = r; enD = d; }
    }
    return en;
  };
  for (let i = 0; i < sonuc.length; i++) {
    const t = sonuc[i].tanim;
    let yakin = yakinBolgeler(oyuncu, t);
    // 🧕 Elif'in arkadan en çok ÖRTÜSÜ görünür: varsayılandan farklı örtü bir rakip kızın örtüsüne yakınsa (lila ↔
    // Fatma'nın moru) tek bölge de yeter. Varsayılan örtüde dokunulmaz (kadro elle ayarlı, birebir eskisi gibi).
    const ortuBenzer = oyuncu.basortu !== undefined && oyuncu.basortu !== VARSAYILAN_ORTU && t.basortu !== undefined
      && renkUzakligi(oyuncu.basortu, t.basortu) < BOT_RENK_ESIGI;
    if (yakin.length < 2 && !ortuBenzer) continue;
    if (yakin.length < 2) yakin = ["bas"];
    const yeni: PartiKarakterTanim = { ...t };
    for (const b of yakin) {
      const yasak = [
        ...(["bas", "govde", "alt"] as const).map((x) => bolgeRengi(oyuncu, x)),
        ...sonuc.filter((_, j) => j !== i).map((x) => bolgeRengi(x.tanim, b)),
        ...(["bas", "govde", "alt"] as const).filter((x) => x !== b).map((x) => bolgeRengi(yeni, x)),
      ].filter((x): x is number => x !== undefined);
      const r = enUzak(yasak);
      if (b === "alt") yeni.alt = r;
      else if (b === "govde") { if (yeni.yelek !== undefined) yeni.yelek = r; else yeni.ust = r; }
      else if (yeni.basortu !== undefined) yeni.basortu = r;
      else if (yeni.baslik) yeni.baslik = { ...yeni.baslik, renk: r };
    }
    sonuc[i] = { ...sonuc[i], tanim: yeni };
  }
  return sonuc;
}
