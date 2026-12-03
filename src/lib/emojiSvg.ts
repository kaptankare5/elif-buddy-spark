// KESKİN EMOJİ RESİMLERİ — Google Noto Emoji SVG seti (Apache 2.0).
//
// ⚠️ NEDEN: telefonun emoji YAZI TİPİ bit eşlemdir (Android'in Noto Color
// Emoji'si ≈136 px). Yapboz resmi tahtayı kaplayacak kadar (6-7 kat) büyütünce
// bulanıklaşıyordu. Aynı emojinin SVG'si her boyutta keskindir.
//
// Dosyalar `public/emoji/` altındadır ve `scripts/emoji-svg-indir.mjs` ile
// müfredattaki kart yüzlerinden indirilir; elde olanların listesi aynı betiğin
// ürettiği `src/data/emojiSvgListesi.ts`'tedir. Betik de dosya adını BURADAKİ
// `notoDosyaAdi` ile üretir (ad kuralı tek yerde).

import { EMOJI_SVG_LISTESI } from "@/data/emojiSvgListesi";

const SECICI = 0xfe0f; // VS16: Noto dosya adlarında yer almaz.

/** Emojinin kod noktaları (küçük hex, en az 4 hane). */
function kodNoktalari(emoji: string, seciciyleBirlikte: boolean): string[] {
  const out: string[] = [];
  for (const ch of emoji) {
    const cp = ch.codePointAt(0)!;
    if (cp === SECICI && !seciciyleBirlikte) continue;
    out.push(cp.toString(16).padStart(4, "0"));
  }
  return out;
}

/**
 * Noto dosya adı adayları (uzantısız): önce FE0F'siz (Noto'nun kuralı),
 * farklıysa FE0F'li hâli. Ör. "❤️" → ["emoji_u2764", "emoji_u2764_fe0f"].
 */
export function notoDosyaAdlari(emoji: string): string[] {
  const yalin = kodNoktalari(emoji, false);
  if (yalin.length === 0) return [];
  const adlar = [`emoji_u${yalin.join("_")}`];
  const secicili = kodNoktalari(emoji, true);
  if (secicili.length !== yalin.length) adlar.push(`emoji_u${secicili.join("_")}`);
  return adlar;
}

/** Elde SVG'si olan emojinin adresi (`/emoji/<ad>.svg`); yoksa `null`. */
export function emojiSvgYolu(emoji: string | null | undefined): string | null {
  if (!emoji) return null;
  for (const ad of notoDosyaAdlari(emoji)) {
    if (EMOJI_SVG_LISTESI.has(ad)) return `/emoji/${ad}.svg`;
  }
  return null;
}
