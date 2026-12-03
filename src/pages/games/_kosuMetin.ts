// Kelime Koşusu'nun ekran yazıları: anahtar → { tr, en }.
//
// ⚠️ İngilizce kipte oyun ekranı İngilizcedir. Türkçe metinler eski sabit metinlerle BİREBİR aynıdır.
// Değişken yerleri `{n}` gibi yer tutucudur (`kosuMetni(anahtar, { n: 3 })`). Kare döngüsünden yazılan
// metin çağrı anında çevrilir (oyun sırasında dil değişmez).

import type { Lang } from "@/data/types";
import { getGameLang } from "./_shared";

type Cift = { tr: string; en: string };

export const KOSU_METIN = {
  puan: { tr: "Puan", en: "Score" },
  can: { tr: "Can", en: "Lives" },
  seri: { tr: "Seri", en: "Streak" },
  kartinAdiniSec: { tr: "👁️ Harfin adını seç:", en: "👁️ Pick the card's name:" },
  sesiDinleGec: { tr: "🎯 Sesi dinle, doğru raya geç:", en: "🎯 Listen to the sound, switch to the right track:" },
  duraklat: { tr: "Duraklat", en: "Pause" },
  // Güç pankartları
  jetpack: { tr: "🚀 JETPACK! Altınları topla!", en: "🚀 JETPACK! Collect the coins!" },
  puan2x: { tr: "⭐ 2X PUAN!", en: "⭐ 2X POINTS!" },
  miknatis: { tr: "🧲 MIKNATIS!", en: "🧲 MAGNET!" },
  // Başlangıç perdesi
  gorevler: { tr: "🎯 BUGÜNÜN GÖREVLERİ", en: "🎯 TODAY'S TASKS" },
  hazirMisin: { tr: "Hazır mısın?", en: "Ready?" },
  talimat1: { tr: "Sesi dinle, doğru harfin panosundan geç!", en: "Listen to the sound, run through the right card's board!" },
  talimat2: { tr: "⬅➡ şerit • ⬆ zıpla • ⬇ kay", en: "⬅➡ lane • ⬆ jump • ⬇ slide" },
  talimat3: { tr: "Trenlerin üstünde koşabilirsin 🚋", en: "You can run on top of the trains 🚋" },
  baslamakIcin: { tr: "Başlamak için dokun", en: "Tap to start" },
  // Duraklatıldı
  duraklatildi: { tr: "⏸ Duraklatıldı", en: "⏸ Paused" },
  devamIcinDokun: { tr: "Devam için dokun", en: "Tap to continue" },
  // Oyun sonu
  puanBirimi: { tr: "puan", en: "points" },
  kartBildinBir: { tr: "{n} harf bildin", en: "You knew {n} card" },
  kartBildin: { tr: "{n} harf bildin", en: "You knew {n} cards" },
  // Alt yazı ve düğme
  altTalimat: {
    tr: "Kaydır: ⬅➡ şerit, ⬆ zıpla, ⬇ kay • Trenlere zıpla, üstünde koş, altın topla!",
    en: "Swipe: ⬅➡ lane, ⬆ jump, ⬇ slide • Jump onto trains, run on top, collect coins!",
  },
  devamEt: { tr: "Devam Et", en: "Resume" },
  basla: { tr: "Başla", en: "Start" },
} satisfies Record<string, Cift>;

export type KosuAnahtar = keyof typeof KOSU_METIN;

/** Seçici: dile göre metni verir, `{n}` gibi yer tutucuları doldurur. */
export function kosuMetni(
  anahtar: KosuAnahtar,
  degerler?: Record<string, string | number>,
  dil: Lang = getGameLang(),
): string {
  const g: Cift = KOSU_METIN[anahtar];
  const s = dil === "en" ? g.en : g.tr;
  if (!degerler) return s;
  return s.replace(/\{(\w+)\}/g, (e, k: string) => (k in degerler ? String(degerler[k]) : e));
}
