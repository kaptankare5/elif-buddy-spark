/**
 * KELİME ÇİFTLİĞİ DİL KATMANI (saf; React yok, `getGameLang` ÇAĞRILMAZ).
 *
 * ⚠️ Dil burada ÇÖZÜLMEZ: saf çiftlik modüllerinde `getGameLang()` çağrılmaz (vitest'te varsayılanı "en";
 * Türkçe bekleyen testler düşer). Dili arayüz (`CiftlikGame.tsx`) okur ve bu işlevlere `dil` olarak verir.
 *
 * KURAL: bir tablo alanının İngilizcesi KARDEŞ ALANDIR, ayrı tablo değil:
 *   `ad` → `adEn`, `metin` → `metinEn`, `ipucu` → `ipucuEn`, `sozler` → `sozlerEn`,
 *   fonksiyon şablonu → `metinEn: (n) => …` (İngilizce cümle kelime kelime çeviri değil, kendi şablonu).
 * Kişi ve Pıtırcık ÖZEL adları çevrilmez (Damla, Hasan…); meslek ve rol çevrilir ("Demirci" → "Blacksmith").
 *
 * Okuma metinleri (görev, replik, açıklama) `OkunurMetin` ile gösterilir (kelimeye dokununca resim);
 * düğme, HUD ve uçan yazılar düz `cdil`.
 */
import type { Lang } from "@/data/types";

/** Bir metnin iki dili birlikte. */
export type IkiDil = { tr: string; en: string };
/** `IkiDil` ile aynı (küçük harfle yazan kollar için). */
export type ikiDil = IkiDil;

/** Dile göre düz metin: İngilizce kipte `en`, Türkçe kipte `tr`. */
export function cdil(tr: string, en: string, dil: Lang): string {
  return dil === "en" ? en : tr;
}

/** Tablodaki bir şeyin adı: İngilizce kipte `adEn` (henüz yazılmamışsa `ad`), Türkçe kipte `ad`. */
export function adi(x: { ad: string; adEn?: string }, dil: Lang): string {
  return dil === "en" ? (x.adEn ?? x.ad) : x.ad;
}

/**
 * ELİF BA: oyun dili HEP Türkçe. Elif Ba'da İngilizce dil anahtarı yok (`LangToggle` hiçbir sayfada
 * kullanılmıyor), ama `_shared.getGameLang` URL'deki `?lang=en`e ya da eski bir localStorage
 * değerine uyabiliyor; taşınan çiftlik/Survival kodu bunun yerine bunu çağırır.
 */
export function elifbaDili(): Lang { return "tr"; }
