// OYUN KİLİDİ — hangi oyun, hangi bölüm Pro. Tek yerden.
//
// ⚠️ KLASİK OYUNLAR AÇIK: onlar çocuğun her gün pratik yaptığı yer ve kelime
// havuzları ücretsiz sınırla zaten kendiliğinden daralıyor (`freeItemIds`).
// Kilitlemek daha az çocuğun ilerleme göstermesi = daha az velinin değer
// görmesi demekti.
//
// ⚠️ KAVRAM OYUNU KONUSUNUN KİLİDİNE UYAR. Kavram konusunun içeriği oyunun
// KENDİSİ (konu sayfası doğrudan oyuna yönlendiriyor) ve kavram oyunları
// kartlarını `gamePool()`dan değil konudan alıyor (`kavramSeti`) — ücretsiz
// kelime süzgeci onlara HİÇ uğramıyordu. ÖLÇÜLDÜ: Pro kavram konuları
// (Uzak-Yakın, Dolu-Boş, Kalın-İnce) ders listesinde kilitliyken Oyunlar
// sayfasından ücretsiz oynanıyordu — kilit boştu. Kilit İKİ yerde: Oyunlar
// listesi + `/oyunlar/:id` rotası (adres çubuğu).
// ⚠️ KAPALI OYUNLARLA KARIŞTIRMA (`kapaliOyun.ts`): onlar hiç görünmüyor,
// Pro değiller. Bir dönem "hiçbir konuya bağlı olmayan 7 oyun" sanıldı —
// hepsi kapalı oyundu.
//
// ⚠️ 3B OYUNLARDA BÖLÜM SINIRI (`UCRETSIZ_BOLUM`): ilk bölümler ücretsiz,
// çocuk oyunun tadını alır. Kilit YALNIZ bölüm seçme / bölüm sonu ekranında
// görünür; oyunun ORTASINDA asla (oyunu kesen teklif = manipülatif tasarım,
// bkz. proTeklif.ts). Kilidi oyunu başlatan TEK fonksiyon uygular, böylece
// karo, "sonraki bölüm" ve "tekrar" düğmelerinin hiçbiri onu atlayamaz.
import { SUBJECTS, subjectsForLang } from "@/data/subjects";
import { isTopicFree } from "@/lib/premium";
import type { ContentTopic, Lang, Subject } from "@/data/types";

type DersKonu = { subject: Subject; topic: ContentTopic };

/** Oyunun bağlı olduğu konular (yalnız kavram oyunları konuya bağlı). */
export function oyunKonulari(oyunId: string): DersKonu[] {
  const out: DersKonu[] = [];
  for (const subject of SUBJECTS) {
    for (const topic of subject.topics) if (topic.interactiveGame === oyunId) out.push({ subject, topic });
  }
  return out;
}

/** Konu kimliğinden ders + konu (yoksa null). */
export function konuBul(topicId: string | null | undefined): DersKonu | null {
  if (!topicId) return null;
  for (const subject of SUBJECTS) {
    const topic = subject.topics.find((t) => t.id === topicId);
    if (topic) return { subject, topic };
  }
  return null;
}

/**
 * Oyun BÜTÜNÜYLE Pro mu? Yalnız konuya bağlı (kavram) oyunlar: bağlı olduğu
 * konu ücretliyse oyun da ücretli. `konuId` verilirse (Oyunlar sayfası
 * müfredat diline göre verir) YALNIZ o konuya bakılır.
 * ⚠️ Oyunun konusu OLMAYAN bir `konuId` yok sayılır — yoksa
 * `/oyunlar/firlat?konu=uydurma` kilidi delerdi.
 */
export function oyunProMu(oyunId: string, konuId?: string | null): boolean {
  const hepsi = oyunKonulari(oyunId);
  if (hepsi.length === 0) return false;
  const secili = konuId ? hepsi.filter((k) => k.topic.id === konuId) : [];
  const bakilan = secili.length > 0 ? secili : hepsi;
  return !bakilan.some(({ subject, topic }) => isTopicFree(subject.id, topic.id));
}

/** Seçili müfredatta Pro olan kavram oyunları (Pro ekranındaki sayı). */
export function proKavramOyunlari(lang: Lang): DersKonu[] {
  return subjectsForLang(lang).flatMap((subject) =>
    subject.topics
      .filter((topic) => !!topic.interactiveGame && !isTopicFree(subject.id, topic.id))
      .map((topic) => ({ subject, topic })));
}

/** 3B oyunlarda ücretsiz bölüm/pist sayısı. */
// ⚠️ ELİF BA'DA ÜCRETLİ BÖLÜM YOK (kullanıcı kararı: para kazanma yok,
// hasSuperMode=true). Endless Mum'da Macera 3, Parti 3, Yarış 1 bölümden
// sonrası Pro'ydu; burada liste BOŞ — her bölüm yalnız ilerlemeyle açılır.
export const UCRETSIZ_BOLUM: Readonly<Record<string, number>> = {};

export const BOLUMLU_OYUN: Readonly<Record<string, { ad: string; emoji: string; birim: "bölüm" | "pist" }>> = {
  platform: { ad: "Elif Ba Macerası", emoji: "🕌", birim: "bölüm" },
  party: { ad: "Elifbâ Partisi", emoji: "🎉", birim: "bölüm" },
  kart: { ad: "Elifbâ Yarışı", emoji: "🏎️", birim: "pist" },
};

/** Bu bölüm bu kullanıcı için Pro mu? */
export function bolumProMu(oyunId: string, bolum: number, isPremium: boolean): boolean {
  if (isPremium) return false;
  const sinir = UCRETSIZ_BOLUM[oyunId];
  return sinir !== undefined && bolum > sinir;
}

/** "N. Bölümü Oyna" düğmesinin başlatacağı bölüm: ücretsizde sınırı aşmaz. */
export function oynanabilirBolum(oyunId: string, acik: number, isPremium: boolean): number {
  const sinir = UCRETSIZ_BOLUM[oyunId];
  if (isPremium || sinir === undefined) return acik;
  return Math.max(1, Math.min(acik, sinir));
}
