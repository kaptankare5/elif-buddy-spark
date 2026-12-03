// Kelime Partisi'nin ekran yazıları: anahtar → { tr, en }.
//
// ⚠️ İngilizce kipte oyun ekranı İngilizcedir (kapı klibinde "Çamur! Yavaşladın", "Takla attın!", "KALKAN kazandın!"
// görüldü). Kare döngüsünden yazılan bildirimler de buradan geçer: dil oyun sırasında değişmez.
// Türkçe metinler eski sabit metinlerle BİREBİR aynıdır. Oyuncu dışındaki karakter adları (botlar) çevrilmez.

import type { Lang } from "@/data/types";
import { getGameLang } from "./_shared";

type Cift = { tr: string; en: string };

export const PARTI_METIN = {
  dinle: { tr: "Hangi kapı? — dinle", en: "Which gate? — listen" },
  kartiTekrar: { tr: "Harfi tekrar göster", en: "Show the card again" },
  basla: { tr: "BAŞLA!", en: "GO!" },
  oyunlaraDon: { tr: "Oyunlara dön", en: "Back to games" },
  sen: { tr: "Sen", en: "You" },
  bitti: { tr: "Bitti!", en: "Finished!" },
  duraklat: { tr: "Duraklat", en: "Pause" },
  araVerdin: { tr: "Ara verdin", en: "Paused" },
  devamEt: { tr: "Devam et", en: "Continue" },
  // HUD
  yol: { tr: "Yol", en: "Road" },
  guc: { tr: "Güç", en: "Power" },
  // bildirimler
  takla: { tr: "💫 Takla attın!", en: "💫 You tumbled!" },
  camur: { tr: "💦 Çamur! Yavaşladın", en: "💦 Mud! You slowed down" },
  roketBildirim: { tr: "🚀 ROKET!", en: "🚀 ROCKET!" },
  ziplamaBildirim: { tr: "⭐ SÜPER ZIPLAMA!", en: "⭐ SUPER JUMP!" },
  agBildirim: { tr: "🕸️ AĞ ATTIN!", en: "🕸️ You threw a net!" },
  kalkanBildirim: { tr: "🛡️ KALKAN!", en: "🛡️ SHIELD!" },
  // güç adları ve "kazandın" bildirimleri
  gucRoket: { tr: "Roket", en: "Rocket" },
  gucZiplama: { tr: "Süper Zıplama", en: "Super Jump" },
  gucAg: { tr: "Ağ", en: "Net" },
  gucKalkan: { tr: "Kalkan", en: "Shield" },
  kazandiRoket: { tr: "🚀 ROKET kazandın!", en: "🚀 You got a ROCKET!" },
  kazandiZiplama: { tr: "⭐ SÜPER ZIPLAMA kazandın!", en: "⭐ You got SUPER JUMP!" },
  kazandiAg: { tr: "🕸️ AĞ kazandın!", en: "🕸️ You got a NET!" },
  kazandiKalkan: { tr: "🛡️ KALKAN kazandın!", en: "🛡️ You got a SHIELD!" },
  // kontroller
  zipla: { tr: "ZIPLA", en: "JUMP" },
  ziplaAria: { tr: "Zıpla", en: "Jump" },
  yaDaEkrana: { tr: "ya da ekrana", en: "or tap" },
  tikla: { tr: "tıkla", en: "the screen" },
  parmakKaydir: { tr: "👆 parmağını kaydır", en: "👆 slide your finger" },
  gucYok: { tr: "GÜÇ YOK", en: "NO POWER" },
  gucYokAria: { tr: "Özel güç yok", en: "No power" },
  basKullan: { tr: "BAS ve kullan!", en: "PRESS to use!" },
  gucIpucu: { tr: "doğru kapı = güç", en: "right gate = power" },
  // bölüm seçme
  tanitimBas: {
    tr: "5 arkadaşınla engelli parkurda yarış! Çekiçlerden kaç, çubuğu zıpla,",
    en: "Race 5 friends on an obstacle course! Dodge the hammers, jump the bar, go through",
  },
  tanitimOrta: { tr: " doğru harfin kapısından", en: " the right card's gate" },
  tanitimSon: { tr: " geç ve tacı kap 👑", en: " and grab the crown 👑" },
  birinciBitir: { tr: "Bölümü birinci bitir → 3 yıldız", en: "Finish the level first → 3 stars" },
  ipucu1: { tr: "👆 Parmağını ekrana bas ve sağa/sola KAYDIR", en: "👆 Press the screen and SLIDE left/right" },
  ipucu2: {
    tr: "🦘 Ekrana TIKLA (ya da ZIPLA düğmesi) → çubuğun, hatta çekicin üstünden geç",
    en: "🦘 TAP the screen (or the JUMP button) → go over the bar, even the hammer",
  },
  ipucu3: { tr: "🔨 Dönen çekiç → değersen takla atarsın", en: "🔨 Spinning hammer → if it hits you, you tumble" },
  ipucu4: { tr: "✅ Doğru kapı → 🚀 hız + SÜRPRİZ güç", en: "✅ Right gate → 🚀 speed + SURPRISE power" },
  ipucu5: { tr: "✨ Güç düğmesi: 🚀 roket · ⭐ zıplama · 🕸️ ağ · 🛡️ kalkan", en: "✨ Power button: 🚀 rocket · ⭐ jump · 🕸️ net · 🛡️ shield" },
  ipucu6: {
    tr: "❄️ 11. bölümden sonra: 🚪 kapanan duvar (ortada kal!) · 🍄 zıplatan mantar · 🦘 trambolin",
    en: "❄️ After level 11: 🚪 closing wall (stay in the middle!) · 🍄 bouncy mushroom · 🦘 trampoline",
  },
  // bitiş
  hepsiBitti: { tr: "🏆 Bütün bölümleri bitirdin! Her bölümde ⭐⭐⭐ topla", en: "🏆 You finished every level! Get ⭐⭐⭐ on each one" },
  tekrar: { tr: "Tekrar", en: "Play again" },
  bolumler: { tr: "Bölümler", en: "Levels" },
  cik: { tr: "Çık", en: "Exit" },
} as const satisfies Record<string, Cift>;

export type PartiAnahtar = keyof typeof PARTI_METIN;

export function partiMetni(anahtar: PartiAnahtar, dil: Lang = getGameLang()): string {
  return PARTI_METIN[anahtar][dil === "en" ? "en" : "tr"];
}

const adet = (n: number, tekil: string, cogul: string) => (n === 1 ? tekil : cogul);

// ---- değişkenli metinler (Türkçe dalı eski sabitlerle aynı) ----
export const partiBolumNo = (n: number, dil: Lang = getGameLang()) => (dil === "en" ? `Level ${n}` : `${n}. Bölüm`);
export const partiBolumuOyna = (n: number, dil: Lang = getGameLang()) => (dil === "en" ? `Play level ${n}` : `${n}. Bölümü Oyna`);
export const partiSiraHud = (level: number, dil: Lang = getGameLang()) => (dil === "en" ? `L${level} · Place` : `B${level} · Sıra`);
export const partiYildizAria = (n: number, dil: Lang = getGameLang()) => (dil === "en" ? `${n} ${adet(n, "star", "stars")}` : `${n} yıldız`);
export const partiYildizToplam = (a: number, b: number, dil: Lang = getGameLang()) =>
  (dil === "en" ? `⭐ ${a} / ${b} stars` : `⭐ ${a} / ${b} yıldız`);
export const partiKapiSayisi = (n: number, dil: Lang = getGameLang()) =>
  (dil === "en" ? `${n} question ${adet(n, "gate", "gates")}` : `${n} soru kapısı`);
export const partiGucKullanAria = (guc: string, dil: Lang = getGameLang()) => (dil === "en" ? `Use ${guc}` : `${guc} kullan`);
export const partiBitisAlt = (n: number, ad: string, dil: Lang = getGameLang()) =>
  (dil === "en" ? `Level ${n} · ${ad}` : `${n}. Bölüm · ${ad}`);
export const partiSonrakiBolum = (n: number, pro: boolean, dil: Lang = getGameLang()) =>
  `▶ ${dil === "en" ? `Level ${n}` : `${n}. Bölüm`}${pro ? " 👑" : ""}`;

/** Sıra başlığı; dizin = sıra (0 boş). */
export function partiSiraBasliklari(dil: Lang = getGameLang()): string[] {
  if (dil === "en") return ["", "🏆 FIRST!", "🥈 Second!", "🥉 Third!", "4th place", "5th place", "6th place"];
  return ["", "🏆 BİRİNCİ!", "🥈 İkinci!", "🥉 Üçüncü!", "4. oldun", "5. oldun", "6. oldun"];
}

export type PartiGuc = "rocket" | "jump" | "net" | "shield";
const GUC_AD: Record<PartiGuc, PartiAnahtar> = { rocket: "gucRoket", jump: "gucZiplama", net: "gucAg", shield: "gucKalkan" };
const GUC_KAZANDI: Record<PartiGuc, PartiAnahtar> = { rocket: "kazandiRoket", jump: "kazandiZiplama", net: "kazandiAg", shield: "kazandiKalkan" };
export const partiGucAdi = (g: PartiGuc, dil: Lang = getGameLang()) => partiMetni(GUC_AD[g], dil);
export const partiGucKazandi = (g: PartiGuc, dil: Lang = getGameLang()) => partiMetni(GUC_KAZANDI[g], dil);

// ---- bölüm adları: anahtar Türkçe ad (`_partiBolum.ts` → LEVELS) ----
export const PARTI_AD_EN: Record<string, string> = {
  "Isınma Turu": "Warm-up Lap",
  "Çekiç Tarlası": "Hammer Field",
  "Sallanan Toplar": "Swinging Balls",
  "Yuvarlananlar": "Rollers",
  "Karışık Parti": "Mixed Party",
  "Hızlı Çekiçler": "Fast Hammers",
  "Dar Geçit": "Narrow Pass",
  "Zıpla Zıpla": "Jump Jump",
  "Fırtına": "Storm",
  "Altın Kupa 🏆": "Golden Cup 🏆",
  "Kar Festivali": "Snow Festival",
  "Buz Kapıları": "Ice Gates",
  "Şeker Fabrikası": "Candy Factory",
  "Jelibon Tepesi": "Jelly Bean Hill",
  "Büyük Final 👑": "Grand Final 👑",
};

/** Bölüm adı (Türkçe ad girer); tabloda yoksa Türkçe ad döner. */
export function partiAdi(tr: string, dil: Lang = getGameLang()): string {
  return dil === "en" ? (PARTI_AD_EN[tr] ?? tr) : tr;
}
