/**
 * 🔊 DÜĞME ETİKETİNİ SESLİ OKUMA (İngilizce kip). Kullanıcı (24 Kasım 2026): büyük eylem düğmesinde ve tohum
 * baloncuğunda "Field full", "No seeds", "Clear", "Jump" gibi İngilizce yazılar var; okuma bilmeyen çocuk anlamaz.
 * Karar: *"Sesli okumalar da olsun İngilizce'de. Otomatik değil; kendisi bassın."* Düğmenin köşesindeki küçük 🔊'ye
 * basınca etiketin İngilizcesi okunur (düğmenin işi tetiklenmez).
 *
 * Okunan metin etiketin YALNIZ KELİMELERİ: sayı, emoji, işaret atılır ("Field full 24/24" → "field full",
 * "⭐3 hill" → "hill", "Talk 🎁" → "talk"). Kayıt `public/audio/manifest.json`'da bu metinle durur; `ses:uret`
 * `dugmeSesMetinleri()` listesini de üretir (`scripts/ses-uret.ts`).
 *
 * SAF modül: dil burada çözülmez; tablolar `{ tr, en }` / `adEn` alanlarından okunur.
 */
import { DUGME, DUGME_SABLON } from "./_ciftlikMetin1";
import { M2 } from "./_ciftlikMetin2";
import { M3 } from "./_ciftlikMetin3";
import { OYUN_BILGI } from "./_ciftlikSenlik";
import { KOY_TEZGAHLARI } from "./_ciftlikKoy";
import { IC_MEKANLAR } from "./_ciftlikIcMekan";
import { BINA_ODALARI, BINA_ESYA_SATICILARI } from "./_ciftlikBinaIci";
import { EV_ESYALARI } from "./_ciftlikEv";
import { DEV_ENGEL_METIN } from "./_ciftlikDevEngel";

/** Etiketten okunacak metin: harf dışı her şey (sayı, emoji, ✓, /, :, !, …) boşluk olur; küçük harf. */
export function dugmeSesMetni(etiket: string): string {
  return etiket
    // Emoji biçim işaretleri (U+FE0F, U+200D) `\p{M}` sayılır: önce atılır, yoksa "⚒️ Buy…" başında kalırdı.
    .replace(/[︎️‍]/g, "")
    .replace(/[^\p{L}\p{M}'’\s-]/gu, " ")
    .replace(/(^|\s)[-'’]+|[-'’]+(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/**
 * Büyük eylem düğmesinin ve tohum baloncuğunun gösterebileceği BÜTÜN İngilizce etiketler (ham hâliyle).
 * `CiftlikGame.tsx` → `hedefGorunumu` / `EYLEM_GORUNUM` / balık evresi (`M2.cek`, `M2.bekle`) / tohum tepsisi.
 * Sayılı şablonlar örnek sayıyla açılır (okunan metinde sayı zaten atılır).
 */
export function dugmeEtiketleriEn(): string[] {
  const out: string[] = [];
  for (const v of Object.values(DUGME)) out.push(v.en);
  out.push(
    DUGME_SABLON.yaylaSeviye(3).en,
    DUGME_SABLON.tasBahcesi(1, 5).en,
    DUGME_SABLON.seviye(4).en,
    DUGME_SABLON.tarlaKoy(2).en,
    DUGME_SABLON.anitlar(1, 4).en,
    DUGME_SABLON.saman(2).en,
  );
  for (const o of Object.values(IC_MEKANLAR)) out.push(DUGME_SABLON.gir({ tr: o.ad, en: o.adEn }).en);
  for (const o of Object.values(BINA_ODALARI)) out.push(DUGME_SABLON.gir({ tr: o.ad, en: (o as { adEn?: string }).adEn ?? o.ad }).en);
  for (const o of Object.values(OYUN_BILGI)) out.push(o.adEn);
  for (const t of Object.values(KOY_TEZGAHLARI)) out.push(t.adEn);
  for (const s of Object.values(BINA_ESYA_SATICILARI)) out.push(s.alEn);
  for (const e of EV_ESYALARI) out.push(e.adEn);
  // Çok büyük engel (Çiftçi kaldırır): `hedefGorunumu` → "devEngel".
  out.push(DEV_ENGEL_METIN.dugme.en);
  out.push(M2.cek.en, M2.bekle.en, M3.tohumYok.en);
  return out;
}

/** Kaydı gereken okuma metinleri (tekil, boş olmayan). `ses:uret` ve testler bunu kullanır. */
export function dugmeSesMetinleri(): string[] {
  return [...new Set(dugmeEtiketleriEn().map(dugmeSesMetni).filter(Boolean))];
}
