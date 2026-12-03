// Kelime Yarışı'nın ekran yazıları: anahtar → { tr, en }.
//
// ⚠️ İngilizce kipte oyun ekranı İngilizcedir (kapı klibinde "Hangi kapı? — dinle", "Kaydın!", "BAŞLA!" görüldü).
// Kare döngüsünden yazılan bildirimler de buradan geçer: dil oyun sırasında değişmez, `getGameLang()` ucuzdur.
// Türkçe metinler eski sabit metinlerle BİREBİR aynıdır. Oyuncu dışındaki karakter adları (botlar) çevrilmez.

import type { Lang } from "@/data/types";
import { getGameLang } from "./_shared";

type Cift = { tr: string; en: string };

export const KART_METIN = {
  dinle: { tr: "Hangi kapı? — dinle", en: "Which gate? — listen" },
  kartiTekrar: { tr: "Harfi tekrar göster", en: "Show the card again" },
  basla: { tr: "BAŞLA!", en: "GO!" },
  oyunlaraDon: { tr: "Oyunlara dön", en: "Back to games" },
  sen: { tr: "Sen", en: "You" },
  bitti: { tr: "Bitti!", en: "Finished!" },
  // bildirimler
  kaydin: { tr: "🍌 Kaydın!", en: "🍌 You slipped!" },
  turbo: { tr: "🍄 TURBO!", en: "🍄 TURBO!" },
  yildiz: { tr: "⭐ YILDIZ! Dokunulmazsın", en: "⭐ STAR! Nothing can stop you" },
  muzBirakti: { tr: "🍌 Muz bıraktın", en: "🍌 You dropped a banana" },
  tuy: { tr: "🪶 TÜY! Havalandın", en: "🪶 FEATHER! You flew up" },
  camur: { tr: "💦 Çamur! Yavaşladın", en: "💦 Mud! You slowed down" },
  // güç düğmesi
  gucYok: { tr: "GÜÇ YOK", en: "NO POWER" },
  gucYokAria: { tr: "Özel güç yok", en: "No power" },
  basDokun: { tr: "BAS ya da ekrana dokun", en: "PRESS or tap the screen" },
  gucIpucu: { tr: "doğru kapı = güç", en: "right gate = power" },
  parmakKaydir: { tr: "👆 parmağını kaydır", en: "👆 slide your finger" },
  // güç adları
  gucTurbo: { tr: "Turbo", en: "Turbo" },
  gucYildiz: { tr: "Yıldız", en: "Star" },
  gucMuz: { tr: "Muz", en: "Banana" },
  gucTuy: { tr: "Tüy", en: "Feather" },
  // pist seçme
  tanitimOrta: { tr: " doğru harfin kapısından", en: " the right card's gate" },
  tanitimSon: { tr: " geç ve turbo kap 🍄", en: " and grab a turbo 🍄" },
  birinciBitir: { tr: "Birinci bitir → 3 yıldız", en: "Finish first → 3 stars" },
  ipucu1: { tr: "👆 Parmağını ekrana bas ve sağa/sola KAYDIR", en: "👆 Press the screen and SLIDE left/right" },
  ipucu2: { tr: "✅ Doğru kapı → 🍄 2-3 sn hız + SÜRPRİZ güç", en: "✅ Right gate → 🍄 2-3 sec speed + SURPRISE power" },
  ipucu3: { tr: "🌿 Çime çıkarsan yavaşlarsın, 🍌 muza değersen kayarsın", en: "🌿 Drive on the grass and you slow down, 🍌 touch a banana and you slide" },
  ipucu4: { tr: "✨ Güçler: 🍄 turbo · ⭐ yıldız · 🍌 muz · 🪶 tüy", en: "✨ Powers: 🍄 turbo · ⭐ star · 🍌 banana · 🪶 feather" },
  ipucu5: { tr: "🪙 Altınları topla → biraz daha hızlı · 🟧 turuncu rampadan zıpla", en: "🪙 Collect coins → a bit faster · 🟧 jump off the orange ramp" },
  // bitiş
  hepsiBitti: { tr: "🏆 Bütün pistleri bitirdin! Her pistte ⭐⭐⭐ topla", en: "🏆 You finished every track! Get ⭐⭐⭐ on each one" },
  tekrar: { tr: "Tekrar", en: "Play again" },
  pistler: { tr: "Pistler", en: "Tracks" },
  cik: { tr: "Çık", en: "Exit" },
} as const satisfies Record<string, Cift>;

export type KartAnahtar = keyof typeof KART_METIN;

export function kartMetni(anahtar: KartAnahtar, dil: Lang = getGameLang()): string {
  return KART_METIN[anahtar][dil === "en" ? "en" : "tr"];
}

const adet = (n: number, tekil: string, cogul: string) => (n === 1 ? tekil : cogul);

// ---- değişkenli metinler (Türkçe dalı eski sabitlerle aynı) ----
export const kartPistNo = (n: number, dil: Lang = getGameLang()) => (dil === "en" ? `Track ${n}` : `${n}. Pist`);
export const kartPistteYaris = (n: number, dil: Lang = getGameLang()) => (dil === "en" ? `Race on track ${n}` : `${n}. Pistte Yarış`);
export const kartTurBildirimi = (n: number, dil: Lang = getGameLang()) => (dil === "en" ? `🏁 LAP ${n}` : `🏁 ${n}. TUR`);
export const kartEnIyiTur = (sn: string, dil: Lang = getGameLang()) => (dil === "en" ? `⏱️ Best lap! ${sn} sec` : `⏱️ En iyi tur! ${sn} sn`);
export const kartEnIyiSure = (sn: number | string, dil: Lang = getGameLang()) => (dil === "en" ? `⏱️ ${sn} sec` : `⏱️ ${sn} sn`);
export const kartDogruBildirimi = (emoji: string, dil: Lang = getGameLang()) =>
  (dil === "en" ? `✅ Correct! 🍄 speed + ${emoji}` : `✅ Doğru! 🍄 hız + ${emoji}`);
export const kartSiraAria = (n: number, dil: Lang = getGameLang()) => (dil === "en" ? `Place ${n}` : `Sıra ${n}`);
export const kartYildizAria = (n: number, dil: Lang = getGameLang()) => (dil === "en" ? `${n} ${adet(n, "star", "stars")}` : `${n} yıldız`);
export const kartYildizToplam = (a: number, b: number, dil: Lang = getGameLang()) =>
  (dil === "en" ? `⭐ ${a} / ${b} stars` : `⭐ ${a} / ${b} yıldız`);
export const kartKapiTur = (kapi: number, tur: number, dil: Lang = getGameLang()) =>
  (dil === "en" ? `${kapi} ${adet(kapi, "gate", "gates")} · ${tur} ${adet(tur, "lap", "laps")}` : `${kapi} kapı · ${tur} tur`);
export const kartTanitimBas = (arkadas: number, tur: number, dil: Lang = getGameLang()) =>
  (dil === "en"
    ? `Race ${arkadas} ${adet(arkadas, "friend", "friends")} in a block world for ${tur} ${adet(tur, "lap", "laps")}! Take the corners, go through`
    : `${arkadas} arkadaşınla blok dünyada ${tur} tur yarış! Virajları al,`);
export const kartGucKullanAria = (guc: string, dil: Lang = getGameLang()) => (dil === "en" ? `Use ${guc}` : `${guc} kullan`);
export const kartBitisAlt = (n: number, ad: string, dil: Lang = getGameLang()) =>
  (dil === "en" ? `Track ${n} · ${ad}` : `${n}. Pist · ${ad}`);
export const kartSonrakiPist = (n: number, pro: boolean, dil: Lang = getGameLang()) =>
  `▶ ${dil === "en" ? `Track ${n}` : `${n}. Pist`}${pro ? " 👑" : ""}`;

/** Sıra başlığı; dizin = sıra (0 boş). */
export function kartSiraBasliklari(dil: Lang = getGameLang()): string[] {
  if (dil === "en") {
    return ["", "🏆 FIRST!", "🥈 Second!", "🥉 Third!", "4th place", "5th place", "6th place", "7th place", "8th place", "9th place", "10th place"];
  }
  return ["", "🏆 BİRİNCİ!", "🥈 İkinci!", "🥉 Üçüncü!", "4. oldun", "5. oldun", "6. oldun", "7. oldun", "8. oldun", "9. oldun", "10. oldun"];
}

export type KartGucAnahtar = "turbo" | "star" | "banana" | "feather";
const GUC_ANAHTAR: Record<KartGucAnahtar, KartAnahtar> = {
  turbo: "gucTurbo", star: "gucYildiz", banana: "gucMuz", feather: "gucTuy",
};
export const kartGucAdi = (g: KartGucAnahtar, dil: Lang = getGameLang()) => kartMetni(GUC_ANAHTAR[g], dil);

// ---- pist ve bölge adları: anahtar Türkçe ad (tablo `_kartPist.ts` / `_kartDunya.ts` ile yan yana durur) ----
export const KART_AD_EN: Record<string, string> = {
  // pistler
  "Bahçe Turu": "Garden Tour",
  "Çöl Virajı": "Desert Bend",
  "Yıldız Vadisi": "Star Valley",
  "Karlı Tepeler": "Snowy Hills",
  "Sahil Yolu": "Coast Road",
  "Şeker Diyarı": "Candy Land",
  "Sonbahar Ormanı": "Autumn Forest",
  "Gökkuşağı Yolu": "Rainbow Trail",
  // bölgeler
  "Çiçek Çayırı": "Flower Meadow",
  "Köy": "Village",
  "Göl Kıyısı": "Lakeside",
  "Kum Tepeleri": "Sand Dunes",
  "Kanyon": "Canyon",
  "Vaha": "Oasis",
  "Kristal Bahçesi": "Crystal Garden",
  "Mantar Vadisi": "Mushroom Valley",
  "Yıldız Tepesi": "Star Hill",
  "Çam Ormanı": "Pine Forest",
  "Kardan Köy": "Snow Village",
  "Zirve": "Summit",
  "Kumsal": "Beach",
  "Liman": "Harbor",
  "Kayalık": "Rocky Shore",
  "Lolipop Bahçesi": "Lollipop Garden",
  "Pasta Tepeleri": "Cake Hills",
  "Şeker Kamışı Ormanı": "Candy Cane Forest",
  "Mantar Köyü": "Mushroom Village",
  "Dere Kıyısı": "Creek Bank",
  "Bulut Adaları": "Cloud Islands",
  "Kristal Adaları": "Crystal Islands",
  "Gökkuşağı Köprüsü": "Rainbow Bridge",
};

/** Pist ya da bölge adı (Türkçe ad girer); tabloda yoksa Türkçe ad döner. */
export function kartAdi(tr: string, dil: Lang = getGameLang()): string {
  return dil === "en" ? (KART_AD_EN[tr] ?? tr) : tr;
}
