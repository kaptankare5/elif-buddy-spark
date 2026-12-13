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
// örtüsünde/üstünde kullanılmaz: çocuk kendi karakterini kalabalıkta bulsun.
import { KIZ_RENK, MIM_RENK, type OyuncuGorunum } from "@/lib/karakter";
import type { PartiKarakterTanim } from "./_partiKarakter";

const hex = (s: string) => parseInt(s.replace("#", ""), 16);

/** Oyuncunun ayakkabısı (Harf Çiftliği'ndeki Mim/Elif ile aynı kahve). */
const AYAKKABI = 0x5a3a24;

/** Oyuncu: Mim ya da başörtülü Elif (seçim `oyuncuGorunumu()`'nden gelir). */
export function partiOyuncuTanimi(g: OyuncuGorunum): PartiKarakterTanim {
  if (g === "kiz") {
    return {
      ten: hex(KIZ_RENK.ten), ust: hex(KIZ_RENK.gomlek), alt: hex(KIZ_RENK.elbise), ayakkabi: AYAKKABI,
      basortu: hex(KIZ_RENK.basortu), etek: true, yuz: { yanak: 0xffa3b5 },
    };
  }
  return {
    ten: hex(MIM_RENK.ten), ust: hex(MIM_RENK.gomlek), alt: hex(MIM_RENK.pantolon), ayakkabi: AYAKKABI,
    yelek: hex(MIM_RENK.yelek),
    sac: { renk: hex(MIM_RENK.sac), bicim: "kisa" },
    baslik: { tur: "takke", renk: hex(MIM_RENK.takke), serit: hex(MIM_RENK.serit) },
  };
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
