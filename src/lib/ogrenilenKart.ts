// ÇOCUĞUN ÖĞRENDİĞİ HARF/HECE SAYISI — dolabın açılma ölçüsü (`dolap.ts`).
//
// Kayıt Veli Paneli'nin okuduğu kayıttır (konu konu beceri anahtarları `skillIdsOf(practiceItems(...))`, "quiz" ad
// alanı, etkin kapsam: öğrenci ya da bu cihaz); ÖLÇÜ ise ondan biraz farklıdır, bkz. `kartOgrenildiMi`. Öğrenme
// motoruna dokunmaz; yalnız OKUR.
import { getAllTopics } from "@/data/subjects";
import { getTopicSrs, type LetterSrsEntry } from "@/data/srs";
import { skillIdsOf } from "@/lib/skills";
import { practiceItems } from "@/lib/unlock";

export interface OgrenmeKonusu {
  baslik: string;
  /** Konunun beceri kayıtları (SRS; yalnız alıştırması olan beceriler). */
  kayitlar: ReadonlyArray<LetterSrsEntry | undefined>;
}

/** Etkin kapsamın SRS kayıtları, alıştırması olan bütün konulardan. */
export function ogrenmeKonulari(): OgrenmeKonusu[] {
  return getAllTopics()
    .filter((t) => !t.noPractice && t.items.length > 0)
    .map((t) => {
      const srs = getTopicSrs("quiz", t.id);
      return {
        baslik: t.title.replace(/^\d+\.\s*/, ""),
        kayitlar: skillIdsOf(practiceItems(t.items)).map((sk) => srs[sk]),
      };
    });
}

/**
 * Bir kayıt "öğrenildi" mi? Öğrenme anı yazılmış (`learnedAt`: seviye 3'e ilk varış, `srs.ts`) YA DA kart şu an
 * seviye 3 ve üstünde. ⚠️ Veli Paneli'nin "Öğrenilen" kutusu YALNIZ şimdiki seviyeye bakar; burada yanlışla seviyesi
 * 3'ün altına inen kart öğrenme anı sayesinde SAYILMAYA DEVAM EDER (dolap ödülü geri almaz). İkinci koşul da şart:
 * önceden bilinen kart (`knewBefore`) öğrenme anı almaz.
 */
export function kartOgrenildiMi(e: Pick<LetterSrsEntry, "level" | "learnedAt"> | undefined): boolean {
  if (!e) return false;
  return (e.learnedAt != null && Number.isFinite(e.learnedAt)) || (e.level ?? 1) >= 3;
}

/** Saf: verilen konulardaki öğrenilmiş kart sayısı. */
export function ogrenilenSay(konular: readonly OgrenmeKonusu[]): number {
  let n = 0;
  for (const k of konular) for (const e of k.kayitlar) if (kartOgrenildiMi(e)) n++;
  return n;
}

/** Etkin kapsamın (öğrenci ya da bu cihaz) öğrendiği harf/hece sayısı. */
export function ogrenilenKartSayisi(): number {
  try { return ogrenilenSay(ogrenmeKonulari()); } catch { return 0; }
}

/** İçeriğin toplam beceri sayısı (dolap eşiklerinin ulaşılabilirliğini ölçen bekçi için). */
export function toplamKartSayisi(): number {
  return ogrenmeKonulari().reduce((n, k) => n + k.kayitlar.length, 0);
}
